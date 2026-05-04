import {
  WEREWOLF_MAX_SPEECH_LENGTH,
  type WerewolfGameState,
  type WerewolfLegalAction,
  type WerewolfPlayer,
} from './types.js'

function findPlayer(state: WerewolfGameState, playerId: string): WerewolfPlayer | null {
  return state.players.find(player => player.playerId === playerId) ?? null
}

function alivePlayers(state: WerewolfGameState): WerewolfPlayer[] {
  return state.players.filter(player => player.status === 'alive')
}

function aliveTargetIds(state: WerewolfGameState, predicate: (player: WerewolfPlayer) => boolean): string[] {
  return alivePlayers(state).filter(predicate).map(player => player.playerId)
}

function hunterShotActions(state: WerewolfGameState, player: WerewolfPlayer): WerewolfLegalAction[] {
  if (
    state.phase !== 'hunter_shot' ||
    state.pendingHunterShotPlayerId !== player.playerId ||
    player.hunterShotUsed
  ) {
    return []
  }

  return [{
    actionType: 'hunter_shot',
    targetPlayerIds: aliveTargetIds(state, target => target.playerId !== player.playerId),
  }]
}

export function getLegalActions(state: WerewolfGameState, playerId: string): WerewolfLegalAction[] {
  const player = findPlayer(state, playerId)
  if (!player || state.phase === 'complete' || state.winner) {
    return []
  }

  if (player.status === 'dead') {
    return hunterShotActions(state, player)
  }

  switch (state.phase) {
    case 'night_wolves':
      if (player.role !== 'werewolf') return []
      return [{
        actionType: 'wolf_kill_vote',
        targetPlayerIds: aliveTargetIds(state, target => target.role !== 'werewolf'),
      }]

    case 'night_seer':
      if (player.role !== 'seer') return []
      return [{
        actionType: 'seer_check',
        targetPlayerIds: aliveTargetIds(state, target => target.playerId !== player.playerId),
      }]

    case 'night_witch': {
      if (player.role !== 'witch') return []
      const actions: WerewolfLegalAction[] = [{ actionType: 'witch_pass' }]
      if (state.witchUsedPotionThisNight) return actions
      if (state.witchSaveAvailable && state.pendingWolfKillTargetId) {
        actions.push({
          actionType: 'witch_save',
          targetPlayerIds: [state.pendingWolfKillTargetId],
        })
      }
      if (state.witchPoisonAvailable) {
        actions.push({
          actionType: 'witch_poison',
          targetPlayerIds: aliveTargetIds(state, target => target.playerId !== state.pendingWolfKillTargetId),
        })
      }
      return actions
    }

    case 'day_discussion':
      return [
        { actionType: 'day_speech', maxLength: WEREWOLF_MAX_SPEECH_LENGTH },
        { actionType: 'skip' },
      ]

    case 'day_voting':
      return [
        {
          actionType: 'day_vote',
          targetPlayerIds: aliveTargetIds(state, target => target.playerId !== player.playerId),
        },
        { actionType: 'abstain' },
      ]

    case 'hunter_shot':
      return hunterShotActions(state, player)

    case 'setup':
    case 'day_announcement':
      return []
  }
}
