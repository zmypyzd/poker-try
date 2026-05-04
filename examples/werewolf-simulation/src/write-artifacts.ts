import { createHash } from 'crypto'
import { mkdir, rm, writeFile } from 'fs/promises'
import { join } from 'path'
import { canonicalJsonFile, canonicalJsonLines } from './canonical-json.js'
import type {
  ArtifactFileRef,
  ArtifactPaths,
  MatchRunResult,
  WerewolfSimulationResult,
} from './types.js'

const ARTIFACT_LIMITS = {
  summary: 256 * 1024,
  replay: 1024 * 1024,
  decisionTrace: 512 * 1024,
  analysisSummary: 128 * 1024,
}
const SAFE_MATCH_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/

function sha256(bytes: string): string {
  return createHash('sha256').update(bytes).digest('hex')
}

function fileRef(baseDir: string, relativePath: string, bytes: string, contentType: string): ArtifactFileRef {
  return {
    path: join(baseDir, relativePath),
    relativePath,
    sha256: sha256(bytes),
    bytes: Buffer.byteLength(bytes, 'utf8'),
    contentType,
  }
}

function enforceLimit(name: keyof typeof ARTIFACT_LIMITS, bytes: string): void {
  const byteLength = Buffer.byteLength(bytes, 'utf8')
  if (byteLength > ARTIFACT_LIMITS[name]) {
    throw new Error(`${name} artifact exceeds ${ARTIFACT_LIMITS[name]} bytes`)
  }
}

function publicFileRef(ref: ArtifactFileRef): Omit<ArtifactFileRef, 'path'> & { path: string } {
  return {
    path: ref.relativePath,
    relativePath: ref.relativePath,
    sha256: ref.sha256,
    bytes: ref.bytes,
    contentType: ref.contentType,
  }
}

function assertSafeMatchId(matchId: string): void {
  if (!SAFE_MATCH_ID_PATTERN.test(matchId)) {
    throw new Error('Unsafe Werewolf matchId: expected a single slug path segment')
  }
}

export async function writeWerewolfArtifacts(input: {
  outDir: string
  clean?: boolean
  run: MatchRunResult
}): Promise<Pick<WerewolfSimulationResult, 'files' | 'paths'>> {
  const matchId = input.run.summary.matchId
  assertSafeMatchId(matchId)
  const matchDir = join(input.outDir, 'matches', matchId)
  if (input.clean) {
    await rm(matchDir, { recursive: true, force: true })
  }
  await mkdir(matchDir, { recursive: true })

  const summaryBytes = canonicalJsonFile(input.run.summary)
  const replayBytes = canonicalJsonLines(input.run.replayEvents)
  const decisionTraceBytes = canonicalJsonLines(input.run.decisionTraces)
  const analysisSummaryBytes = canonicalJsonFile(input.run.analysisSummary)

  enforceLimit('summary', summaryBytes)
  enforceLimit('replay', replayBytes)
  enforceLimit('decisionTrace', decisionTraceBytes)
  enforceLimit('analysisSummary', analysisSummaryBytes)

  const refs = {
    summary: fileRef(input.outDir, `matches/${matchId}/summary.json`, summaryBytes, 'application/json'),
    replay: fileRef(input.outDir, `matches/${matchId}/replay.jsonl`, replayBytes, 'application/x-ndjson'),
    decisionTrace: fileRef(input.outDir, `matches/${matchId}/decision-trace.jsonl`, decisionTraceBytes, 'application/x-ndjson'),
    analysisSummary: fileRef(input.outDir, `matches/${matchId}/analysis-summary.json`, analysisSummaryBytes, 'application/json'),
  }

  const manifest = {
    game: 'werewolf',
    artifactVersion: 1,
    rulesetVersion: input.run.summary.rulesetVersion,
    matchId,
    createdAt: input.run.analysisSummary.generatedAt,
    files: {
      summary: publicFileRef(refs.summary),
      replay: publicFileRef(refs.replay),
      decisionTrace: publicFileRef(refs.decisionTrace),
      analysisSummary: publicFileRef(refs.analysisSummary),
    },
  }
  const manifestBytes = canonicalJsonFile(manifest)
  const manifestRef = fileRef(input.outDir, `matches/${matchId}/manifest.json`, manifestBytes, 'application/json')

  await writeFile(manifestRef.path, manifestBytes)
  await writeFile(refs.summary.path, summaryBytes)
  await writeFile(refs.replay.path, replayBytes)
  await writeFile(refs.decisionTrace.path, decisionTraceBytes)
  await writeFile(refs.analysisSummary.path, analysisSummaryBytes)

  const paths: ArtifactPaths = {
    manifest: manifestRef.path,
    summary: refs.summary.path,
    replay: refs.replay.path,
    decisionTrace: refs.decisionTrace.path,
    analysisSummary: refs.analysisSummary.path,
  }

  return {
    files: [manifestRef, refs.summary, refs.replay, refs.decisionTrace, refs.analysisSummary],
    paths,
  }
}

export function hashPublicState(bytes: string): string {
  return sha256(bytes)
}
