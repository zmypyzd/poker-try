import { createHash } from 'crypto'
import {
  WerewolfDecisionTraceSchema,
  WerewolfReplayEventSchema,
} from '@agent-poker/agent-protocol'
import { runWithTimeout } from '@agent-poker/agent-runtime'
import {
  applyWerewolfAction,
  assertPublicArtifactSafe,
  createInitialWerewolfState,
  evaluateWinCondition,
  getLegalActions,
  resolveWerewolfNight,
  toPrivateState,
  toPublicState,
  WEREWOLF_RULESET_VERSION,
  type WerewolfAction,
  type WerewolfGameState,
  type WerewolfLegalAction,
  type WerewolfPhase,
} from '@agent-poker/werewolf-engine'
import { canonicalJson } from './canonical-json.js'
import { LogicalClock } from './logical-clock.js'
import {
  chooseFallbackAction,
  chooseScriptedDecision,
  isActionLegal,
} from './scripted-agents.js'
import { hashPublicState, writeWerewolfArtifacts } from './write-artifacts.js'
import type {
  MatchRunResult,
  RunWerewolfSimulationOptions,
  WerewolfAnalysisSummary,
  WerewolfDecisionRecord,
  WerewolfReplayEvent,
  WerewolfSimulationResult,
  WerewolfSummary,
} from './types.js'

const PRIVATE_PHASES = new Set<WerewolfPhase>(['night_wolves', 'night_seer', 'night_witch'])

function stableMatchId(seed: string): string {
  const hash = createHash('sha256').update(seed).digest('hex').slice(0, 8)
  const slug = seed
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'seed'
  return `${slug}-${hash}-match`
}

function agentIdFor(playerId: string): string {
  return `agent-${playerId}`
}

function sortedAlivePlayerIds(state: WerewolfGameState): string[] {
  return state.players
    .filter(player => player.status === 'alive')
    .sort((a, b) => a.seatIndex - b.seatIndex)
    .map(player => player.playerId)
}

function firstLivingRole(state: WerewolfGameState, role: string): string | null {
  return state.players.find(player => player.role === role && player.status === 'alive')?.playerId ?? null
}

function publicDecisionTrace(input: {
  trace: WerewolfDecisionRecord
  privatePhase: boolean
}): WerewolfDecisionRecord {
  if (!input.privatePhase) return input.trace
  return {
    ...input.trace,
    playerId: 'private-night-actor',
    agentId: 'private-night-agent',
    legalActions: [],
    responseAction: null,
    appliedAction: { type: 'skip' },
  }
}

function validateReplayEvent(event: WerewolfReplayEvent): WerewolfReplayEvent {
  WerewolfReplayEventSchema.parse(event)
  assertPublicArtifactSafe(event)
  return event
}

function validateDecisionTrace(trace: WerewolfDecisionRecord): WerewolfDecisionRecord {
  WerewolfDecisionTraceSchema.parse(trace)
  assertPublicArtifactSafe(trace)
  return trace
}

function createRecorder(matchId: string, clock: LogicalClock) {
  let sequence = 0
  const replayEvents: WerewolfReplayEvent[] = []

  return {
    replayEvents,
    push(
      phase: WerewolfPhase,
      round: number,
      eventType: WerewolfReplayEvent['eventType'],
      data: Record<string, unknown>,
    ) {
      const event = validateReplayEvent({
        eventId: `${matchId}-${String(sequence).padStart(6, '0')}-${eventType}`,
        matchId,
        sequence,
        phase,
        round,
        eventType,
        timestamp: clock.next(),
        data,
      })
      sequence += 1
      replayEvents.push(event)
      return event
    },
  }
}

function safeLegalActions(legalActions: WerewolfLegalAction[], privatePhase: boolean): WerewolfLegalAction[] {
  return privatePhase ? [] : legalActions
}

async function decide(input: {
  state: WerewolfGameState
  playerId: string
  legalActions: WerewolfLegalAction[]
  options: Required<Pick<RunWerewolfSimulationOptions, 'timeoutMs'>> & RunWerewolfSimulationOptions
  clock: LogicalClock
  decisionSequence: number
}): Promise<{
  action: WerewolfAction
  trace: WerewolfDecisionRecord
}> {
  const publicState = toPublicState(input.state)
  const privateState = toPrivateState(input.state, input.playerId)
  const publicStateHash = hashPublicState(canonicalJson(publicState))
  const fallback = () => chooseFallbackAction(input.legalActions)
  const requestId = `${input.state.matchId}-request-${String(input.decisionSequence).padStart(6, '0')}`
  const privatePhase = PRIVATE_PHASES.has(input.state.phase)
  const startedAt = input.clock.next()
  const response = await runWithTimeout({
    timeoutMs: input.options.timeoutMs,
    execute: async () => {
      if (input.options.timeoutPlayerIds?.includes(input.playerId)) {
        await new Promise(() => undefined)
      }
      if (input.options.invalidActionPlayerIds?.includes(input.playerId)) {
        return {
          action: { type: 'day_vote' as const, targetPlayerId: 'not-a-player' },
          reasoningSummary: null,
        }
      }
      return chooseScriptedDecision({
        playerId: input.playerId,
        phase: input.state.phase,
        round: input.state.round,
        legalActions: input.legalActions,
      })
    },
    fallback: () => ({
      action: fallback(),
      reasoningSummary: null,
    }),
  })

  const invalid = !isActionLegal(input.legalActions, response.response.action)
  const action = invalid ? fallback() : response.response.action
  const fallbackReason = response.timedOut
    ? 'timeout'
    : invalid
      ? 'invalid_action'
      : undefined
  const trace = publicDecisionTrace({
    privatePhase,
    trace: {
      traceId: `${input.state.matchId}-trace-${String(input.decisionSequence).padStart(6, '0')}`,
      matchId: input.state.matchId,
      requestId,
      agentId: agentIdFor(input.playerId),
      playerId: input.playerId,
      phase: input.state.phase,
      round: input.state.round,
      publicStateHash,
      legalActions: safeLegalActions(input.legalActions, privatePhase),
      responseAction: invalid || privatePhase ? null : response.response.action,
      appliedAction: action,
      ...(fallbackReason ? { fallbackReason } : {}),
      latencyMs: input.clock.latency(input.decisionSequence),
      timedOut: response.timedOut,
      invalidReason: invalid ? 'Agent returned an action outside the legal action set.' : null,
      reasoningSummary: privatePhase ? null : response.response.reasoningSummary,
      createdAt: startedAt,
    },
  })

  validateDecisionTrace(trace)
  void privateState
  return { action, trace }
}

function completeIfWon(state: WerewolfGameState): WerewolfGameState {
  const winner = evaluateWinCondition(state)
  return winner ? { ...state, phase: 'complete', winner, currentActorId: null } : state
}

function buildSummary(state: WerewolfGameState, seed: string, startedAt: number, completedAt: number): WerewolfSummary {
  if (!state.winner) {
    throw new Error('Cannot build Werewolf summary before match completion')
  }
  return {
    game: 'werewolf',
    artifactVersion: 1,
    rulesetVersion: WEREWOLF_RULESET_VERSION,
    revealPolicy: 'none',
    matchId: state.matchId,
    seed,
    winner: state.winner,
    startedAt,
    completedAt,
    roundCount: state.round,
    agentIds: state.players.map(player => agentIdFor(player.playerId)),
    players: state.players.map(player => ({
      playerId: player.playerId,
      seatIndex: player.seatIndex,
      status: player.status,
      deathCause: player.deathCause,
      deathPhase: player.deathPhase,
    })),
  }
}

function buildAnalysisSummary(input: {
  state: WerewolfGameState
  summary: WerewolfSummary
  traces: WerewolfDecisionRecord[]
  replayEvents: WerewolfReplayEvent[]
  generatedAt: number
}): WerewolfAnalysisSummary {
  const voteCount = input.replayEvents.filter(event => event.eventType === 'day_vote').length
  const speechCount = input.replayEvents.filter(event => event.eventType === 'day_speech').length
  const timeoutCount = input.traces.filter(trace => trace.timedOut).length
  const invalidActionCount = input.traces.filter(trace => trace.fallbackReason === 'invalid_action').length
  const fallbackCount = input.traces.filter(trace => trace.fallbackReason).length
  const missingReasoningCount = input.traces.filter(trace => !trace.reasoningSummary).length
  const nightDeaths = input.summary.players.filter(player => player.deathCause === 'night').length
  const dayExiles = input.summary.players.filter(player => player.deathCause === 'exile').length

  return {
    game: 'werewolf',
    artifactVersion: 1,
    rulesetVersion: WEREWOLF_RULESET_VERSION,
    matchId: input.summary.matchId,
    generatedAt: input.generatedAt,
    winner: input.summary.winner,
    roundCount: input.summary.roundCount,
    decisionCount: input.traces.length,
    speechCount,
    voteCount,
    accusationVoteAlignment: voteCount === 0 ? 0 : Number((dayExiles / voteCount).toFixed(4)),
    nightActionEffectiveness: input.summary.roundCount === 0 ? 0 : Number((nightDeaths / input.summary.roundCount).toFixed(4)),
    survivalToSuspicionPressure: Number((dayExiles / Math.max(1, input.summary.players.length)).toFixed(4)),
    timeoutCount,
    invalidActionCount,
    fallbackCount,
    missingReasoningCount,
  }
}

async function runDecisionsForPlayers(input: {
  state: WerewolfGameState
  playerIds: string[]
  options: Required<Pick<RunWerewolfSimulationOptions, 'timeoutMs'>> & RunWerewolfSimulationOptions
  clock: LogicalClock
  decisionTraces: WerewolfDecisionRecord[]
  decisionSequence: { value: number }
  onApplied?: (playerId: string, action: WerewolfAction) => void
}): Promise<WerewolfGameState> {
  let state = input.state
  for (const playerId of input.playerIds) {
    const legalActions = getLegalActions(state, playerId)
    if (legalActions.length === 0) continue
    const decision = await decide({
      state,
      playerId,
      legalActions,
      options: input.options,
      clock: input.clock,
      decisionSequence: input.decisionSequence.value,
    })
    input.decisionSequence.value += 1
    state = applyWerewolfAction({ state, playerId, action: decision.action })
    input.decisionTraces.push(decision.trace)
    input.onApplied?.(playerId, decision.action)
  }
  return state
}

export async function runWerewolfMatch(options: RunWerewolfSimulationOptions): Promise<MatchRunResult> {
  if (!options.seed.trim()) {
    throw new Error('Seed must be a non-empty string.')
  }

  const normalized: Required<Pick<RunWerewolfSimulationOptions, 'timeoutMs'>> & RunWerewolfSimulationOptions = {
    ...options,
    timeoutMs: options.timeoutMs ?? 25,
  }
  const matchId = stableMatchId(options.seed)
  const clock = new LogicalClock()
  const startedAt = clock.next()
  const recorder = createRecorder(matchId, clock)
  const decisionTraces: WerewolfDecisionRecord[] = []
  const decisionSequence = { value: 0 }
  let state: WerewolfGameState = {
    ...createInitialWerewolfState({ matchId, seed: options.seed }),
    phase: 'night_wolves',
    round: 1,
  }
  state = { ...state, currentActorId: firstLivingRole(state, 'werewolf') }

  recorder.push('setup', 0, 'match_started', {
    playerIds: state.players.map(player => player.playerId),
    rulesetVersion: state.rulesetVersion,
    revealPolicy: state.revealPolicy,
  })
  recorder.push(state.phase, state.round, 'phase_started', { phase: state.phase, round: state.round })

  while (state.phase !== 'complete') {
    if (state.phase === 'night_wolves') {
      state = await runDecisionsForPlayers({
        state,
        playerIds: state.players.filter(player => player.role === 'werewolf' && player.status === 'alive').map(player => player.playerId),
        options: normalized,
        clock,
        decisionTraces,
        decisionSequence,
      })
      recorder.push(state.phase, state.round, 'phase_started', { phase: state.phase, round: state.round })
      continue
    }

    if (state.phase === 'night_seer') {
      const seerPlayerId = firstLivingRole(state, 'seer')
      state = seerPlayerId
        ? await runDecisionsForPlayers({
          state,
          playerIds: [seerPlayerId],
          options: normalized,
          clock,
          decisionTraces,
          decisionSequence,
        })
        : { ...state, phase: 'night_witch', currentActorId: firstLivingRole(state, 'witch') }
      recorder.push(state.phase, state.round, 'phase_started', { phase: state.phase, round: state.round })
      continue
    }

    if (state.phase === 'night_witch') {
      const before = state.players
      const witchPlayerId = firstLivingRole(state, 'witch')
      state = witchPlayerId
        ? await runDecisionsForPlayers({
          state,
          playerIds: [witchPlayerId],
          options: normalized,
          clock,
          decisionTraces,
          decisionSequence,
        })
        : resolveWerewolfNight({ state })

      for (const player of state.players) {
        const previous = before.find(candidate => candidate.playerId === player.playerId)
        if (previous?.status === 'alive' && player.status === 'dead') {
          recorder.push('day_announcement', state.round, 'dawn_death', {
            playerId: player.playerId,
            cause: 'night',
          })
        }
      }
      if (state.phase === 'hunter_shot') {
        recorder.push(state.phase, state.round, 'phase_started', { phase: state.phase, round: state.round })
        continue
      }
      state = completeIfWon(state)
      if (state.phase === 'complete') break
      state = { ...state, phase: 'day_discussion', currentActorId: null }
      recorder.push(state.phase, state.round, 'phase_started', { phase: state.phase, round: state.round })
      continue
    }

    if (state.phase === 'day_discussion') {
      state = await runDecisionsForPlayers({
        state,
        playerIds: sortedAlivePlayerIds(state),
        options: normalized,
        clock,
        decisionTraces,
        decisionSequence,
        onApplied: (playerId, action) => {
          if (action.type === 'day_speech') {
            recorder.push('day_discussion', state.round, 'day_speech', {
              playerId,
              text: action.text,
            })
          }
        },
      })
      state = { ...state, phase: 'day_voting', currentActorId: null }
      recorder.push(state.phase, state.round, 'phase_started', { phase: state.phase, round: state.round })
      continue
    }

    if (state.phase === 'day_voting') {
      const before = state.players
      state = await runDecisionsForPlayers({
        state,
        playerIds: sortedAlivePlayerIds(state),
        options: normalized,
        clock,
        decisionTraces,
        decisionSequence,
        onApplied: (playerId, action) => {
          if (action.type === 'day_vote') {
            recorder.push('day_voting', state.round, 'day_vote', {
              playerId,
              targetPlayerId: action.targetPlayerId,
            })
          } else if (action.type === 'abstain') {
            recorder.push('day_voting', state.round, 'day_vote', {
              playerId,
              targetPlayerId: null,
            })
          }
        },
      })

      const exiled = state.players.find(player => {
        const previous = before.find(candidate => candidate.playerId === player.playerId)
        return previous?.status === 'alive' && player.status === 'dead' && player.deathCause === 'exile'
      })
      if (exiled) {
        recorder.push('day_voting', state.round, 'day_exile', { playerId: exiled.playerId })
      } else {
        recorder.push('day_voting', state.round, 'no_exile', { reason: 'tie' })
      }

      if (state.phase === 'complete') break
      if (state.phase !== 'hunter_shot') {
        recorder.push(state.phase, state.round, 'phase_started', { phase: state.phase, round: state.round })
      } else {
        recorder.push(state.phase, state.round, 'phase_started', { phase: state.phase, round: state.round })
      }
      continue
    }

    if (state.phase === 'hunter_shot') {
      const hunterPlayerId = state.pendingHunterShotPlayerId
      if (hunterPlayerId) {
        state = await runDecisionsForPlayers({
          state,
          playerIds: [hunterPlayerId],
          options: normalized,
          clock,
          decisionTraces,
          decisionSequence,
          onApplied: (playerId, action) => {
            if (action.type === 'hunter_shot') {
              recorder.push('hunter_shot', state.round, 'hunter_shot', {
                shooterPlayerId: playerId,
                targetPlayerId: action.targetPlayerId,
              })
            }
          },
        })
      }
      if (state.phase !== 'complete') {
        recorder.push(state.phase, state.round, 'phase_started', { phase: state.phase, round: state.round })
      }
      continue
    }

    state = { ...state, phase: 'complete', winner: evaluateWinCondition(state) ?? 'draw_max_rounds' }
  }

  if (!state.winner) {
    state = { ...state, winner: evaluateWinCondition(state) ?? 'draw_max_rounds' }
  }
  state = { ...state, phase: 'complete' }
  recorder.push('complete', state.round, 'match_completed', { winner: state.winner })

  const completedAt = clock.next()
  const summary = buildSummary(state, options.seed, startedAt, completedAt)
  const analysisSummary = buildAnalysisSummary({
    state,
    summary,
    traces: decisionTraces,
    replayEvents: recorder.replayEvents,
    generatedAt: clock.next(),
  })

  assertPublicArtifactSafe(summary)
  assertPublicArtifactSafe(recorder.replayEvents)
  assertPublicArtifactSafe(decisionTraces)
  assertPublicArtifactSafe(analysisSummary)

  return {
    state,
    summary,
    replayEvents: recorder.replayEvents,
    decisionTraces,
    analysisSummary,
  }
}

export async function runWerewolfSimulation(options: RunWerewolfSimulationOptions): Promise<WerewolfSimulationResult> {
  const run = await runWerewolfMatch(options)
  const written = await writeWerewolfArtifacts({
    outDir: options.outDir,
    ...(options.clean === undefined ? {} : { clean: options.clean }),
    run,
  })
  const result: WerewolfSimulationResult = {
    ...run,
    matchId: run.summary.matchId,
    seed: run.summary.seed,
    revealPolicy: run.summary.revealPolicy,
    winner: run.summary.winner,
    files: written.files,
    paths: written.paths,
    transcriptLines: [
      'WEREWOLF DEMO PASS',
      `seed=${run.summary.seed}`,
      `matchId=${run.summary.matchId}`,
      `revealPolicy=${run.summary.revealPolicy}`,
      `winner=${run.summary.winner}`,
      `manifest=${written.paths.manifest}`,
      `summary=${written.paths.summary}`,
      `replay=${written.paths.replay}`,
      `decisionTrace=${written.paths.decisionTrace}`,
      `analysisSummary=${written.paths.analysisSummary}`,
      `next=pnpm --filter werewolf-simulation run verify -- --seed ${run.summary.seed}`,
    ],
  }
  return result
}
