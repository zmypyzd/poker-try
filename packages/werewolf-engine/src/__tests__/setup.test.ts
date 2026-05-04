import { describe, expect, it } from 'vitest'
import {
  WEREWOLF_ROLE_BAG,
  WEREWOLF_RULESET_VERSION,
  createInitialWerewolfState,
} from '../index.js'
import type { WerewolfRole } from '../index.js'

function countRoles(roles: readonly WerewolfRole[]) {
  return roles.reduce<Record<WerewolfRole, number>>((counts, role) => {
    counts[role] += 1
    return counts
  }, {
    werewolf: 0,
    seer: 0,
    witch: 0,
    hunter: 0,
    villager: 0,
  })
}

describe('werewolf setup', () => {
  it('creates the fixed 9-player role bag', () => {
    expect(WEREWOLF_ROLE_BAG).toHaveLength(9)
    expect(countRoles(WEREWOLF_ROLE_BAG)).toEqual({
      werewolf: 3,
      seer: 1,
      witch: 1,
      hunter: 1,
      villager: 3,
    })
  })

  it('assigns roles deterministically by seed without mutating the role bag', () => {
    const playerIds = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9']
    const first = createInitialWerewolfState({ matchId: 'match-a', seed: 'seed-a', playerIds })
    const second = createInitialWerewolfState({ matchId: 'match-a', seed: 'seed-a', playerIds })
    const different = createInitialWerewolfState({ matchId: 'match-b', seed: 'seed-b', playerIds })

    expect(first.players.map(player => player.role)).toEqual(second.players.map(player => player.role))
    expect(first.players.map(player => player.role)).not.toEqual(different.players.map(player => player.role))
    expect(countRoles(first.players.map(player => player.role))).toEqual(countRoles(WEREWOLF_ROLE_BAG))
  })

  it('initializes a pure match state with stable ruleset metadata', () => {
    const state = createInitialWerewolfState({
      matchId: 'werewolf-demo-001-match',
      seed: 'werewolf-demo-001',
    })

    expect(state.game).toBe('werewolf')
    expect(state.rulesetVersion).toBe(WEREWOLF_RULESET_VERSION)
    expect(state.revealPolicy).toBe('none')
    expect(state.phase).toBe('setup')
    expect(state.round).toBe(0)
    expect(state.players).toHaveLength(9)
    expect(state.players.every(player => player.status === 'alive')).toBe(true)
  })
})
