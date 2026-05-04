import type {
  WerewolfDecisionTraceFallbackReasonZod,
  WerewolfReasoningSummaryZod,
} from '@agent-poker/agent-protocol'
import type {
  WerewolfAction,
  WerewolfGameState,
  WerewolfLegalAction,
  WerewolfPhase,
  WerewolfWinner,
} from '@agent-poker/werewolf-engine'

export const WEREWOLF_ARTIFACT_VERSION = 1
export type WerewolfDecisionTraceFallbackReason = WerewolfDecisionTraceFallbackReasonZod
export type WerewolfReasoningSummary = WerewolfReasoningSummaryZod

export interface RunWerewolfSimulationOptions {
  seed: string
  outDir: string
  clean?: boolean
  timeoutMs?: number
  timeoutPlayerIds?: string[]
  invalidActionPlayerIds?: string[]
}

export interface WerewolfDecisionResponse {
  action: WerewolfAction
  reasoningSummary: WerewolfReasoningSummary | null
}

export interface WerewolfDecisionRecord {
  traceId: string
  matchId: string
  requestId: string
  agentId: string
  playerId: string
  phase: WerewolfPhase
  round: number
  publicStateHash: string
  legalActions: WerewolfLegalAction[]
  responseAction: WerewolfAction | null
  appliedAction: WerewolfAction
  fallbackReason?: WerewolfDecisionTraceFallbackReason
  latencyMs: number
  timedOut: boolean
  invalidReason: string | null
  reasoningSummary: WerewolfReasoningSummary | null
  createdAt: number
}

export interface WerewolfReplayEvent {
  eventId: string
  matchId: string
  sequence: number
  phase: WerewolfPhase
  round: number
  eventType:
    | 'match_started'
    | 'phase_started'
    | 'day_speech'
    | 'day_vote'
    | 'dawn_death'
    | 'day_exile'
    | 'hunter_shot'
    | 'no_exile'
    | 'match_completed'
  timestamp: number
  data: Record<string, unknown>
}

export interface WerewolfSummaryPlayer {
  playerId: string
  seatIndex: number
  status: 'alive' | 'dead'
  deathCause: string | null
  deathPhase: WerewolfPhase | null
}

export interface WerewolfSummary {
  game: 'werewolf'
  artifactVersion: 1
  rulesetVersion: 'werewolf-9p-v1'
  revealPolicy: 'none'
  matchId: string
  seed: string
  winner: WerewolfWinner
  startedAt: number
  completedAt: number
  roundCount: number
  agentIds: string[]
  players: WerewolfSummaryPlayer[]
}

export interface WerewolfAnalysisSummary {
  game: 'werewolf'
  artifactVersion: 1
  rulesetVersion: 'werewolf-9p-v1'
  matchId: string
  generatedAt: number
  winner: WerewolfWinner
  roundCount: number
  decisionCount: number
  speechCount: number
  voteCount: number
  accusationVoteAlignment: number
  nightActionEffectiveness: number
  survivalToSuspicionPressure: number
  timeoutCount: number
  invalidActionCount: number
  fallbackCount: number
  missingReasoningCount: number
}

export interface MatchRunResult {
  state: WerewolfGameState
  summary: WerewolfSummary
  replayEvents: WerewolfReplayEvent[]
  decisionTraces: WerewolfDecisionRecord[]
  analysisSummary: WerewolfAnalysisSummary
}

export interface ArtifactFileRef {
  path: string
  relativePath: string
  sha256: string
  bytes: number
  contentType: string
}

export interface ArtifactPaths {
  manifest: string
  summary: string
  replay: string
  decisionTrace: string
  analysisSummary: string
}

export interface WerewolfSimulationResult extends MatchRunResult {
  matchId: string
  seed: string
  revealPolicy: 'none'
  winner: WerewolfWinner
  files: ArtifactFileRef[]
  paths: ArtifactPaths
  transcriptLines: string[]
}

export interface VerifyWerewolfArtifactsOptions {
  seed: string
  outDir: string
  clean?: boolean
}

export interface VerifyWerewolfArtifactsResult {
  deterministic: boolean
  privateSafe: boolean
  lines: string[]
}

export interface CliErrorDetails {
  problem: string
  cause: string
  path: string
  fix: string
  nextCommand: string
}
