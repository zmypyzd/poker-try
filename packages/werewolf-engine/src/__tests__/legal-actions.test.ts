import { describe, expect, it } from 'vitest'
import {
  createInitialWerewolfState,
  getLegalActions,
} from '../index.js'

describe('werewolf legal actions', () => {
  it('allows living wolves to vote only alive non-wolf targets at night', () => {
    const state = createInitialWerewolfState({ matchId: 'match-legal-wolf', seed: 'legal-wolf' })
    const wolf = state.players.find(player => player.role === 'werewolf')!
    const aliveNonWolves = state.players.filter(player => player.role !== 'werewolf').map(player => player.playerId)

    const legalActions = getLegalActions({ ...state, phase: 'night_wolves', round: 1 }, wolf.playerId)

    expect(legalActions).toEqual([
      { actionType: 'wolf_kill_vote', targetPlayerIds: aliveNonWolves },
    ])
  })

  it('gives the seer alive non-self check targets and lets repeat checks remain legal', () => {
    const state = createInitialWerewolfState({ matchId: 'match-legal-seer', seed: 'legal-seer' })
    const seer = state.players.find(player => player.role === 'seer')!

    const legalActions = getLegalActions({
      ...state,
      phase: 'night_seer',
      round: 2,
      seerChecks: [{ seerPlayerId: seer.playerId, targetPlayerId: state.players[0]!.playerId, team: 'village', round: 1 }],
    }, seer.playerId)

    expect(legalActions).toEqual([
      {
        actionType: 'seer_check',
        targetPlayerIds: state.players
          .filter(player => player.status === 'alive' && player.playerId !== seer.playerId)
          .map(player => player.playerId),
      },
    ])
  })

  it('gives the witch one potion choice per night and excludes the wolf target from poison', () => {
    const state = createInitialWerewolfState({ matchId: 'match-legal-witch', seed: 'legal-witch' })
    const witch = state.players.find(player => player.role === 'witch')!
    const target = state.players.find(player => player.playerId !== witch.playerId)!
    const poisonTargets = state.players
      .filter(player => player.status === 'alive' && player.playerId !== target.playerId)
      .map(player => player.playerId)

    const legalActions = getLegalActions({
      ...state,
      phase: 'night_witch',
      round: 1,
      pendingWolfKillTargetId: target.playerId,
    }, witch.playerId)

    expect(legalActions).toEqual([
      { actionType: 'witch_pass' },
      { actionType: 'witch_save', targetPlayerIds: [target.playerId] },
      { actionType: 'witch_poison', targetPlayerIds: poisonTargets },
    ])
  })

  it('allows living players to speak during discussion and vote or abstain during voting', () => {
    const state = createInitialWerewolfState({ matchId: 'match-legal-day', seed: 'legal-day' })
    const player = state.players[0]!

    expect(getLegalActions({ ...state, phase: 'day_discussion', round: 1 }, player.playerId)).toEqual([
      { actionType: 'day_speech', maxLength: 500 },
      { actionType: 'skip' },
    ])

    expect(getLegalActions({ ...state, phase: 'day_voting', round: 1 }, player.playerId)).toEqual([
      {
        actionType: 'day_vote',
        targetPlayerIds: state.players
          .filter(target => target.playerId !== player.playerId)
          .map(target => target.playerId),
      },
      { actionType: 'abstain' },
    ])
  })

  it('blocks dead players except for the pending hunter shot and blocks completed matches', () => {
    const state = createInitialWerewolfState({ matchId: 'match-legal-dead', seed: 'legal-dead' })
    const hunter = state.players.find(player => player.role === 'hunter')!
    const deadHunterState = {
      ...state,
      phase: 'hunter_shot' as const,
      pendingHunterShotPlayerId: hunter.playerId,
      players: state.players.map(player => {
        if (player.playerId === hunter.playerId) {
          return { ...player, status: 'dead' as const, deathCause: 'exile' as const, deathPhase: 'day_voting' as const }
        }
        if (player.playerId === state.players[0]!.playerId) {
          return { ...player, status: 'dead' as const, deathCause: 'night' as const, deathPhase: 'day_announcement' as const }
        }
        return player
      }),
    }

    expect(getLegalActions(deadHunterState, hunter.playerId)).toEqual([
      {
        actionType: 'hunter_shot',
        targetPlayerIds: deadHunterState.players
          .filter(player => player.status === 'alive')
          .map(player => player.playerId),
      },
    ])
    expect(getLegalActions(deadHunterState, state.players[0]!.playerId)).toEqual([])
    expect(getLegalActions({ ...state, phase: 'complete', winner: 'village' }, state.players[0]!.playerId)).toEqual([])
  })
})
