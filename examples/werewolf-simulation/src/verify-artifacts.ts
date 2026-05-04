import { readFile } from 'fs/promises'
import { dirname, join, resolve } from 'path'
import { fileURLToPath } from 'url'
import { runWerewolfSimulation } from './run-match.js'
import type {
  VerifyWerewolfArtifactsOptions,
  VerifyWerewolfArtifactsResult,
} from './types.js'

const FORBIDDEN_PUBLIC_BYTES = [
  '"role"',
  '"roles"',
  'privateStateHash',
  'privatePrompt',
  'privateMemory',
  'chainOfThought',
  'rawChainOfThought',
  'seerResult',
  'wolfKillTargetPlayerId',
  'witchInventory',
]
const __dirname = dirname(fileURLToPath(import.meta.url))
const DEFAULT_OUTPUT_DIR = resolve(__dirname, '..', 'output')

async function readAll(paths: string[]): Promise<string[]> {
  return Promise.all(paths.map(path => readFile(path, 'utf8')))
}

export function scanWerewolfArtifactPrivacy(bytes: readonly string[]): boolean {
  return bytes.every(fileBytes => FORBIDDEN_PUBLIC_BYTES.every(term => !fileBytes.includes(term)))
}

export function compareArtifactBytes(firstBytes: readonly string[], secondBytes: readonly string[]): boolean {
  return firstBytes.length === secondBytes.length &&
    firstBytes.every((bytes, index) => bytes === secondBytes[index])
}

export async function verifyWerewolfArtifacts(
  options: VerifyWerewolfArtifactsOptions,
): Promise<VerifyWerewolfArtifactsResult> {
  const first = await runWerewolfSimulation({
    seed: options.seed,
    outDir: join(options.outDir, 'verify-a'),
    ...(options.clean === undefined ? {} : { clean: options.clean }),
  })
  const second = await runWerewolfSimulation({
    seed: options.seed,
    outDir: join(options.outDir, 'verify-b'),
    ...(options.clean === undefined ? {} : { clean: options.clean }),
  })
  const firstBytes = await readAll(first.files.map(file => file.path))
  const secondBytes = await readAll(second.files.map(file => file.path))
  const deterministic = first.files.map(file => file.relativePath).join('\n') === second.files.map(file => file.relativePath).join('\n') &&
    compareArtifactBytes(firstBytes, secondBytes)
  const privateSafe = scanWerewolfArtifactPrivacy(firstBytes) && scanWerewolfArtifactPrivacy(secondBytes)
  const lines = [
    deterministic ? 'DETERMINISM PASS' : 'DETERMINISM FAIL',
    privateSafe ? 'PRIVACY PASS' : 'PRIVACY FAIL',
  ]

  return { deterministic, privateSafe, lines }
}

async function main() {
  const args = process.argv.slice(2)
  const normalized = args[0] === '--' ? args.slice(1) : args
  const seedIndex = normalized.indexOf('--seed')
  const outIndex = normalized.indexOf('--out')
  const seed = seedIndex >= 0 ? normalized[seedIndex + 1] : 'werewolf-demo-001'
  const outDir = outIndex >= 0 ? normalized[outIndex + 1] : DEFAULT_OUTPUT_DIR
  const clean = normalized.includes('--clean')

  const result = await verifyWerewolfArtifacts({ seed: seed ?? '', outDir: outDir ?? '', clean })
  for (const line of result.lines) {
    process.stdout.write(`${line}\n`)
  }
  if (!result.deterministic || !result.privateSafe) {
    process.exitCode = 1
  }
}

if (process.argv[1]?.endsWith('verify-artifacts.ts')) {
  main().catch(error => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 1
  })
}
