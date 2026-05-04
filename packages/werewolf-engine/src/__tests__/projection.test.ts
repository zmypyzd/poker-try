import { describe, expect, it } from 'vitest'
import {
  createInitialWerewolfState,
  toPrivateState,
  toPublicState,
} from '../index.js'

describe('werewolf projections', () => {
  it('omits hidden roles and private night data from the public projection', () => {
    const state = createInitialWerewolfState({ matchId: 'match-projection', seed: 'projection-seed' })
    const publicState = toPublicState({
      ...state,
      phase: 'night_wolves',
      pendingWolfVotes: [{ playerId: state.players[0]!.playerId, targetPlayerId: state.players[4]!.playerId }],
      pendingWolfKillTargetId: state.players[4]!.playerId,
      seerChecks: [{ seerPlayerId: state.players[1]!.playerId, targetPlayerId: state.players[2]!.playerId, team: 'werewolves', round: 1 }],
    })

    expect(publicState.players).toHaveLength(9)
    expect(publicState.players.some(player => 'role' in player)).toBe(false)
    expect('pendingWolfVotes' in publicState).toBe(false)
    expect('pendingWolfKillTargetId' in publicState).toBe(false)
    expect('seerChecks' in publicState).toBe(false)
  })

  it('shows each role only the private information allowed by the matrix', () => {
    const state = createInitialWerewolfState({ matchId: 'match-private', seed: 'private-seed' })
    const wolf = state.players.find(player => player.role === 'werewolf')!
    const seer = state.players.find(player => player.role === 'seer')!
    const witch = state.players.find(player => player.role === 'witch')!
    const villager = state.players.find(player => player.role === 'villager')!
    const checkedWolf = state.players.find(player => player.role === 'werewolf' && player.playerId !== wolf.playerId)!
    const stateWithSecrets = {
      ...state,
      pendingWolfVotes: [{ playerId: wolf.playerId, targetPlayerId: villager.playerId }],
      pendingWolfKillTargetId: villager.playerId,
      seerChecks: [{ seerPlayerId: seer.playerId, targetPlayerId: checkedWolf.playerId, team: 'werewolves' as const, round: 1 }],
    }

    const villagerPrivate = toPrivateState(stateWithSecrets, villager.playerId)
    const wolfPrivate = toPrivateState(stateWithSecrets, wolf.playerId)
    const seerPrivate = toPrivateState(stateWithSecrets, seer.playerId)
    const witchPrivate = toPrivateState(stateWithSecrets, witch.playerId)

    expect(villagerPrivate.role).toBe('villager')
    expect(villagerPrivate.werewolf).toBeUndefined()
    expect(villagerPrivate.seer).toBeUndefined()
    expect(wolfPrivate.werewolf?.teammatePlayerIds).toHaveLength(2)
    expect(wolfPrivate.werewolf?.currentNightVotes).toEqual(stateWithSecrets.pendingWolfVotes)
    expect(seerPrivate.seer?.checks).toEqual([{
      targetPlayerId: checkedWolf.playerId,
      team: 'werewolves',
      round: 1,
    }])
    expect(seerPrivate.seer?.checks[0]).not.toHaveProperty('seerPlayerId')
    expect(witchPrivate.witch?.currentWolfKillTargetPlayerId).toBe(villager.playerId)
    expect(witchPrivate.witch?.saveAvailable).toBe(true)
  })
})
