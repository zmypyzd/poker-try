import type {
  WerewolfAction,
  WerewolfLegalAction,
  WerewolfPhase,
} from '@agent-poker/werewolf-engine'
import type {
  WerewolfDecisionResponse,
  WerewolfReasoningSummary,
} from './types.js'

function sortedTargets(action: WerewolfLegalAction): string[] {
  return [...(action.targetPlayerIds ?? [])].sort()
}

export function isActionLegal(legalActions: readonly WerewolfLegalAction[], action: WerewolfAction): boolean {
  return legalActions.some(legalAction => {
    if (legalAction.actionType !== action.type) return false
    if ('targetPlayerId' in action) {
      return legalAction.targetPlayerIds?.includes(action.targetPlayerId) ?? false
    }
    if (action.type === 'day_speech') {
      return action.text.length <= (legalAction.maxLength ?? 0)
    }
    return true
  })
}

export function chooseFallbackAction(legalActions: readonly WerewolfLegalAction[]): WerewolfAction {
  const vote = legalActions.find(action => action.actionType === 'day_vote')
  const voteTarget = vote ? sortedTargets(vote)[0] : undefined
  if (voteTarget) return { type: 'day_vote', targetPlayerId: voteTarget }

  const speech = legalActions.find(action => action.actionType === 'day_speech')
  if (speech) return { type: 'day_speech', text: 'I will stay with the public record for this round.' }

  const abstain = legalActions.find(action => action.actionType === 'abstain')
  if (abstain) return { type: 'abstain' }

  const skip = legalActions.find(action => action.actionType === 'skip')
  if (skip) return { type: 'skip' }

  const pass = legalActions.find(action => action.actionType === 'witch_pass')
  if (pass) return { type: 'witch_pass' }

  const targeted = legalActions.find(action => (action.targetPlayerIds?.length ?? 0) > 0)
  const targetPlayerId = targeted ? sortedTargets(targeted)[0] : undefined
  if (targeted?.actionType === 'wolf_kill_vote' && targetPlayerId) return { type: 'wolf_kill_vote', targetPlayerId }
  if (targeted?.actionType === 'seer_check' && targetPlayerId) return { type: 'seer_check', targetPlayerId }
  if (targeted?.actionType === 'witch_save' && targetPlayerId) return { type: 'witch_save', targetPlayerId }
  if (targeted?.actionType === 'witch_poison' && targetPlayerId) return { type: 'witch_poison', targetPlayerId }
  if (targeted?.actionType === 'hunter_shot' && targetPlayerId) return { type: 'hunter_shot', targetPlayerId }

  return { type: 'skip' }
}

function reasoningSummary(phase: WerewolfPhase, action: WerewolfAction): WerewolfReasoningSummary {
  return {
    intent: phase.startsWith('night_') ? 'survival' : 'deduction',
    confidence: 0.6,
    riskLevel: 'medium',
    keyObservations: [
      'Only public chronology is used for this scripted decision.',
      'The fallback order is deterministic for replay stability.',
    ],
    consideredActions: [
      {
        actionType: action.type,
        targetPlayerId: 'targetPlayerId' in action ? action.targetPlayerId : undefined,
        reason: 'Select the first legal deterministic action for this phase.',
      },
    ],
  }
}

export function chooseScriptedDecision(input: {
  playerId: string
  phase: WerewolfPhase
  round: number
  legalActions: readonly WerewolfLegalAction[]
}): WerewolfDecisionResponse {
  const preferred = input.legalActions.find(action => action.actionType === 'witch_pass')
    ? { type: 'witch_pass' as const }
    : chooseFallbackAction(input.legalActions)

  if (preferred.type === 'day_speech') {
    const action: WerewolfAction = {
      type: 'day_speech',
      text: `${input.playerId} tracks public events in round ${input.round}.`,
    }
    return { action, reasoningSummary: reasoningSummary(input.phase, action) }
  }

  return {
    action: preferred,
    reasoningSummary: reasoningSummary(input.phase, preferred),
  }
}
