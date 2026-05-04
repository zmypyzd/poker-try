import {
  WEREWOLF_REVEAL_POLICY,
  WEREWOLF_ROLE_BAG,
  WEREWOLF_RULESET_VERSION,
  type CreateInitialWerewolfStateInput,
  type WerewolfGameState,
  type WerewolfRole,
  type WerewolfTeam,
} from './types.js'

function mulberry32(seed: number): () => number {
  let s = seed
  return function rng() {
    let t = (s += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function djb2Hash(value: string): number {
  let hash = 5381
  for (let index = 0; index < value.length; index++) {
    hash = ((hash << 5) + hash) ^ (value.charCodeAt(index) | 0)
    hash >>>= 0
  }
  return hash
}

export function createSeededRng(seed: string): () => number {
  return mulberry32(djb2Hash(seed))
}

export function teamForRole(role: WerewolfRole): WerewolfTeam {
  return role === 'werewolf' ? 'werewolves' : 'village'
}

function defaultPlayerIds(): string[] {
  return Array.from({ length: 9 }, (_, index) => `p${index + 1}`)
}

function shuffleRoles(seed: string): WerewolfRole[] {
  const roles = [...WEREWOLF_ROLE_BAG] as WerewolfRole[]
  const rng = createSeededRng(seed)
  for (let index = roles.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(rng() * (index + 1))
    const current = roles[index]!
    roles[index] = roles[swapIndex]!
    roles[swapIndex] = current
  }
  return roles
}

export function createInitialWerewolfState(input: CreateInitialWerewolfStateInput): WerewolfGameState {
  const playerIds = input.playerIds ?? defaultPlayerIds()
  if (playerIds.length !== 9) {
    throw new Error('Werewolf Phase 1 requires exactly 9 players')
  }

  if (new Set(playerIds).size !== playerIds.length) {
    throw new Error('Werewolf playerIds must be unique')
  }

  const roles = shuffleRoles(input.seed)
  return {
    game: 'werewolf',
    matchId: input.matchId,
    seed: input.seed,
    rulesetVersion: WEREWOLF_RULESET_VERSION,
    revealPolicy: WEREWOLF_REVEAL_POLICY,
    phase: 'setup',
    round: 0,
    players: playerIds.map((playerId, seatIndex) => {
      const role = roles[seatIndex]!
      return {
        playerId,
        seatIndex,
        role,
        team: teamForRole(role),
        status: 'alive',
        deathCause: null,
        deathPhase: null,
        hunterShotUsed: false,
      }
    }),
    currentActorId: null,
    pendingWolfVotes: [],
    pendingWolfKillTargetId: null,
    seerChecks: [],
    witchSaveAvailable: true,
    witchPoisonAvailable: true,
    witchUsedPotionThisNight: false,
    dayVotes: [],
    speeches: [],
    pendingHunterShotPlayerId: null,
    winner: null,
    publicEventCount: 0,
  }
}
