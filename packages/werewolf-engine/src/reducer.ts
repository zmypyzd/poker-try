import { getLegalActions } from './legal-actions.js'
import { teamForRole } from './setup.js'
import {
  type ApplyWerewolfActionInput,
  type WerewolfAction,
  type WerewolfGameState,
  type WerewolfPlayer,
} from './types.js'
import { evaluateWinCondition } from './win-condition.js'

function alivePlayers(state: WerewolfGameState): WerewolfPlayer[] {
  return state.players.filter(player => player.status === 'alive')
}

function livingWolves(state: WerewolfGameState): WerewolfPlayer[] {
  return alivePlayers(state).filter(player => player.role === 'werewolf')
}

function findPlayer(state: WerewolfGameState, playerId: string): WerewolfPlayer | undefined {
  return state.players.find(player => player.playerId === playerId)
}

function findLivingRole(state: WerewolfGameState, role: WerewolfPlayer['role']): string | null {
  return state.players.find(player => player.role === role && player.status === 'alive')?.playerId ?? null
}

function actionType(action: WerewolfAction) {
  return action.type
}

function isLegalAction(state: WerewolfGameState, playerId: string, action: WerewolfAction): boolean {
  return getLegalActions(state, playerId).some(legalAction => {
    if (legalAction.actionType !== actionType(action)) return false
    if ('targetPlayerId' in action) {
      return legalAction.targetPlayerIds?.includes(action.targetPlayerId) ?? false
    }
    if (action.type === 'day_speech') {
      return action.text.length <= (legalAction.maxLength ?? 0)
    }
    return true
  })
}

function withPlayers(state: WerewolfGameState, players: WerewolfPlayer[]): WerewolfGameState {
  return { ...state, players }
}

function markPlayerDead(
  state: WerewolfGameState,
  playerId: string,
  deathCause: WerewolfPlayer['deathCause'],
  deathPhase: WerewolfPlayer['deathPhase'],
): WerewolfGameState {
  return withPlayers(state, state.players.map(player => player.playerId === playerId
    ? { ...player, status: 'dead', deathCause, deathPhase }
    : player))
}

function finishOrAdvanceToNight(state: WerewolfGameState, nextRound: number): WerewolfGameState {
  const winner = evaluateWinCondition(state)
  if (winner) {
    return {
      ...state,
      phase: 'complete',
      winner,
      currentActorId: null,
      pendingHunterShotPlayerId: null,
    }
  }

  return {
    ...state,
    phase: 'night_wolves',
    round: nextRound,
    currentActorId: livingWolves(state)[0]?.playerId ?? null,
    pendingWolfVotes: [],
    pendingWolfKillTargetId: null,
    witchUsedPotionThisNight: false,
    dayVotes: [],
  }
}

function resolveWolfTarget(state: WerewolfGameState): string | null {
  const counts = new Map<string, number>()
  for (const vote of state.pendingWolfVotes) {
    counts.set(vote.targetPlayerId, (counts.get(vote.targetPlayerId) ?? 0) + 1)
  }

  let selected: WerewolfPlayer | null = null
  let selectedCount = -1
  for (const player of state.players) {
    const count = counts.get(player.playerId) ?? 0
    if (count > selectedCount) {
      selected = player
      selectedCount = count
    }
  }
  return selected?.playerId ?? null
}

function resolveDayVoteTarget(state: WerewolfGameState): string | null {
  const counts = new Map<string, number>()
  for (const vote of state.dayVotes) {
    if (vote.targetPlayerId) {
      counts.set(vote.targetPlayerId, (counts.get(vote.targetPlayerId) ?? 0) + 1)
    }
  }

  let topCount = 0
  let topTargets: string[] = []
  for (const player of state.players) {
    const count = counts.get(player.playerId) ?? 0
    if (count > topCount) {
      topCount = count
      topTargets = [player.playerId]
    } else if (count === topCount && count > 0) {
      topTargets.push(player.playerId)
    }
  }
  return topTargets.length === 1 ? topTargets[0]! : null
}

export function resolveWerewolfNight(input: {
  state: WerewolfGameState
  savedTargetId?: string | null
  poisonedTargetId?: string | null
}): WerewolfGameState {
  const savedTargetId = input.savedTargetId ?? null
  const poisonedTargetId = input.poisonedTargetId ?? null
  let next = input.state
  let wolfKilledPlayerId: string | null = null
  if (input.state.pendingWolfKillTargetId && input.state.pendingWolfKillTargetId !== savedTargetId) {
    wolfKilledPlayerId = input.state.pendingWolfKillTargetId
    next = markPlayerDead(next, input.state.pendingWolfKillTargetId, 'night', 'day_announcement')
  }
  if (poisonedTargetId) {
    next = markPlayerDead(next, poisonedTargetId, 'witch_poison', 'day_announcement')
  }

  const resolved: WerewolfGameState = {
    ...next,
    phase: 'day_announcement',
    currentActorId: null,
    pendingWolfVotes: [],
    pendingWolfKillTargetId: null,
    witchUsedPotionThisNight: false,
    publicEventCount: next.publicEventCount + 1,
  }
  const wolfKilledPlayer = wolfKilledPlayerId ? findPlayer(resolved, wolfKilledPlayerId) : undefined
  if (wolfKilledPlayer?.role === 'hunter' && !wolfKilledPlayer.hunterShotUsed) {
    return {
      ...resolved,
      phase: 'hunter_shot',
      currentActorId: wolfKilledPlayer.playerId,
      pendingHunterShotPlayerId: wolfKilledPlayer.playerId,
    }
  }

  return resolved
}

function applyWolfVote(state: WerewolfGameState, playerId: string, targetPlayerId: string): WerewolfGameState {
  const pendingWolfVotes = [
    ...state.pendingWolfVotes.filter(vote => vote.playerId !== playerId),
    { playerId, targetPlayerId },
  ]
  const next = { ...state, pendingWolfVotes }
  if (pendingWolfVotes.length < livingWolves(state).length) {
    return next
  }

  const pendingWolfKillTargetId = resolveWolfTarget(next)
  return {
    ...next,
    phase: 'night_seer',
    currentActorId: findLivingRole(next, 'seer'),
    pendingWolfKillTargetId,
  }
}

function applySeerCheck(state: WerewolfGameState, playerId: string, targetPlayerId: string): WerewolfGameState {
  const target = findPlayer(state, targetPlayerId)
  if (!target) throw new Error(`Unknown playerId: ${targetPlayerId}`)

  return {
    ...state,
    phase: 'night_witch',
    currentActorId: findLivingRole(state, 'witch'),
    seerChecks: [
      ...state.seerChecks,
      {
        seerPlayerId: playerId,
        targetPlayerId,
        team: teamForRole(target.role),
        round: state.round,
      },
    ],
  }
}

function applyDayVote(state: WerewolfGameState, playerId: string, targetPlayerId: string | null): WerewolfGameState {
  const dayVotes = [
    ...state.dayVotes.filter(vote => vote.playerId !== playerId),
    { playerId, targetPlayerId, round: state.round },
  ]
  let next = { ...state, dayVotes }
  if (dayVotes.length < alivePlayers(state).length) {
    return next
  }

  const exiledPlayerId = resolveDayVoteTarget(next)
  if (!exiledPlayerId) {
    return finishOrAdvanceToNight(next, state.round + 1)
  }

  next = markPlayerDead(next, exiledPlayerId, 'exile', 'day_voting')
  const exiled = findPlayer(next, exiledPlayerId)
  if (exiled?.role === 'hunter' && !exiled.hunterShotUsed) {
    return {
      ...next,
      phase: 'hunter_shot',
      currentActorId: exiledPlayerId,
      pendingHunterShotPlayerId: exiledPlayerId,
    }
  }

  return finishOrAdvanceToNight(next, state.round + 1)
}

function applyHunterShot(state: WerewolfGameState, playerId: string, targetPlayerId: string): WerewolfGameState {
  let next = markPlayerDead(state, targetPlayerId, 'hunter_shot', 'hunter_shot')
  next = withPlayers(next, next.players.map(player => player.playerId === playerId
    ? { ...player, hunterShotUsed: true }
    : player))
  return finishOrAdvanceToNight({
    ...next,
    pendingHunterShotPlayerId: null,
  }, state.round + 1)
}

export function applyWerewolfAction(input: ApplyWerewolfActionInput): WerewolfGameState {
  if (!isLegalAction(input.state, input.playerId, input.action)) {
    throw new Error('Illegal werewolf action')
  }

  switch (input.action.type) {
    case 'wolf_kill_vote':
      return applyWolfVote(input.state, input.playerId, input.action.targetPlayerId)

    case 'seer_check':
      return applySeerCheck(input.state, input.playerId, input.action.targetPlayerId)

    case 'witch_save':
      return resolveWerewolfNight({
        state: {
          ...input.state,
          witchSaveAvailable: false,
          witchUsedPotionThisNight: true,
        },
        savedTargetId: input.action.targetPlayerId,
      })

    case 'witch_poison':
      return resolveWerewolfNight({
        state: {
          ...input.state,
          witchPoisonAvailable: false,
          witchUsedPotionThisNight: true,
        },
        poisonedTargetId: input.action.targetPlayerId,
      })

    case 'witch_pass':
      return resolveWerewolfNight({ state: input.state })

    case 'day_speech':
      return {
        ...input.state,
        speeches: [
          ...input.state.speeches,
          { playerId: input.playerId, text: input.action.text, round: input.state.round },
        ],
        publicEventCount: input.state.publicEventCount + 1,
      }

    case 'skip':
      return input.state

    case 'day_vote':
      return applyDayVote(input.state, input.playerId, input.action.targetPlayerId)

    case 'abstain':
      return applyDayVote(input.state, input.playerId, null)

    case 'hunter_shot':
      return applyHunterShot(input.state, input.playerId, input.action.targetPlayerId)
  }
}
