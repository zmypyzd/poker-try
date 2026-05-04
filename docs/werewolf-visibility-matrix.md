# Werewolf Visibility Matrix

## Purpose

This document is the Phase 1 visibility contract for the multi-agent Werewolf
proof inside the Agent Poker monorepo.

Phase 1 proves that the platform can run a second deterministic
hidden-information game and publish public-safe artifacts without leaking
private roles, night actions, private prompts, or raw chain-of-thought. It does
not add API routes, React screens, realtime subscriptions, SQLite schema
changes, invite flows, human controls, or external Werewolf agent adapters.

The public artifact posture is intentionally stricter than many Werewolf
products: `revealPolicy: "none"` means hidden roles remain hidden even after the
match is complete. A later reveal mode is a Phase 2 product decision.

## Fixed Phase 1 Ruleset

The Phase 1 ruleset is `rulesetVersion: "werewolf-9p-v1"`.

- Player count: 9.
- Role bag: 3 werewolves, 1 seer, 1 witch, 1 hunter, 3 villagers.
- Phase loop:
  `setup -> night_wolves -> night_seer -> night_witch -> day_announcement -> day_discussion -> day_voting -> hunter_shot? -> complete? -> night_wolves`.
- Maximum rounds: 10 day/night cycles. If no winner exists after round 10, the
  match completes as `draw_max_rounds`.
- Wolf kill aggregation: each alive wolf may vote for one alive non-wolf target.
  The plurality target is selected. Ties resolve to the lowest seat index among
  tied targets.
- Seer check: the seer may inspect one alive non-self player per night.
  Re-checking a prior target is legal and returns the same team result.
- Witch save: one save potion per match. The save can target only the current
  wolf kill target for that night.
- Witch poison: one poison potion per match. The poison can target one alive
  player who is not already dying from that night's wolf kill.
- Witch action limit: at most one potion can be used per night.
- Hunter shot: the hunter can shoot once when killed by wolf kill or day exile,
  but not when killed by witch poison. The shot resolves before the
  win-condition check.
- Dead-player permissions: dead players cannot speak, vote, or take night
  actions. The only exception is a live `hunter_shot` action during the hunter
  shot phase.
- Day voting: alive players may vote for one alive target or abstain. A unique
  plurality exiles the target. A tie exiles nobody.
- Reveal policy: public artifacts use `revealPolicy: "none"` and never reveal
  hidden roles after the match.

## Terms

- Public information: data visible to all players and safe for public artifacts.
- Private information: data shown only to the requesting player or their allowed
  team context.
- Werewolf team context: werewolves know their own role, living teammates, and
  wolf night coordination for the current match.
- Seer context: the seer knows their own role and their own check history.
- Witch context: the witch knows their own role, potion inventory, and the
  current night's save/poison choice context.
- Hunter context: the hunter knows their own role and any pending legal hunter
  shot opportunity.
- Public artifact: serialized `summary.json`, `replay.jsonl`,
  `decision-trace.jsonl`, `analysis-summary.json`, or `manifest.json` emitted by
  the offline runner.

## Visibility Matrix

| Information | Public During Match | Villager Request | Werewolf Request | Seer Request | Witch Request | Hunter Request | Public Artifact Before Final | Public Artifact After Final |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Player alive/dead status | yes | yes | yes | yes | yes | yes | yes | yes |
| Own role | no | yes | yes | yes | yes | yes | no | no |
| Other player role | no | no | teammates only | checked players only | no | no | no | no |
| Wolf night chat | no | no | yes | no | no | no | no | no |
| Wolf kill target before dawn | no | no | yes if wolf | no | witch context only | no | no | no |
| Seer check result | no | no | no | own checks only | no | no | no | no |
| Witch potion inventory | no | no | no | no | own inventory only | no | no | no |
| Witch save/poison target before resolution | no | no | no | no | current choice only | no | no | no |
| Hunter shot availability | no until phase | no | no | no | no | own pending shot only | public only once phase starts | public only once phase starts |
| Dead-player action eligibility | yes | yes | yes | yes | yes | yes | yes | yes |
| Day speech | yes | yes | yes | yes | yes | yes | yes | yes |
| Day vote | yes after vote event | yes | yes | yes | yes | yes | yes | yes |
| Final winning team | yes after complete | yes | yes | yes | yes | yes | yes | yes |
| Final hidden roles | no | own role only | teammates + own role | own role + own check history | own role only | own role only | no | no |
| Raw prompt/private memory | no | no | no | no | no | no | no | no |
| Raw chain-of-thought | no | no | no | no | no | no | no | no |
| Private state hash/commitment | no | no | no | no | no | no | no | no |
| Bounded reasoningSummary | no live public requirement | own trace if needed | own trace if needed | own trace if needed | own trace if needed | own trace if needed | yes, bounded | yes, bounded |

## Public Artifact Redaction Examples

Public artifacts may contain:

- match metadata: `game: "werewolf"`, `artifactVersion: 1`,
  `rulesetVersion: "werewolf-9p-v1"`, `matchId`, `seed`, public player IDs, and
  deterministic sequence numbers;
- public player status: alive, dead, death phase, exile phase, and public
  eligibility flags;
- day speeches after they become public;
- day vote events after they become public;
- dawn death announcements and exile announcements;
- public hunter shot phase start and resolved public shot target;
- final winning team or `draw_max_rounds`;
- bounded `reasoningSummary` fields in public decision traces.

Public artifacts must not contain:

- hidden roles, including after match completion;
- role-derived team labels for individual players before or after completion;
- wolf night chat;
- wolf kill targets before public death resolution;
- seer check targets or seer results;
- witch potion inventory;
- witch save targets or poison targets before public resolution;
- private prompts, private memories, private scratchpad text, or raw
  chain-of-thought;
- `privateStateHash`, private commitments, or equivalent low-entropy hashes of
  hidden roles or private state.

Acceptance examples:

- A `summary.json` player entry can say `status: "dead"` and
  `deathCause: "night"` after dawn, but cannot say `role: "seer"` or
  `team: "village"`.
- A `replay.jsonl` line can say that player `p4` died at dawn, but cannot say
  that wolves targeted `p4` unless that fact is already public under a future
  explicit reveal policy.
- A public `decision-trace.jsonl` line can store a bounded
  `reasoningSummary`, `publicStateHash`, legal action count, applied action, and
  fallback metadata, but cannot store `privateStateHash`, `thought`,
  `chainOfThought`, `rawChainOfThought`, `privatePrompt`, or private state.
- An `analysis-summary.json` can aggregate public counts such as total day
  votes, total speeches, winner, and round count, but cannot infer or reveal
  hidden roles.

## Decision Trace Boundary

Werewolf public decision traces are public artifacts. They store only:

- deterministic IDs and sequence numbers;
- player ID and public phase;
- `publicStateHash`;
- legal public action descriptions or legal action count;
- applied action after redaction;
- bounded timing/fallback metadata from the deterministic runner;
- bounded `reasoningSummary`.

They never store `privateStateHash`. Werewolf private states are low-entropy
enough that a public private-state commitment could help brute-force hidden
roles or night actions. If a future internal debug commitment is needed, it must
use an unpublished per-match salt/key and remain outside public artifacts.

## Deterministic Serialization Policy

The engine and runner must make byte-stable artifacts for the same seed and
scripted agents.

- No serialized artifact field may come from `Date.now()`, wall-clock timers,
  `Math.random()`, `crypto.randomUUID()`, or process-dependent iteration order.
- Role assignment and deterministic fallback choices use an injected seeded RNG.
- Serialized timestamps and `latencyMs` use an injected logical clock or
  monotonic fixture counter.
- Event IDs are derived from stable inputs such as
  `{matchId, sequence, eventKind}`.
- Replay and trace ordering is sequence-based, not timestamp-based.
- Artifact JSON uses canonical key ordering before hashing and byte comparison.
- Manifest hashes and byte counts are computed over the exact canonical bytes
  written to disk.
- The verifier must run the same seed twice and byte-compare `summary.json`,
  `replay.jsonl`, `decision-trace.jsonl`, `analysis-summary.json`, and
  `manifest.json`.

## Versioning Policy

Werewolf artifacts include:

- `game: "werewolf"`;
- `artifactVersion: 1`;
- `rulesetVersion: "werewolf-9p-v1"`;
- `revealPolicy: "none"`.

Change `rulesetVersion` when any rule semantics change, including:

- player count or role bag;
- phase order;
- max-round behavior;
- wolf kill aggregation or tie policy;
- seer target/repeat policy;
- witch potion constraints;
- hunter trigger or shot timing;
- dead-player permissions;
- day voting or tie policy;
- win conditions;
- reveal policy or public/private visibility semantics.

Change `artifactVersion` when the public artifact shape changes in a breaking
way, even if the game rules do not.

## Reference-Code Provenance

Phase 1 uses both reference projects as behavior references only. No code,
prompts, strings, UI assets, or generated artifacts are copied.

### `参考代码/WolfMind-main`

- Role in this project: primary behavior reference for phase taxonomy,
  structured agent decisions, wolf collaboration, live-feed categories, and
  richer agent behavior ideas.
- Fit: useful product reference, but not a direct technical base for this
  monorepo because Phase 1 needs strict TypeScript, pure engine boundaries,
  deterministic replay, and public/private artifact redaction.
- Risks: reference implementation does not enforce this repo's private-state
  artifact boundary or deterministic engine discipline by default.
- License status: unresolved conflict observed during planning:
  `package.json` declares AGPL-3.0 while `LICENSE` appears to be MIT. Do not
  copy from this project until the conflict is resolved and copied material is
  explicitly approved.

### `参考代码/werewolfGameAi`

- Role in this project: secondary small-rule reference for simple phase order,
  role list, and minimal game-loop ideas.
- Fit: easier to read as a rules sketch, but not a direct base because it is a
  Python/LangChain/LangGraph CLI-style implementation rather than this repo's
  TypeScript monorepo architecture.
- Risks: no evidence during planning that it provides the required public-safe
  artifact discipline, deterministic byte-stable replay, or TypeScript protocol
  boundary.
- License status: not approved for code copying in Phase 1. Treat as reference
  material only unless license/provenance is explicitly cleared.

## Task 0 Checkpoint

This matrix does not expose an unresolved Phase 1 product decision. The
conservative decisions are fixed here:

- use exactly the 9-player ruleset above;
- default to `revealPolicy: "none"`;
- omit `privateStateHash` and private commitments from public artifacts;
- use both reference projects only as behavior references.

Task 1 may proceed unless the product direction changes one of these decisions.
