import { redactPublicArtifactValue } from './redaction.js'

export function toPublicReplayValue(value: unknown): unknown {
  return redactPublicArtifactValue(value)
}
