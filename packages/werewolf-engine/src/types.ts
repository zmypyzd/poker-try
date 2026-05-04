export const WEREWOLF_RULESET_VERSION = 'werewolf-9p-v1'
export const WEREWOLF_REVEAL_POLICY = 'none'
export const WEREWOLF_MAX_ROUNDS = 10
export const WEREWOLF_MAX_SPEECH_LENGTH = 500

export const WEREWOLF_ROLE_BAG = [
  'werewolf',
  'werewolf',
  'werewolf',
  'seer',
  'witch',
  'hunter',
  'villager',
  'villager',
  'villager',
] as const

export type WerewolfRole = 'werewolf' | 'seer' | 'witch' | 'hunter' | 'villager'
export type WerewolfTeam = 'village' | 'werewolves'
export type WerewolfRevealPolicy = typeof WEREWOLF_REVEAL_POLICY
export type WerewolfRulesetVersion = typeof WEREWOLF_RULESET_VERSION
export type WerewolfPlayerStatus = 'alive' | 'dead'
export type WerewolfWinner = 'village' | 'werewolves' | 'draw_max_rounds'
export type WerewolfDeathCause = 'night' | 'witch_poison' | 'exile' | 'hunter_shot'
export type WerewolfPhase =
  | 'setup'
  | 'night_wolves'
  | 'night_seer'
  | 'night_witch'
  | 'day_announcement'
  | 'day_discussion'
  | 'day_voting'
  | 'hunter_shot'
  | 'complete'

export type WerewolfActionType =
  | 'wolf_kill_vote'
  | 'seer_check'
  | 'witch_save'
  | 'witch_poison'
  | 'witch_pass'
  | 'day_speech'
  | 'day_vote'
  | 'abstain'
  | 'hunter_shot'
  | 'skip'

export interface WerewolfPlayer {
  playerId: string
  seatIndex: number
  role: WerewolfRole
  team: WerewolfTeam
  status: WerewolfPlayerStatus
  deathCause: WerewolfDeathCause | null
  deathPhase: WerewolfPhase | null
  hunterShotUsed: boolean
}

export interface WerewolfNightVote {
  playerId: string
  targetPlayerId: string
}

export interface WerewolfSeerCheck {
  seerPlayerId: string
  targetPlayerId: string
  team: WerewolfTeam
  round: number
}

export type WerewolfPrivateSeerCheck = Omit<WerewolfSeerCheck, 'seerPlayerId'>

export interface WerewolfDayVote {
  playerId: string
  targetPlayerId: string | null
  round: number
}

export interface WerewolfSpeech {
  playerId: string
  text: string
  round: number
}

export interface WerewolfGameState {
  game: 'werewolf'
  matchId: string
  seed: string
  rulesetVersion: WerewolfRulesetVersion
  revealPolicy: WerewolfRevealPolicy
  phase: WerewolfPhase
  round: number
  players: WerewolfPlayer[]
  currentActorId: string | null
  pendingWolfVotes: WerewolfNightVote[]
  pendingWolfKillTargetId: string | null
  seerChecks: WerewolfSeerCheck[]
  witchSaveAvailable: boolean
  witchPoisonAvailable: boolean
  witchUsedPotionThisNight: boolean
  dayVotes: WerewolfDayVote[]
  speeches: WerewolfSpeech[]
  pendingHunterShotPlayerId: string | null
  winner: WerewolfWinner | null
  publicEventCount: number
}

export interface CreateInitialWerewolfStateInput {
  matchId: string
  seed: string
  playerIds?: string[]
}

export interface WerewolfPublicPlayer {
  playerId: string
  seatIndex: number
  status: WerewolfPlayerStatus
  canAct: boolean
  deathPhase: WerewolfPhase | null
}

export interface WerewolfPublicState {
  game: 'werewolf'
  matchId: string
  rulesetVersion: WerewolfRulesetVersion
  revealPolicy: WerewolfRevealPolicy
  phase: WerewolfPhase
  round: number
  currentActorId: string | null
  players: WerewolfPublicPlayer[]
  publicEventCount: number
}

export interface WerewolfPrivateState {
  playerId: string
  role: WerewolfRole
  team: WerewolfTeam
  werewolf?: {
    teammatePlayerIds: string[]
    currentNightVotes: WerewolfNightVote[]
  }
  seer?: {
    checks: WerewolfPrivateSeerCheck[]
  }
  witch?: {
    saveAvailable: boolean
    poisonAvailable: boolean
    currentWolfKillTargetPlayerId: string | null
    poisonTargetPlayerIds: string[]
  }
  hunter?: {
    shotAvailable: boolean
  }
}

export interface WerewolfLegalAction {
  actionType: WerewolfActionType
  targetPlayerIds?: string[]
  maxLength?: number
}

export type WerewolfAction =
  | { type: 'wolf_kill_vote'; targetPlayerId: string }
  | { type: 'seer_check'; targetPlayerId: string }
  | { type: 'witch_save'; targetPlayerId: string }
  | { type: 'witch_poison'; targetPlayerId: string }
  | { type: 'day_vote'; targetPlayerId: string }
  | { type: 'hunter_shot'; targetPlayerId: string }
  | { type: 'witch_pass' }
  | { type: 'abstain' }
  | { type: 'skip' }
  | { type: 'day_speech'; text: string }

export interface ApplyWerewolfActionInput {
  state: WerewolfGameState
  playerId: string
  action: WerewolfAction
}
