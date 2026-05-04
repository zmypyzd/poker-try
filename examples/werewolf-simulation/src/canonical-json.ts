function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(item => canonicalize(item))
  }

  if (!isPlainObject(value)) {
    return value
  }

  const result: Record<string, unknown> = {}
  for (const key of Object.keys(value).sort()) {
    const child = value[key]
    if (child !== undefined) {
      result[key] = canonicalize(child)
    }
  }
  return result
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalize(value))
}

export function canonicalJsonFile(value: unknown): string {
  return `${canonicalJson(value)}\n`
}

export function canonicalJsonLines(values: readonly unknown[]): string {
  return values.map(value => canonicalJson(value)).join('\n') + (values.length > 0 ? '\n' : '')
}
