import { describe, expect, it } from 'vitest'
import {
  WerewolfDecisionRequestSchema,
  WerewolfDecisionResponseSchema,
  WerewolfDecisionTraceLogSchema,
  WerewolfDecisionTraceSchema,
  WerewolfLegalActionSchema,
  WerewolfPrivateStateSchema,
  WerewolfPublicStateSchema,
  WerewolfReasoningSummarySchema,
  WerewolfReplayEventSchema,
  WerewolfReplayLogSchema,
} from '../schemas.js'

const now = 1_777_280_000_000
const hash = 'a'.repeat(64)

const publicState = {
  game: 'werewolf',
  matchId: 'werewolf-demo-001-match',
  rulesetVersion: 'werewolf-9p-v1',
  revealPolicy: 'none',
  phase: 'day_discussion',
  round: 1,
  currentActorId: 'p1',
  players: Array.from({ length: 9 }, (_, index) => ({
    playerId: `p${index + 1}`,
    seatIndex: index,
    status: 'alive',
    canAct: index === 0,
  })),
  publicEventCount: 12,
}

const privateState = {
  playerId: 'p1',
  role: 'werewolf',
  team: 'werewolves',
  werewolf: {
    teammatePlayerIds: ['p2', 'p3'],
    currentNightVotes: [{ playerId: 'p2', targetPlayerId: 'p7' }],
  },
}

const legalActions = [
  { actionType: 'day_speech', maxLength: 500 },
  {
    actionType: 'day_vote',
    targetPlayerIds: ['p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9'],
  },
  { actionType: 'abstain' },
]

const reasoningSummary = {
  intent: 'deception',
  confidence: 0.66,
  riskLevel: 'medium',
  keyObservations: [
    'The village is split across two public vote candidates',
    'The seer claim has no public confirmation',
  ],
  consideredActions: [
    {
      actionType: 'day_speech',
      reason: 'Keep pressure on the existing public suspect',
    },
    {
      actionType: 'day_vote',
      targetPlayerId: 'p7',
      reason: 'A public vote here preserves the current cover story',
    },
  ],
}

function makeDecisionTrace() {
  return {
    traceId: 'trace-001',
    matchId: 'werewolf-demo-001-match',
    requestId: 'request-001',
    agentId: 'agent-001',
    playerId: 'p1',
    phase: 'day_discussion',
    round: 1,
    publicStateHash: hash,
    legalActions,
    responseAction: {
      type: 'day_speech',
      text: 'I still think p7 is avoiding the public vote history.',
    },
    appliedAction: {
      type: 'day_speech',
      text: 'I still think p7 is avoiding the public vote history.',
    },
    latencyMs: 42,
    timedOut: false,
    invalidReason: null,
    reasoningSummary,
    createdAt: now,
  }
}

describe('werewolf schemas', () => {
  it('accepts valid Werewolf public/private state, decisions, replay events, and traces', () => {
    const parsedPublicState = WerewolfPublicStateSchema.parse(publicState)
    const parsedPrivateState = WerewolfPrivateStateSchema.parse(privateState)
    const parsedLegalAction = WerewolfLegalActionSchema.parse(legalActions[0])
    const parsedReasoning = WerewolfReasoningSummarySchema.parse(reasoningSummary)

    const parsedRequest = WerewolfDecisionRequestSchema.parse({
      requestId: 'request-001',
      matchId: 'werewolf-demo-001-match',
      agentId: 'agent-001',
      playerId: 'p1',
      publicState,
      privateState,
      legalActions,
      timeoutMs: 5000,
    })

    const parsedResponse = WerewolfDecisionResponseSchema.parse({
      requestId: 'request-001',
      agentId: 'agent-001',
      action: {
        type: 'day_speech',
        text: 'I still think p7 is avoiding the public vote history.',
      },
      reasoningSummary,
    })

    const parsedReplayEvent = WerewolfReplayEventSchema.parse({
      eventId: 'werewolf-demo-001-match-000012-day_speech',
      matchId: 'werewolf-demo-001-match',
      sequence: 12,
      phase: 'day_discussion',
      round: 1,
      eventType: 'day_speech',
      timestamp: now,
      data: {
        playerId: 'p1',
        text: 'I still think p7 is avoiding the public vote history.',
      },
    })

    const parsedTrace = WerewolfDecisionTraceSchema.parse(makeDecisionTrace())

    expect(parsedPublicState.revealPolicy).toBe('none')
    expect(parsedPrivateState.werewolf?.teammatePlayerIds).toEqual(['p2', 'p3'])
    expect(parsedLegalAction.actionType).toBe('day_speech')
    expect(parsedReasoning.consideredActions).toHaveLength(2)
    expect(parsedRequest.legalActions).toHaveLength(3)
    expect(parsedResponse.action.type).toBe('day_speech')
    expect(parsedReplayEvent.eventType).toBe('day_speech')
    expect(parsedTrace.publicStateHash).toBe(hash)
  })

  it('keeps Werewolf schemas independent from poker actions and phases', () => {
    expect(() => WerewolfLegalActionSchema.parse({ actionType: 'fold' })).toThrow()
    expect(() => WerewolfPublicStateSchema.parse({
      ...publicState,
      phase: 'flop',
    })).toThrow()
    expect(() => WerewolfDecisionResponseSchema.parse({
      requestId: 'request-001',
      agentId: 'agent-001',
      action: { type: 'bet', amount: 100 },
    })).toThrow()
  })

  it('rejects hidden roles and private night data in public state and replay artifacts', () => {
    expect(() => WerewolfPublicStateSchema.parse({
      ...publicState,
      players: [
        { ...publicState.players[0], role: 'seer' },
        ...publicState.players.slice(1),
      ],
    })).toThrow()

    expect(() => WerewolfPublicStateSchema.parse({
      ...publicState,
      seerResult: { targetPlayerId: 'p4', team: 'werewolves' },
    })).toThrow()

    expect(() => WerewolfPublicStateSchema.parse({
      ...publicState,
      wolfKillTargetPlayerId: 'p7',
    })).toThrow()

    expect(() => WerewolfReplayEventSchema.parse({
      eventId: 'werewolf-demo-001-match-000020-complete',
      matchId: 'werewolf-demo-001-match',
      sequence: 20,
      phase: 'complete',
      round: 2,
      eventType: 'match_completed',
      timestamp: now,
      data: {
        winner: 'village',
        roles: { p1: 'werewolf' },
      },
    })).toThrow()
  })

  it('rejects raw thought fields, private prompts, and unknown private payloads', () => {
    expect(() => WerewolfReasoningSummarySchema.parse({
      ...reasoningSummary,
      rawChainOfThought: 'private reasoning',
    })).toThrow()

    expect(() => WerewolfDecisionResponseSchema.parse({
      requestId: 'request-001',
      agentId: 'agent-001',
      action: { type: 'abstain' },
      thought: 'private reasoning',
    })).toThrow()

    expect(() => WerewolfDecisionRequestSchema.parse({
      requestId: 'request-001',
      matchId: 'werewolf-demo-001-match',
      agentId: 'agent-001',
      playerId: 'p1',
      publicState,
      privateState: {
        ...privateState,
        privatePrompt: 'hidden prompt',
      },
      legalActions,
      timeoutMs: 5000,
    })).toThrow()

    expect(() => WerewolfPrivateStateSchema.parse({
      ...privateState,
      arbitrarySecret: 'not allowed',
    })).toThrow()

    expect(() => WerewolfDecisionTraceSchema.parse({
      ...makeDecisionTrace(),
      chainOfThought: 'private reasoning',
    })).toThrow()
  })

  it('rejects privateStateHash in public Werewolf decision traces', () => {
    expect(() => WerewolfDecisionTraceSchema.parse({
      ...makeDecisionTrace(),
      privateStateHash: 'b'.repeat(64),
    })).toThrow()
  })

  it('enforces public speech, reasoning, legal action, replay, and trace bounds', () => {
    expect(() => WerewolfDecisionResponseSchema.parse({
      requestId: 'request-001',
      agentId: 'agent-001',
      action: { type: 'day_speech', text: 'x'.repeat(501) },
    })).toThrow()

    expect(() => WerewolfReasoningSummarySchema.parse({
      ...reasoningSummary,
      keyObservations: Array.from({ length: 6 }, (_, index) => `Observation ${index}`),
    })).toThrow()

    expect(() => WerewolfReasoningSummarySchema.parse({
      ...reasoningSummary,
      consideredActions: Array.from({ length: 7 }, (_, index) => ({
        actionType: 'abstain',
        reason: `Option ${index}`,
      })),
    })).toThrow()

    expect(() => WerewolfDecisionRequestSchema.parse({
      requestId: 'request-001',
      matchId: 'werewolf-demo-001-match',
      agentId: 'agent-001',
      playerId: 'p1',
      publicState,
      privateState,
      legalActions: Array.from({ length: 17 }, () => ({ actionType: 'abstain' })),
      timeoutMs: 5000,
    })).toThrow()

    const replayEvent = {
      eventId: 'werewolf-demo-001-match-000012-day_speech',
      matchId: 'werewolf-demo-001-match',
      sequence: 12,
      phase: 'day_discussion',
      round: 1,
      eventType: 'day_speech',
      timestamp: now,
      data: { playerId: 'p1', text: 'Public speech' },
    }
    expect(() => WerewolfReplayLogSchema.parse(Array.from({ length: 1001 }, () => replayEvent))).toThrow()
    expect(() => WerewolfDecisionTraceLogSchema.parse(
      Array.from({ length: 301 }, (_, index) => ({
        ...makeDecisionTrace(),
        traceId: `trace-${index}`,
      })),
    )).toThrow()
  })
})
