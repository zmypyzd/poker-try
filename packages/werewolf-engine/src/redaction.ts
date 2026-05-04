const FORBIDDEN_PUBLIC_ARTIFACT_KEYS = new Set([
  'role',
  'roles',
  'team',
  'wolfNightChat',
  'wolfKillTargetPlayerId',
  'pendingWolfVotes',
  'pendingWolfKillTargetId',
  'seerChecks',
  'seerResult',
  'witchInventory',
  'witchSaveTargetPlayerId',
  'witchPoisonTargetPlayerId',
  'privatePrompt',
  'privateMemory',
  'privateState',
  'privateStateHash',
  'thought',
  'chainOfThought',
  'rawChainOfThought',
])

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function redactPublicArtifactValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(item => redactPublicArtifactValue(item))
  }

  if (!isObject(value)) {
    return value
  }

  const redacted: Record<string, unknown> = {}
  for (const [key, child] of Object.entries(value)) {
    if (!FORBIDDEN_PUBLIC_ARTIFACT_KEYS.has(key)) {
      redacted[key] = redactPublicArtifactValue(child)
    }
  }
  return redacted
}

export function assertPublicArtifactSafe(value: unknown): void {
  if (Array.isArray(value)) {
    value.forEach(item => assertPublicArtifactSafe(item))
    return
  }

  if (!isObject(value)) {
    return
  }

  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_PUBLIC_ARTIFACT_KEYS.has(key)) {
      throw new Error(`Public artifact contains forbidden key: ${key}`)
    }
    assertPublicArtifactSafe(child)
  }
}
