import { mkdtemp, readFile, rm, writeFile } from 'fs/promises'
import { join } from 'path'
import { tmpdir } from 'os'
import { describe, expect, it } from 'vitest'
import {
  compareArtifactBytes,
  formatCliError,
  getWerewolfHelpText,
  runWerewolfSimulation,
  scanWerewolfArtifactPrivacy,
  verifyWerewolfArtifacts,
} from '../index.js'
import { writeWerewolfArtifacts } from '../write-artifacts.js'
import type { MatchRunResult } from '../types.js'

async function tempOutputDir(name: string): Promise<string> {
  return mkdtemp(join(tmpdir(), `${name}-`))
}

async function readFiles(paths: string[]): Promise<string[]> {
  return Promise.all(paths.map(path => readFile(path, 'utf8')))
}

describe('werewolf simulation runner', () => {
  it('produces byte-stable public artifacts for the same seed', async () => {
    const outA = await tempOutputDir('werewolf-a')
    const outB = await tempOutputDir('werewolf-b')
    try {
      const first = await runWerewolfSimulation({
        seed: 'werewolf-demo-001',
        outDir: outA,
        clean: true,
      })
      const second = await runWerewolfSimulation({
        seed: 'werewolf-demo-001',
        outDir: outB,
        clean: true,
      })

      expect(first.matchId).toBe(second.matchId)
      expect(first.files.map(file => file.relativePath)).toEqual(second.files.map(file => file.relativePath))
      expect(await readFiles(first.files.map(file => file.path))).toEqual(
        await readFiles(second.files.map(file => file.path)),
      )
    } finally {
      await rm(outA, { recursive: true, force: true })
      await rm(outB, { recursive: true, force: true })
    }
  })

  it('verifies determinism and public artifact privacy', async () => {
    const outDir = await tempOutputDir('werewolf-verify')
    try {
      const result = await verifyWerewolfArtifacts({
        seed: 'werewolf-demo-001',
        outDir,
        clean: true,
      })

      expect(result.deterministic).toBe(true)
      expect(result.privateSafe).toBe(true)
      expect(result.lines).toContain('DETERMINISM PASS')
      expect(result.lines).toContain('PRIVACY PASS')
    } finally {
      await rm(outDir, { recursive: true, force: true })
    }
  })

  it('records timeout and invalid-action fallbacks without leaking private state hashes', async () => {
    const outDir = await tempOutputDir('werewolf-fallback')
    try {
      const result = await runWerewolfSimulation({
        seed: 'werewolf-demo-001',
        outDir,
        clean: true,
        timeoutPlayerIds: ['p3'],
        invalidActionPlayerIds: ['p2'],
        timeoutMs: 1,
      })
      const traceBytes = await readFile(result.paths.decisionTrace, 'utf8')

      expect(traceBytes).toContain('"timedOut":true')
      expect(traceBytes).toContain('"fallbackReason":"timeout"')
      expect(traceBytes).toContain('"fallbackReason":"invalid_action"')
      expect(traceBytes).not.toContain('privateStateHash')
    } finally {
      await rm(outDir, { recursive: true, force: true })
    }
  })

  it('rejects unsafe match IDs before using them as artifact paths', async () => {
    const outDir = await tempOutputDir('werewolf-paths')
    const matchId = '../escaped-match'
    const run: MatchRunResult = {
      state: undefined as unknown as MatchRunResult['state'],
      summary: {
        game: 'werewolf',
        artifactVersion: 1,
        rulesetVersion: 'werewolf-9p-v1',
        revealPolicy: 'none',
        matchId,
        seed: matchId,
        winner: 'village',
        startedAt: 1,
        completedAt: 2,
        roundCount: 1,
        agentIds: [],
        players: [],
      },
      replayEvents: [],
      decisionTraces: [],
      analysisSummary: {
        game: 'werewolf',
        artifactVersion: 1,
        rulesetVersion: 'werewolf-9p-v1',
        matchId,
        generatedAt: 3,
        winner: 'village',
        roundCount: 1,
        decisionCount: 0,
        speechCount: 0,
        voteCount: 0,
        accusationVoteAlignment: 0,
        nightActionEffectiveness: 0,
        survivalToSuspicionPressure: 0,
        timeoutCount: 0,
        invalidActionCount: 0,
        fallbackCount: 0,
        missingReasoningCount: 0,
      },
    }
    try {
      await expect(writeWerewolfArtifacts({
        outDir,
        run,
        clean: true,
      })).rejects.toThrow('Unsafe Werewolf matchId')
    } finally {
      await rm(outDir, { recursive: true, force: true })
    }
  })

  it('redacts reasoning summaries for private night decision traces', async () => {
    const outDir = await tempOutputDir('werewolf-private-traces')
    try {
      const result = await runWerewolfSimulation({
        seed: 'werewolf-demo-001',
        outDir,
        clean: true,
      })
      const traceBytes = await readFile(result.paths.decisionTrace, 'utf8')
      const traces = traceBytes.trim().split('\n').map(line => JSON.parse(line) as { phase: string; reasoningSummary: unknown })
      const privateTraces = traces.filter(trace => (
        trace.phase === 'night_wolves' ||
        trace.phase === 'night_seer' ||
        trace.phase === 'night_witch'
      ))

      expect(privateTraces.length).toBeGreaterThan(0)
      expect(privateTraces.every(trace => trace.reasoningSummary === null)).toBe(true)
    } finally {
      await rm(outDir, { recursive: true, force: true })
    }
  })

  it('prints actionable stable errors for expected CLI failures', () => {
    expect(getWerewolfHelpText()).toBe([
      'Usage: pnpm demo:werewolf -- [--seed <seed>] [--out <dir>] [--clean] [--help]',
      '',
      'Options:',
      '  --seed <seed>  Deterministic fixture seed.',
      '  --out <dir>    Output directory for public artifacts.',
      '  --clean        Remove the target match artifact directory before writing.',
      '  --help         Print this help text.',
    ].join('\n'))

    expect(formatCliError({
      problem: 'Invalid seed',
      cause: 'Seed must be a non-empty string.',
      path: '--seed',
      fix: 'Pass --seed werewolf-demo-001.',
      nextCommand: 'pnpm demo:werewolf -- --seed werewolf-demo-001',
    })).toEqual([
      'problem=Invalid seed',
      'cause=Seed must be a non-empty string.',
      'path=--seed',
      'fix=Pass --seed werewolf-demo-001.',
      'next command=pnpm demo:werewolf -- --seed werewolf-demo-001',
    ].join('\n'))
  })

  it('rejects invalid seeds and invalid output paths', async () => {
    const outDir = await tempOutputDir('werewolf-errors')
    const filePath = join(outDir, 'not-a-directory')
    try {
      await writeFile(filePath, 'not a directory')
      await expect(runWerewolfSimulation({
        seed: '',
        outDir,
        clean: true,
      })).rejects.toThrow('Seed must be a non-empty string.')

      await expect(runWerewolfSimulation({
        seed: 'werewolf-demo-001',
        outDir: filePath,
        clean: true,
      })).rejects.toThrow()
    } finally {
      await rm(outDir, { recursive: true, force: true })
    }
  })

  it('detects privacy scan failures and determinism mismatches', () => {
    expect(scanWerewolfArtifactPrivacy([
      '{"publicStateHash":"a"}',
      '{"privateStateHash":"b"}',
    ])).toBe(false)
    expect(compareArtifactBytes(['a', 'b'], ['a', 'c'])).toBe(false)
  })
})
