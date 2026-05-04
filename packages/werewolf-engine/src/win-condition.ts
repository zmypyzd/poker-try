import { WEREWOLF_MAX_ROUNDS, type WerewolfGameState, type WerewolfWinner } from './types.js'

export function evaluateWinCondition(state: WerewolfGameState): WerewolfWinner | null {
  const alive = state.players.filter(player => player.status === 'alive')
  const aliveWolves = alive.filter(player => player.role === 'werewolf').length
  const aliveVillage = alive.length - aliveWolves

  if (aliveWolves === 0) return 'village'
  if (aliveWolves >= aliveVillage) return 'werewolves'
  if (state.round >= WEREWOLF_MAX_ROUNDS) return 'draw_max_rounds'
  return null
}
