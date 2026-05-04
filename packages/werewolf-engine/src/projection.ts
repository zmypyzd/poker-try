import {
  type WerewolfGameState,
  type WerewolfPrivateState,
  type WerewolfPublicState,
} from './types.js'

function requirePlayer(state: WerewolfGameState, playerId: string) {
  const player = state.players.find(candidate => candidate.playerId === playerId)
  if (!player) {
    throw new Error(`Unknown playerId: ${playerId}`)
  }
  return player
}

function alivePoisonTargets(state: WerewolfGameState): string[] {
  return state.players
    .filter(player => player.status === 'alive' && player.playerId !== state.pendingWolfKillTargetId)
    .map(player => player.playerId)
}

export function toPublicState(state: WerewolfGameState): WerewolfPublicState {
  return {
    game: 'werewolf',
    matchId: state.matchId,
    rulesetVersion: state.rulesetVersion,
    revealPolicy: state.revealPolicy,
    phase: state.phase,
    round: state.round,
    currentActorId: state.currentActorId,
    publicEventCount: state.publicEventCount,
    players: state.players.map(player => ({
      playerId: player.playerId,
      seatIndex: player.seatIndex,
      status: player.status,
      canAct: player.status === 'alive' || state.pendingHunterShotPlayerId === player.playerId,
      deathPhase: player.deathPhase,
    })),
  }
}

export function toPrivateState(state: WerewolfGameState, playerId: string): WerewolfPrivateState {
  const player = requirePlayer(state, playerId)
  const privateState: WerewolfPrivateState = {
    playerId,
    role: player.role,
    team: player.team,
  }

  if (player.role === 'werewolf') {
    privateState.werewolf = {
      teammatePlayerIds: state.players
        .filter(candidate => (
          candidate.role === 'werewolf' &&
          candidate.playerId !== playerId &&
          candidate.status === 'alive'
        ))
        .map(candidate => candidate.playerId),
      currentNightVotes: [...state.pendingWolfVotes],
    }
  }

  if (player.role === 'seer') {
    privateState.seer = {
      checks: state.seerChecks
        .filter(check => check.seerPlayerId === playerId)
        .map(check => ({
          targetPlayerId: check.targetPlayerId,
          team: check.team,
          round: check.round,
        })),
    }
  }

  if (player.role === 'witch') {
    privateState.witch = {
      saveAvailable: state.witchSaveAvailable,
      poisonAvailable: state.witchPoisonAvailable,
      currentWolfKillTargetPlayerId: state.pendingWolfKillTargetId,
      poisonTargetPlayerIds: alivePoisonTargets(state),
    }
  }

  if (player.role === 'hunter') {
    privateState.hunter = {
      shotAvailable: state.pendingHunterShotPlayerId === playerId && !player.hunterShotUsed,
    }
  }

  return privateState
}
