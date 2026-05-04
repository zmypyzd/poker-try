import { describe, expect, it } from 'vitest'
import {
  assertPublicArtifactSafe,
  redactPublicArtifactValue,
} from '../index.js'

describe('werewolf artifact redaction', () => {
  it('removes private roles, night actions, prompts, and private state hashes from public artifacts', () => {
    const redacted = redactPublicArtifactValue({
      matchId: 'match-artifact',
      player: {
        playerId: 'p1',
        status: 'dead',
        role: 'seer',
      },
      data: {
        wolfKillTargetPlayerId: 'p4',
        seerResult: { targetPlayerId: 'p2', team: 'werewolves' },
        privatePrompt: 'hidden prompt',
      },
      privateStateHash: 'b'.repeat(64),
      reasoningSummary: {
        keyObservations: ['Public-safe summary'],
      },
    })

    const serialized = JSON.stringify(redacted)
    expect(serialized).toContain('Public-safe summary')
    expect(serialized).not.toContain('seer')
    expect(serialized).not.toContain('wolfKillTargetPlayerId')
    expect(serialized).not.toContain('privateStateHash')
    expect(serialized).not.toContain('hidden prompt')
  })

  it('throws when a public artifact still contains forbidden private fields', () => {
    expect(() => assertPublicArtifactSafe({
      eventType: 'match_completed',
      data: {
        winner: 'village',
        roles: { p1: 'werewolf' },
      },
    })).toThrow('Public artifact contains forbidden key')

    expect(() => assertPublicArtifactSafe({
      traceId: 'trace-001',
      publicStateHash: 'a'.repeat(64),
      privateStateHash: 'b'.repeat(64),
    })).toThrow('Public artifact contains forbidden key')
  })
})
