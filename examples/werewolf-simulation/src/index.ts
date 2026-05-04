import { dirname, resolve } from 'path'
import { fileURLToPath } from 'url'
import { runWerewolfSimulation } from './run-match.js'
import { verifyWerewolfArtifacts } from './verify-artifacts.js'
import type { CliErrorDetails } from './types.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DEFAULT_OUTPUT_DIR = resolve(__dirname, '..', 'output')
const DEFAULT_SEED = 'werewolf-demo-001'

export { runWerewolfMatch, runWerewolfSimulation } from './run-match.js'
export {
  compareArtifactBytes,
  scanWerewolfArtifactPrivacy,
  verifyWerewolfArtifacts,
} from './verify-artifacts.js'
export type * from './types.js'

export function formatCliError(details: CliErrorDetails): string {
  return [
    `problem=${details.problem}`,
    `cause=${details.cause}`,
    `path=${details.path}`,
    `fix=${details.fix}`,
    `next command=${details.nextCommand}`,
  ].join('\n')
}

export function getWerewolfHelpText(): string {
  return [
    'Usage: pnpm demo:werewolf -- [--seed <seed>] [--out <dir>] [--clean] [--help]',
    '',
    'Options:',
    '  --seed <seed>  Deterministic fixture seed.',
    '  --out <dir>    Output directory for public artifacts.',
    '  --clean        Remove the target match artifact directory before writing.',
    '  --help         Print this help text.',
  ].join('\n')
}

function readFlag(args: readonly string[], flag: string): string | undefined {
  const index = args.indexOf(flag)
  return index >= 0 ? args[index + 1] : undefined
}

async function main() {
  const rawArgs = process.argv.slice(2)
  const args = rawArgs[0] === '--' ? rawArgs.slice(1) : rawArgs
  if (args.includes('--help')) {
    process.stdout.write(`${getWerewolfHelpText()}\n`)
    return
  }

  const seed = readFlag(args, '--seed') ?? DEFAULT_SEED
  const outDir = readFlag(args, '--out') ?? DEFAULT_OUTPUT_DIR
  const clean = args.includes('--clean')

  if (!seed.trim()) {
    process.stderr.write(`${formatCliError({
      problem: 'Invalid seed',
      cause: 'Seed must be a non-empty string.',
      path: '--seed',
      fix: 'Pass --seed werewolf-demo-001.',
      nextCommand: 'pnpm demo:werewolf -- --seed werewolf-demo-001',
    })}\n`)
    process.exitCode = 1
    return
  }

  const result = await runWerewolfSimulation({ seed, outDir, clean })
  for (const line of result.transcriptLines) {
    process.stdout.write(`${line}\n`)
  }
}

if (process.argv[1]?.endsWith('index.ts')) {
  main().catch(error => {
    process.stderr.write(`${formatCliError({
      problem: 'Werewolf simulation failed',
      cause: error instanceof Error ? error.message : String(error),
      path: DEFAULT_OUTPUT_DIR,
      fix: 'Re-run with --clean and a non-empty --seed.',
      nextCommand: 'pnpm demo:werewolf -- --seed werewolf-demo-001 --clean',
    })}\n`)
    process.exitCode = 1
  })
}
