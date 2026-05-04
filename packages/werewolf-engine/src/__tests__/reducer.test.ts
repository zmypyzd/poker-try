import { describe, expect, it } from 'vitest'
import {
  applyWerewolfAction,
  createInitialWerewolfState,
  resolveWerewolfNight,
} from '../index.js'
import type { WerewolfGameState } from '../index.js'

describe('werewolf reducer', () => {
  it('rejects actions that are illegal for the current phase or player', () => {
    const state = createInitialWerewolfState({ matchId: 'match-reducer-invalid', seed: 'reducer-invalid' })
    const villager = state.players.find(player => player.role === 'villager')!

    expect(() => applyWerewolfAction({
      state: { ...state, phase: 'night_wolves', round: 1 },
      playerId: villager.playerId,
      action: { type: 'wolf_kill_vote', targetPlayerId: state.players[0]!.playerId },
    })).toThrow('Illegal werewolf action')
  })

  it('aggregates wolf kill votes deterministically and advances to the seer phase', () => {
    const state = createInitialWerewolfState({ matchId: 'match-reducer-wolves', seed: 'reducer-wolves' })
    const wolves = state.players.filter(player => player.role === 'werewolf')
    const targets = state.players.filter(player => player.role !== 'werewolf')
    const night = { ...state, phase: 'night_wolves' as const, round: 1 }

    const afterFirst = applyWerewolfAction({
      state: night,
      playerId: wolves[0]!.playerId,
      action: { type: 'wolf_kill_vote', targetPlayerId: targets[1]!.playerId },
    })
    const afterSecond = applyWerewolfAction({
      state: afterFirst,
      playerId: wolves[1]!.playerId,
      action: { type: 'wolf_kill_vote', targetPlayerId: targets[0]!.playerId },
    })
    const afterThird = applyWerewolfAction({
      state: afterSecond,
      playerId: wolves[2]!.playerId,
      action: { type: 'wolf_kill_vote', targetPlayerId: targets[0]!.playerId },
    })

    expect(afterThird.pendingWolfKillTargetId).toBe(targets[0]!.playerId)
    expect(afterThird.phase).toBe('night_seer')
    expect(afterThird.pendingWolfVotes).toHaveLength(3)
  })

  it('resolves tied day votes with no exile and starts the next night', () => {
    const state = createInitialWerewolfState({ matchId: 'match-reducer-votes', seed: 'reducer-votes' })
    const alive = state.players
    let current: WerewolfGameState = { ...state, phase: 'day_voting', round: 1 }

    for (const [index, voter] of alive.entries()) {
      const target = index % 2 === 0 ? alive[1]! : alive[0]!
      current = applyWerewolfAction({
        state: current,
        playerId: voter.playerId,
        action: index === alive.length - 1 || voter.playerId === target.playerId
          ? { type: 'abstain' }
          : { type: 'day_vote', targetPlayerId: target.playerId },
      })
    }

    expect(current.phase).toBe('night_wolves')
    expect(current.round).toBe(2)
    expect(current.players.every(player => player.status === 'alive')).toBe(true)
  })

  it('opens a hunter shot phase when the hunter is exiled and resolves the shot before completion', () => {
    const state = createInitialWerewolfState({ matchId: 'match-reducer-hunter', seed: 'reducer-hunter' })
    const hunter = state.players.find(player => player.role === 'hunter')!
    const target = state.players.find(player => player.playerId !== hunter.playerId)!
    const exiledHunterState = {
      ...state,
      phase: 'hunter_shot' as const,
      round: 1,
      pendingHunterShotPlayerId: hunter.playerId,
      players: state.players.map(player => player.playerId === hunter.playerId
        ? { ...player, status: 'dead' as const, deathCause: 'exile' as const, deathPhase: 'day_voting' as const }
        : player),
    }

    const afterShot = applyWerewolfAction({
      state: exiledHunterState,
      playerId: hunter.playerId,
      action: { type: 'hunter_shot', targetPlayerId: target.playerId },
    })

    expect(afterShot.players.find(player => player.playerId === target.playerId)?.status).toBe('dead')
    expect(afterShot.pendingHunterShotPlayerId).toBeNull()
    expect(afterShot.phase).not.toBe('hunter_shot')
  })

  it('resolves pending wolf kills without requiring a living witch actor', () => {
    const state = createInitialWerewolfState({ matchId: 'match-reducer-dead-witch', seed: 'reducer-dead-witch' })
    const witch = state.players.find(player => player.role === 'witch')!
    const target = state.players.find(player => player.playerId !== witch.playerId)!
    const nightWithoutWitch: WerewolfGameState = {
      ...state,
      phase: 'night_witch',
      round: 1,
      currentActorId: null,
      pendingWolfKillTargetId: target.playerId,
      players: state.players.map(player => player.playerId === witch.playerId
        ? { ...player, status: 'dead', deathCause: 'night', deathPhase: 'day_announcement' }
        : player),
    }

    const resolved = resolveWerewolfNight({ state: nightWithoutWitch })

    expect(resolved.phase).toBe('day_announcement')
    expect(resolved.players.find(player => player.playerId === target.playerId)?.status).toBe('dead')
    expect(resolved.pendingWolfKillTargetId).toBeNull()
  })

  it('opens a hunter shot phase when the hunter is killed by wolves', () => {
    let state: WerewolfGameState = createInitialWerewolfState({
      matchId: 'match-reducer-hunter-night',
      seed: 'reducer-hunter-night',
    })
    const hunter = state.players.find(player => player.role === 'hunter')!
    const wolves = state.players.filter(player => player.role === 'werewolf')
    const seer = state.players.find(player => player.role === 'seer')!
    const witch = state.players.find(player => player.role === 'witch')!
    const seerTarget = state.players.find(player => player.playerId !== seer.playerId)!

    state = { ...state, phase: 'night_wolves', round: 1 }
    for (const wolf of wolves) {
      state = applyWerewolfAction({
        state,
        playerId: wolf.playerId,
        action: { type: 'wolf_kill_vote', targetPlayerId: hunter.playerId },
      })
    }
    state = applyWerewolfAction({
      state,
      playerId: seer.playerId,
      action: { type: 'seer_check', targetPlayerId: seerTarget.playerId },
    })

    const resolved = applyWerewolfAction({
      state,
      playerId: witch.playerId,
      action: { type: 'witch_pass' },
    })

    expect(resolved.phase).toBe('hunter_shot')
    expect(resolved.currentActorId).toBe(hunter.playerId)
    expect(resolved.pendingHunterShotPlayerId).toBe(hunter.playerId)
  })
})
