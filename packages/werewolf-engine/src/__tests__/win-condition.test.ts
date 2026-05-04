import { describe, expect, it } from 'vitest'
import {
  createInitialWerewolfState,
  evaluateWinCondition,
} from '../index.js'

describe('werewolf win conditions', () => {
  it('returns village when no werewolves remain alive', () => {
    const state = createInitialWerewolfState({ matchId: 'match-win-village', seed: 'win-village' })

    expect(evaluateWinCondition({
      ...state,
      players: state.players.map(player => player.role === 'werewolf'
        ? { ...player, status: 'dead' as const, deathCause: 'exile' as const, deathPhase: 'day_voting' as const }
        : player),
    })).toBe('village')
  })

  it('returns werewolves when living wolves are at parity with living village players', () => {
    const state = createInitialWerewolfState({ matchId: 'match-win-wolves', seed: 'win-wolves' })
    let livingVillage = 0

    expect(evaluateWinCondition({
      ...state,
      players: state.players.map(player => {
        if (player.role === 'werewolf') return player
        livingVillage += 1
        return livingVillage <= 3
          ? player
          : { ...player, status: 'dead' as const, deathCause: 'night' as const, deathPhase: 'day_announcement' as const }
      }),
    })).toBe('werewolves')
  })

  it('continues while both teams are alive and wolves are below parity', () => {
    const state = createInitialWerewolfState({ matchId: 'match-win-none', seed: 'win-none' })

    expect(evaluateWinCondition(state)).toBeNull()
  })

  it('returns draw after max rounds only when no team has already won', () => {
    const state = createInitialWerewolfState({ matchId: 'match-win-draw', seed: 'win-draw' })

    expect(evaluateWinCondition({ ...state, round: 10 })).toBe('draw_max_rounds')
  })
})
