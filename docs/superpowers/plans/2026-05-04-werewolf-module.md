<!-- /autoplan restore point: /Users/zmy/.gstack/projects/cd-werewolf/cd-werewolf-autoplan-restore-20260504-213659.md -->

# Multi-Agent Werewolf Proof-First Plan

> **Status:** revised after gstack autoplan CEO premise gate.
> **User decision:** C - keep the Werewolf work inside the monorepo, but make the
> first phase a hidden-information game proof instead of a full API/Web vertical.

> **For agentic workers:** REQUIRED SUB-SKILL before implementation:
> use `superpowers:subagent-driven-development` or
> `superpowers:executing-plans`. This document is still under autoplan review;
> do not implement until the final approval gate is complete.

## Goal

Prove that the current Agent Poker monorepo can host a second deterministic,
hidden-information, multi-agent game while preserving the same public/private
artifact discipline that already protects poker hole cards and decision traces.

The first deliverable is **not** a complete user-facing Werewolf product. It is
a reproducible offline Werewolf match fixture with:

- pure TypeScript game rules;
- seeded setup and deterministic fallbacks;
- public/private projections for every decision;
- public-safe replay and summary artifacts;
- bounded decision traces that store `reasoningSummary` only;
- no raw chain-of-thought, private role leakage, night-action leakage, or
  reference-project stack adoption.

## Decision Summary

Recommendation already accepted: **integrate into the current monorepo, but
ship Phase 1 as a proof-first slice.**

Do not create a standalone Python/FastAPI/Vue project. Do not copy either
reference project directly. Use them only as product and behavior references.

Reference-code stance:

- `参考代码/WolfMind-main`: primary behavior reference for phase taxonomy,
  structured agent decisions, wolf collaboration, live-feed categories, and
  richer agent behavior concepts.
- `参考代码/werewolfGameAi`: secondary small-rule reference for simple phase
  order, role list, and minimal game loop.
- Both references require a license/provenance checkpoint before any code,
  strings, prompts, or assets are copied. Phase 1 should reimplement behavior
  in this repo's TypeScript style instead of porting code.

## Scope Decision

Phase 1 stays inside the monorepo and validates the risky invariants first:

- create a pure `@agent-poker/werewolf-engine` package;
- add minimal Werewolf schemas at the agent/artifact boundary;
- add a small generic timeout helper only if needed for non-poker agent calls;
- add an offline `examples/werewolf-simulation` runner using scripted/mock
  agents;
- generate public-safe Werewolf summary, replay JSONL, decision-trace JSONL,
  and analysis-summary artifacts in the same conceptual shape as poker.

Phase 1 explicitly does **not** add:

- Fastify routes;
- React pages;
- realtime subscriptions;
- SQLite schema changes;
- invite flows;
- human-in-the-loop controls;
- live observer UX;
- HTTP/WS Werewolf agent adapters;
- broad genericization of all poker artifact types.

Those become Phase 2 only after the proof artifact passes privacy, determinism,
and developer-experience review.

## Product Framing

The product claim is not "Agent Poker now has a random extra game." The claim is:

> This platform can evaluate multi-agent behavior in hidden-information games and
> publish replayable public artifacts without leaking private state.

Werewolf is the first non-poker proof of that platform capability.

Use product language such as "hidden-information agent match" and "public-safe
replay" in docs. Avoid expanding user-facing branding until a second-game
surface is actually approved.

## Phase 1 Fixed Ruleset

Task 0 must lock this exact ruleset before engine work starts. Changes to these
rules are Phase 1 scope changes.

- Player count: 9.
- Role bag: 3 werewolves, 1 seer, 1 witch, 1 hunter, 3 villagers.
- Phase loop:
  `setup -> night_wolves -> night_seer -> night_witch -> day_announcement -> day_discussion -> day_voting -> hunter_shot? -> complete? -> night_wolves`.
- Maximum rounds: 10 day/night cycles. If no winner exists after round 10,
  complete the match as `draw_max_rounds`.
- Wolf kill aggregation: each alive wolf may vote one alive non-wolf target;
  plurality target is selected. Ties resolve to the lowest seat index among tied
  targets to keep replay deterministic.
- Seer check: the seer may inspect one alive non-self player per night.
  Re-checking a prior target is legal and returns the same team result.
- Witch save: one save potion per match. The save can target only the current
  wolf kill target for that night.
- Witch poison: one poison potion per match. The poison can target one alive
  player who is not already dying from the same night's wolf kill.
- Witch action limit: at most one potion can be used per night.
- Hunter shot: hunter can shoot once when killed by wolf kill or day exile, but
  not when killed by witch poison. The shot resolves before win-condition check.
- Dead-player permissions: dead players cannot speak, vote, or take night
  actions. The only exception is a live `hunter_shot` action during the hunter
  shot phase.
- Day voting: alive players may vote for one alive target or abstain. A unique
  plurality exiles the target. A tie exiles nobody.
- Reveal policy: Phase 1 public artifacts use `revealPolicy: "none"` by
  default. They reveal winning team and public chronology, but never reveal
  hidden roles after the match. Any later role-reveal mode must be an explicit
  Phase 2 product decision with new redaction tests.

## Non-Negotiable Invariants

- No real-money gambling, deposits, withdrawals, betting odds, payments, or
  financial transaction features.
- `packages/werewolf-engine` is pure: no I/O, no network, no filesystem, no
  `Date.now()`, no `Math.random()`, and no logging.
- Random role assignment and deterministic fallback choices use an injected
  seeded RNG.
- Public state never includes hidden roles, wolf night chat, seer results, witch
  potion inventory, protected targets, poison targets before public resolution,
  private memories, private prompts, or raw thought.
- Private state includes only what the requesting agent is allowed to know.
- Public artifacts redact private roles and night actions unless an explicit
  post-game reveal policy says they are safe to reveal.
- Even after match completion, raw chain-of-thought is never stored or
  broadcast.
- Public decision traces store `publicStateHash`, legal actions, applied
  actions, timing, fallback metadata, and bounded `reasoningSummary` only.
- Public artifacts must not include `privateStateHash`. Werewolf private states
  are low-entropy enough to brute-force. If an internal debug commitment is ever
  needed, it must use an unpublished per-match salt/key and remain outside
  public artifacts.
- Every non-scripted agent call goes through timeout handling and deterministic
  fallback.
- Zod remains the boundary validation source of truth for external or serialized
  shapes.
- TypeScript remains strict NodeNext ESM; relative imports include `.js`.

## Determinism Policy

Byte-stable artifacts require more than a seeded role shuffle.

- All IDs in Phase 1 artifacts are deterministic, derived from
  `{matchId, sequence, eventKind}` or fixed fixture IDs. Do not use
  `crypto.randomUUID()`.
- All serialized timestamps and durations come from an injected logical clock or
  monotonic fixture counter. Do not use `Date.now()` for serialized fields.
- `latencyMs` in deterministic tests is produced by the fixture clock, not wall
  time.
- Artifact JSON uses canonical key ordering before hashing and byte comparison.
- Replay and trace ordering is sequence-based, not timestamp-based.
- Manifest hashes and byte counts are computed over the exact canonical bytes
  written to disk.
- Tests compare all five generated files byte-for-byte for the same seed:
  `summary.json`, `replay.jsonl`, `decision-trace.jsonl`,
  `analysis-summary.json`, and `manifest.json`.

## Bounds Policy

Phase 1 must include hard limits so bad agent output or rule bugs cannot create
runaway artifacts:

- max rounds: 10;
- max total decisions: 300;
- max public speech length: 500 characters;
- max reasoning observation length: 160 characters;
- max reasoning observations: 5;
- max considered actions: 6;
- max replay events: 1,000;
- max decision traces: 300;
- max replay bytes: 1 MiB;
- max summary bytes: 256 KiB;
- max decision trace bytes: 512 KiB;
- max analysis summary bytes: 128 KiB.

## Developer Experience Contract

The target developer is a maintainer of this monorepo implementing or reviewing
the proof-first Werewolf slice. After dependencies are installed, the target
Time to Hello World is 2-5 minutes from checkout to first deterministic Werewolf
artifact.

Phase 1 must provide these commands:

```bash
pnpm demo:werewolf
pnpm test:werewolf
pnpm --filter werewolf-simulation run verify
```

Root script definitions:

```json
{
  "demo:werewolf": "pnpm --filter werewolf-simulation start",
  "test:werewolf": "pnpm --filter @agent-poker/agent-protocol exec vitest run src/__tests__/werewolf-schema.test.ts && pnpm --filter @agent-poker/werewolf-engine run test && pnpm --filter werewolf-simulation run test"
}
```

Command expectations:

- `pnpm demo:werewolf` runs one deterministic fixture with the default seed and
  prints the manifest path plus the five artifact file paths. It must work
  after `pnpm install` and must not require a prior `pnpm build`.
- `pnpm test:werewolf` runs the focused Werewolf protocol, engine, and
  simulation tests.
- `pnpm --filter werewolf-simulation run verify` runs the simulation twice with
  the same seed, byte-compares all five files, runs the privacy scan, and prints
  `DETERMINISM PASS` and `PRIVACY PASS` on success.
- The simulation CLI supports `--seed`, `--out`, `--clean`, and `--help`.
- CLI failures must print stable fields: `problem`, `cause`, `path`, `fix`, and
  `next command`. Avoid stack-only failures for expected validation errors.
- The README must include one copy-paste Werewolf quickstart block and a short
  artifact inspection guide.
- The example package README or docs section must explain what each artifact
  contains and what must never appear in public artifacts.

Expected success transcript shape:

```text
WEREWOLF DEMO PASS
seed=werewolf-demo-001
matchId=werewolf-demo-001-match
revealPolicy=none
winner=village|werewolves|draw_max_rounds
manifest=examples/werewolf-simulation/output/matches/.../manifest.json
summary=examples/werewolf-simulation/output/matches/.../summary.json
replay=examples/werewolf-simulation/output/matches/.../replay.jsonl
decisionTrace=examples/werewolf-simulation/output/matches/.../decision-trace.jsonl
analysisSummary=examples/werewolf-simulation/output/matches/.../analysis-summary.json
next=pnpm --filter werewolf-simulation run verify -- --seed werewolf-demo-001
```

Artifact inspection path:

1. Open `manifest.json` first and verify `game`, `artifactVersion`,
   `rulesetVersion`, file hashes, and byte counts.
2. Open `summary.json` next to inspect public match outcome.
3. Use `jq '.files' manifest.json` when `jq` is available, and include a plain
   Node fallback command for environments without `jq`.
4. Run `pnpm --filter werewolf-simulation run verify -- --seed <seed>` to
   confirm deterministic bytes and privacy redaction.

TTHW measurement gate:

- Before Phase 1 is marked complete, record a transcript from a
  dependency-installed checkout:
  `time pnpm demo:werewolf -- --seed werewolf-demo-001 --clean`.
- Passing threshold: first manifest path printed in `<=5 min`, followed by a
  successful verify command that prints `DETERMINISM PASS` and `PRIVACY PASS`.

## Versioning Policy

Werewolf artifacts must carry enough version metadata to survive Phase 2 replay
and API work:

- `game: "werewolf"`;
- `artifactVersion: 1`;
- `rulesetVersion: "werewolf-9p-v1"`;
- schema version notes in the example README;
- any breaking public artifact change requires an artifact version bump,
  migration note, and changelog entry.

## Phase 1 Success Criteria

Phase 1 is complete only when all of these are true:

- Same seed plus same scripted agents produces byte-stable public artifacts.
- Same seed plus same scripted agents produces byte-stable manifest hashes and
  bytes for all generated artifact files.
- Different seeds produce different role assignments without using
  `Math.random()`.
- Public projection tests prove roles and private night information are absent
  for villagers and non-teammates.
- Werewolf private projection includes teammate IDs only for werewolves.
- Seer private projection includes only that seer's own check history.
- Witch private projection includes only that witch's potion inventory and
  permissible current-night choice context.
- Replay artifacts contain day speeches, public deaths, public votes, and final
  result, but no raw wolf chat, hidden roles, private prompts, or raw thought.
- Public decision traces contain no `privateStateHash` or equivalent
  low-entropy private-state commitment.
- Decision traces include `reasoningSummary` when supplied and reject raw
  chain-of-thought fields.
- Legal-action tests cover night wolves, seer, witch, day speech, day voting,
  hunter shot, dead-player restrictions, and completed-match restrictions.
- Win-condition tests cover werewolf victory, village victory, and no-winner
  continuation states.
- The offline runner emits artifacts under
  `examples/werewolf-simulation/output/` and those outputs stay out of source
  control.

## Phase 1 Architecture

Dependency graph:

```text
packages/werewolf-engine
  -> @agent-poker/shared only if shared value types are truly needed
  -> no agent-protocol, agent-runtime, persistence, realtime, API, web, fs,
     path, crypto, Buffer, Date.now, Math.random, randomUUID, console

packages/agent-protocol
  -> zod
  -> Werewolf wire/serialized schemas only

packages/agent-runtime
  -> optional generic timeout primitive only
  -> existing poker TimeoutHandler remains compatible

examples/werewolf-simulation
  -> werewolf-engine
  -> agent-protocol validation
  -> optional agent-runtime generic timeout primitive
  -> Node-only artifact writing, canonical JSON, hashes, file output
```

### 1. Pure Engine

`packages/werewolf-engine` owns deterministic game state transitions.

Responsibilities:

- role bag construction for the first supported setup;
- seeded role assignment;
- phase progression;
- legal action calculation;
- reducer/apply-action logic;
- public and per-agent private projections;
- win-condition evaluation;
- replay-event construction;
- public redaction helpers and canonical serializable values.

It must not import from API, web, persistence, realtime, agent-runtime,
agent-protocol, or Node runtime modules. It may produce plain objects that the
runner serializes, hashes, and writes.

### 2. Protocol Boundary

`packages/agent-protocol` adds Werewolf schemas for:

- public state;
- private state;
- legal actions;
- decision request;
- decision response;
- replay events;
- Werewolf-specific decision traces.

Keep this minimal. Phase 1 needs schemas for serialized artifacts and agent
decisions, not API route contracts.

Do not reuse poker-shaped `ActionType`, `LegalAction`, `AgentDecisionRequest`,
or `DecisionTrace` for Werewolf. Define `WerewolfAction`,
`WerewolfLegalAction`, `WerewolfDecisionRequest`, `WerewolfDecisionResponse`,
`WerewolfDecisionTrace`, and `WerewolfReasoningSummary` explicitly so poker
fields like `handId`, street phase, chips, or betting actions cannot leak into
the Werewolf contract.

### 3. Timeout Boundary

Current `IAgent` and `TimeoutHandler` are poker-shaped:

- `IAgent.requestDecision(req: AgentDecisionRequest)`;
- fallback chooses `check` or `fold`;
- request/response types include poker `handId`, `tableId`, `LegalAction`, and
  `ActionType`.

Phase 1 should avoid pretending this interface is already game-neutral. Choose
one of these two implementation paths during Task 3:

- Preferred: add a small generic timeout primitive in `packages/agent-runtime`
  that accepts an arbitrary async decision function plus a caller-provided
  fallback factory. Keep the existing poker `TimeoutHandler` as a wrapper or
  untouched compatibility class.
- Fallback: if genericization risks too much churn, keep Phase 1 agents fully
  scripted inside `examples/werewolf-simulation` and document that external
  Werewolf agent adapters are Phase 2.

Do not widen all poker agent types into a generic platform API in Phase 1.

### 4. Offline Runner

`examples/werewolf-simulation` proves multi-agent flow without API or UI.

Responsibilities:

- create a fixed 9-player match fixture;
- use deterministic scripted/mock agents;
- call the engine for legal actions and reducer transitions;
- capture decision traces;
- write public-safe artifacts to local output;
- provide a repeatable command for verification.

### 5. Artifact Builder

Phase 1 should copy the **discipline** of the existing poker artifact pipeline,
not force all poker-shaped `HandSummary` types to become generic immediately.

Preferred approach:

- define Werewolf artifact types near the engine or simulation package;
- keep pure redaction/value construction in the engine;
- keep Node serialization, SHA-256 hashing, byte counting, and file writes in
  `examples/werewolf-simulation`;
- serialize `summary.json`, `replay.jsonl`, `decision-trace.jsonl`,
  `analysis-summary.json`, and `manifest.json`;
- keep field names compatible where it is natural (`matchId`, `seed`,
  `agentIds`, `createdAt`, `files`, hashes, byte counts);
- include a later migration note for a generic `GameArtifactStore` only if
  Phase 2 API/persistence work is approved.

## Visibility Matrix

Create a doc-backed matrix before implementation. Minimum rows:

| Information | Public During Match | Villager Request | Werewolf Request | Seer Request | Witch Request | Hunter Request | Public Artifact Before Final Reveal | Public Artifact After Final Reveal |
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

Implementation should convert this matrix into projection/redaction tests.

## File Structure

Create:

- `docs/werewolf-visibility-matrix.md`
- `packages/werewolf-engine/package.json`
- `packages/werewolf-engine/tsconfig.json`
- `packages/werewolf-engine/vitest.config.ts`
- `packages/werewolf-engine/src/index.ts`
- `packages/werewolf-engine/src/types.ts`
- `packages/werewolf-engine/src/setup.ts`
- `packages/werewolf-engine/src/projection.ts`
- `packages/werewolf-engine/src/legal-actions.ts`
- `packages/werewolf-engine/src/reducer.ts`
- `packages/werewolf-engine/src/win-condition.ts`
- `packages/werewolf-engine/src/replay.ts`
- `packages/werewolf-engine/src/redaction.ts`
- `packages/werewolf-engine/src/__tests__/setup.test.ts`
- `packages/werewolf-engine/src/__tests__/projection.test.ts`
- `packages/werewolf-engine/src/__tests__/legal-actions.test.ts`
- `packages/werewolf-engine/src/__tests__/reducer.test.ts`
- `packages/werewolf-engine/src/__tests__/win-condition.test.ts`
- `packages/werewolf-engine/src/__tests__/artifact-redaction.test.ts`
- `packages/agent-protocol/src/__tests__/werewolf-schema.test.ts`
- `examples/werewolf-simulation/package.json`
- `examples/werewolf-simulation/tsconfig.json`
- `examples/werewolf-simulation/vitest.config.ts`
- `examples/werewolf-simulation/src/index.ts`
- `examples/werewolf-simulation/src/scripted-agents.ts`
- `examples/werewolf-simulation/src/run-match.ts`
- `examples/werewolf-simulation/src/write-artifacts.ts`
- `examples/werewolf-simulation/src/canonical-json.ts`
- `examples/werewolf-simulation/src/logical-clock.ts`
- `examples/werewolf-simulation/src/verify-artifacts.ts`
- `examples/werewolf-simulation/README.md`
- `examples/werewolf-simulation/src/__tests__/deterministic-runner.test.ts`

Modify only if required by tests:

- `.gitignore`
- `package.json`
- `vitest.workspace.ts`
- `README.md`
- `packages/shared/src/types.ts`
- `packages/agent-protocol/src/schemas.ts`
- `packages/agent-protocol/src/types.ts`
- `packages/agent-runtime/src/timeout-handler.ts`
- `packages/agent-runtime/src/index.ts`
- `packages/agent-runtime/src/__tests__/timeout-handler.test.ts`
- root package scripts if a convenience command is approved.

Do not modify in Phase 1:

- `apps/api/**`
- `apps/web/**`
- `packages/realtime/**`
- SQLite schema files
- route registration
- auth/session code

## Task 0: Spec, Visibility Matrix, And Provenance Gate

**Files:**

- Create: `docs/werewolf-visibility-matrix.md`
- Modify: this plan if implementation discoveries change scope.

- [x] Write the final visibility matrix in docs.
- [x] Pin the Phase 1 ruleset from this plan in docs: 9-player role bag, phase
  order, max rounds, tie rules, hunter trigger, witch constraints, seer repeat
  policy, wolf kill aggregation, dead-player permissions, and
  `revealPolicy: "none"`.
- [x] Record reference-code provenance and license status. Do not copy code from
  either reference project unless the license conflict in `WolfMind-main` is
  resolved and the copied material is explicitly approved.
- [x] Add acceptance examples for public artifact redaction.
- [x] Add acceptance examples proving public artifacts contain no
  `privateStateHash`.
- [x] Define deterministic logical time and stable ID policy for runner and
  artifact serialization.
- [x] Define `rulesetVersion: "werewolf-9p-v1"` and document when it must
  change.
- [x] Review checkpoint: stop after Task 0 if the matrix exposes a product
  decision that cannot be safely inferred.

## Task 1: Minimal Werewolf Schemas

**Files:**

- Create: `packages/agent-protocol/src/__tests__/werewolf-schema.test.ts`
- Modify: `packages/agent-protocol/src/schemas.ts`
- Modify: `packages/agent-protocol/src/types.ts`
- Modify: `packages/shared/src/types.ts` only if the repo's existing boundary
  pattern makes shared domain types preferable.

- [x] Write failing schema tests first.
- [x] Add strict `Werewolf*` schemas for role, team, phase, player status,
  public player, public state, private state, legal action, decision request,
  decision response, replay event, decision trace, and Werewolf-specific
  reasoning summary.
- [x] Keep Werewolf schemas independent from poker `ActionType`, `LegalAction`,
  `AgentDecisionRequest`, and `DecisionTrace`.
- [x] Add size bounds for speeches, observations, considered actions, legal
  action arrays, replay events, and trace payload fields.
- [x] Assert schemas reject raw thought fields and unknown private payloads,
  including `thought`, `chainOfThought`, `rawChainOfThought`, `privatePrompt`,
  hidden `role` in public state, `seerResult` in public state, and arbitrary
  unknown private keys.
- [x] Assert public state fixtures cannot contain hidden roles or private night
  action fields.
- [x] Assert public decision trace fixtures cannot contain `privateStateHash`.
- [x] Run the focused agent-protocol tests.

## Task 2: Pure Werewolf Engine

**Files:**

- Create the `packages/werewolf-engine` package and tests listed above.

- [x] Write setup tests for seeded role assignment and deterministic role bags.
- [x] Write projection tests from the visibility matrix.
- [x] Write legal-action tests for each supported phase.
- [x] Write reducer tests for valid transitions and invalid action rejection.
- [x] Write win-condition tests for village win, werewolf win, and continuation.
- [x] Implement only enough engine code to satisfy those tests.
- [x] Keep artifact-facing engine helpers limited to pure redaction and
  canonical serializable values. Do not hash, count bytes, write files, or read
  wall-clock time in the engine.
- [x] Scan the package for forbidden APIs: `Math.random`, `Date.now`, `console`,
  `fs`, `path`, `crypto`, `Buffer`, `randomUUID`, network imports.
- [x] Review checkpoint: stop after Task 2 for architectural review before any
  runner or artifact-writing code exists.

## Task 3: Timeout Strategy For Non-Poker Decisions

**Files:**

- Modify only if required:
  `packages/agent-runtime/src/timeout-handler.ts`,
  `packages/agent-runtime/src/index.ts`,
  `packages/agent-runtime/src/__tests__/timeout-handler.test.ts`.

- [x] Add tests for a generic timeout primitive with caller-provided fallback,
  or document why Phase 1 keeps scripted agents local.
- [x] Preserve current poker `TimeoutHandler` behavior and tests.
- [x] Ensure Werewolf fallback decisions are deterministic and legal for the
  current phase.
- [x] Do not make the existing poker `IAgent` interface pretend to be generic
  unless a narrow compatibility path is proven by tests.

## Task 4: Offline Multi-Agent Runner

**Files:**

- Create the `examples/werewolf-simulation` files listed above.

- [x] Build scripted/mock agents that produce deterministic speeches and actions.
- [x] Drive a complete match through the pure engine.
- [x] Route any async decision through the chosen timeout strategy.
- [x] Provide package scripts: `start`, `test`, and `verify`.
- [x] Ensure `start` prints seed, matchId, reveal policy, winner, and all five
  artifact paths.
- [x] Implement CLI flags `--seed`, `--out`, `--clean`, and `--help`.
- [x] Snapshot help text and expected stderr/stdout for the CLI.
- [x] Use injected logical time for serialized timestamps and deterministic
  `latencyMs`.
- [x] Generate deterministic IDs from `{matchId, sequence, eventKind}`.
- [x] Capture decision traces with `publicStateHash`, applied action, fallback
  metadata, and bounded `reasoningSummary`. Do not serialize
  `privateStateHash`.
- [x] Add a deterministic runner test: same seed produces the same public
  artifact bytes for all generated files.
- [x] Add a privacy runner test: output artifacts contain no hidden roles, wolf
  chat, private prompts, seer results, witch inventory, private hashes, or raw
  thought.
- [x] Add invalid-action and timeout/fallback runner tests.
- [x] Add expected-error tests for invalid seed, invalid output path, privacy
  scan failure, and determinism mismatch so failures are actionable.

## Task 5: Public Artifact And Analysis Summary

**Files:**

- Create/modify: `packages/werewolf-engine/src/redaction.ts`
- Create/modify: `examples/werewolf-simulation/src/write-artifacts.ts`
- Create/modify: `examples/werewolf-simulation/src/canonical-json.ts`
- Create/modify: artifact-related tests.

- [x] Produce `summary.json` with public-safe player and match outcomes.
- [x] Produce `replay.jsonl` with public event sequence.
- [x] Produce `decision-trace.jsonl` with bounded trace records only.
- [x] Produce `analysis-summary.json` with Werewolf-native metrics:
  accusation/vote alignment, night-action effectiveness, survival-to-suspicion
  pressure, timeout/fallback rates, and missing-reasoning counts.
- [x] Produce `manifest.json` with hashes and byte counts.
- [x] Include `game: "werewolf"`, `artifactVersion: 1`, and
  `rulesetVersion: "werewolf-9p-v1"` in manifest/summary artifact metadata.
- [x] Compute hashes and byte counts from canonical bytes in the runner, not the
  engine.
- [x] Enforce artifact size limits before writing files.
- [x] Add `verify-artifacts.ts` to compare repeated runs, run privacy scans, and
  print pass/fail summaries.
- [x] Keep generated output under `examples/werewolf-simulation/output/` and
  out of source changes.

## Task 6: Documentation And Verification

**Files:**

- Modify: `README.md` only if adding the example command is useful.
- Modify: `CLAUDE.md` only if the new package introduces durable repo rules.

- [x] Document how to run the offline Werewolf simulation.
- [x] Document what Phase 1 proves and what it intentionally defers.
- [x] Add root scripts:
  - `demo:werewolf`
  - `test:werewolf`
- [x] Add `examples/werewolf-simulation/output/**` to `.gitignore` before
  running the example.
- [x] Add `examples/*/vitest.config.ts` to `vitest.workspace.ts` so root
  `pnpm test` covers the Werewolf simulation tests. This is mandatory.
- [x] Add a README Werewolf quickstart with expected successful output.
- [x] Add an artifact inspection guide showing which file to open first and how
  to confirm `DETERMINISM PASS` / `PRIVACY PASS`, including `jq` and plain Node
  inspection options.
- [x] Add schema/artifact version notes and a changelog/migration requirement
  for breaking public artifact changes.
- [x] Record a manual TTHW transcript: dependency-installed checkout, exact
  command, elapsed time, first manifest path, and verify pass markers. Threshold
  is `<=5 min`.
- [x] Run focused package tests.
- [x] Run repo-level `pnpm lint` and `pnpm test` if practical.
- [x] Update this plan with any deviations before implementation is marked done.

### Task 6 TTHW Transcript

Dependency-installed checkout command:

```bash
time fnm exec --using=20 pnpm demo:werewolf -- --seed werewolf-demo-001 --clean
```

Observed elapsed time: `0.407s total`.

First manifest path:

```text
/Users/zmy/intership/5/5-4-claude/.worktrees/cd-werewolf/examples/werewolf-simulation/output/matches/werewolf-demo-001-match/manifest.json
```

Verify command:

```bash
fnm exec --using=20 pnpm --filter werewolf-simulation run verify -- --seed werewolf-demo-001 --clean
```

Verify markers:

```text
DETERMINISM PASS
PRIVACY PASS
```

## Phase 2 Candidates

Only consider these after Phase 1 artifacts pass review:

- generic `GameArtifactStore` or extension of `IMatchArtifactStore`;
- Fastify routes for Werewolf match creation and artifact reads;
- React replay page using the existing replay-first product direction;
- realtime observer page;
- external HTTP/WS Werewolf agent adapters;
- invite/auth integration;
- human-in-the-loop controls;
- first-class navigation and branding.

## Review Checkpoints

- After Task 0: validate visibility/reveal policy.
- After Task 2: validate engine purity, privacy projection, and rule coverage.
- After Task 5: validate deterministic artifact bytes and redaction.
- Before Phase 2: rerun product/engineering review against real Phase 1
  artifacts.

## Verification Commands

Expected focused commands during implementation:

```bash
pnpm demo:werewolf
pnpm test:werewolf
pnpm --filter werewolf-simulation run verify
pnpm --filter @agent-poker/agent-protocol exec vitest run src/__tests__/werewolf-schema.test.ts
pnpm --filter @agent-poker/werewolf-engine run test
pnpm --filter werewolf-simulation run test
pnpm lint
pnpm test
```

Adjust package filters to match actual package names if the repo conventions
require different names.

## GSTACK AUTOPLAN REVIEW

### Phase 1: CEO Review

Status: `RESOLVED_BY_USER_CHOICE_C`

The initial full vertical plan reached a premise gate. Both independent CEO
voices agreed that the original scope was too broad for a first slice and would
prematurely turn Agent Poker into a multi-game product surface.

Consensus findings:

- The first wedge should prove hidden-information multi-agent artifacts, not a
  complete Werewolf app.
- Privacy risk is the strongest fit signal and the strongest failure mode.
- API, Web, realtime, and persistence expansion should wait until the artifact
  proof exists.
- The reference projects are useful as behavior references, not implementation
  bases.
- The product should be framed as hidden-information agent evaluation, not a
  novelty game bundle.

User decision:

- Chose C: keep monorepo integration, but rewrite the first phase to
  proof-first scope.

### Phase 2: Design Review

Status: `SKIPPED_NO_UI_SCOPE`

The revised Phase 1 plan intentionally excludes React pages, realtime observer
UX, and app navigation. Design review should run before Phase 2 if a replay page
or live viewer is reintroduced.

### Phase 3: Engineering Review

Status: `COMPLETE_WITH_PLAN_EDITS`

#### Step 0: Scope Challenge

Scope was already reduced by the CEO gate and user choice C. Engineering review
keeps that scope and tightens contracts rather than expanding implementation.

What already exists:

- `packages/poker-engine/src/prng.ts` provides `createSeededRng(seed)` and is
  the model for deterministic shuffle behavior.
- `packages/poker-engine` demonstrates the pure-engine package pattern.
- `packages/agent-protocol` is the Zod boundary package, but existing poker
  schemas/types are poker-shaped and should not be reused for Werewolf actions.
- `packages/agent-runtime/src/timeout-handler.ts` proves the timeout/fallback
  pattern, but its fallback is poker-specific (`check`/`fold`).
- `packages/persistence/src/match-artifact-serialization.ts` demonstrates
  public artifact discipline, hashing, byte counts, and replay JSONL, but it is
  poker-shaped and uses wall-clock defaults that Phase 1 cannot reuse directly.
- `examples/local-simulation` shows the local simulation ergonomics and output
  convention.

Minimum change set:

- Build one pure `werewolf-engine` package.
- Add Werewolf-specific protocol schemas.
- Add a simulation example that owns Node-only artifact serialization.
- Optionally add a small generic timeout primitive without changing poker
  behavior.

Deferred as out of scope:

- API/Web/realtime product surface.
- Generic platform-wide artifact store.
- Generic game-neutral replacement for existing poker shared types.
- External HTTP/WS Werewolf adapters.

#### Architecture Review

Findings and auto-decisions:

1. `[P1] (confidence: 9/10) plan:public decision traces — public private-state hashes are unsafe for Werewolf.`
   Auto-decided: public Werewolf artifacts omit `privateStateHash`. Private
   Werewolf state has tiny search space, so a public hash can be brute-forced.

2. `[P1] (confidence: 9/10) plan:determinism — byte-stable artifacts need logical time, stable IDs, canonical bytes, and sequence sorting.`
   Auto-decided: add deterministic logical clock, deterministic IDs, canonical
   JSON, and all-file byte comparison requirements.

3. `[P1] (confidence: 9/10) plan:package boundaries — existing poker shared and decision types are not game-neutral.`
   Auto-decided: Werewolf gets explicit `Werewolf*` action/request/response/trace
   types. Do not reuse poker `ActionType`, `LegalAction`,
   `AgentDecisionRequest`, or `DecisionTrace`.

4. `[P1] (confidence: 9/10) plan:artifact boundary — Node hashing and file writing do not belong in the pure engine.`
   Auto-decided: engine owns pure redaction and serializable values only; the
   simulation example owns canonical JSON, SHA-256, byte counts, and file output.

5. `[P2] (confidence: 8/10) vitest.workspace.ts — example tests are not covered by root pnpm test today.`
   Auto-decided: Phase 1 must either add `examples/*/vitest.config.ts` to the
   Vitest workspace or document the focused example test as required. Preferred
   path is adding the workspace glob so root `pnpm test` covers it.

#### Code Quality Review

Findings and auto-decisions:

1. `[P1] (confidence: 8/10) plan:ruleset — engine work would start from underspecified rules.`
   Auto-decided: pin the Phase 1 ruleset before implementation, including role
   bag, max rounds, tie rules, hunter trigger, witch constraints, seer repeat
   policy, dead-player permissions, and reveal policy.

2. `[P2] (confidence: 8/10) plan:schema strictness — Zod stripping unknown fields is not equivalent to rejecting private data.`
   Auto-decided: all Werewolf external and serialized object schemas must be
   `.strict()` and tests must assert rejection of raw thought and hidden private
   fields.

3. `[P2] (confidence: 8/10) plan:bounds — speeches, traces, replay events, and match length need hard caps.`
   Auto-decided: add max rounds, decision counts, speech lengths, replay counts,
   trace counts, and byte limits.

4. `[P2] (confidence: 8/10) .gitignore — generated Werewolf simulation output would be easy to commit accidentally.`
   Auto-decided: Task 6 must add `examples/werewolf-simulation/output/**` before
   running the example.

#### Test Review

Coverage diagram:

```text
CODE PATHS                                      TEST REQUIREMENTS
[+] docs/werewolf-visibility-matrix.md
  ├── ruleset/reveal policy                     [GAP] Task 0 acceptance fixtures
  └── role-specific visibility                  [GAP] projection + artifact tests

[+] packages/agent-protocol
  ├── Werewolf public/private state schemas     [GAP] strict accept/reject tests
  ├── Werewolf legal action schemas             [GAP] phase/action fixtures
  ├── Werewolf decision response schemas        [GAP] raw thought rejection
  └── Werewolf decision trace schemas           [GAP] no privateStateHash test

[+] packages/werewolf-engine
  ├── seeded setup                              [GAP] same/different seed tests
  ├── legal actions by phase                    [GAP] wolves/seer/witch/day/hunter/dead/complete
  ├── reducer transitions                       [GAP] valid + invalid action tests
  ├── projection by role                        [GAP] matrix-driven privacy tests
  ├── win condition                             [GAP] village/wolves/draw continuation
  └── purity                                    [GAP] forbidden API scan

[+] packages/agent-runtime optional timeout
  ├── generic timeout primitive                 [GAP] fake timer timeout/error/success
  └── existing poker TimeoutHandler             [GAP] regression tests stay green

[+] examples/werewolf-simulation
  ├── scripted complete match                   [GAP] complete fixture test
  ├── deterministic artifacts                   [GAP] all five files byte-equal
  ├── privacy artifact scan                     [GAP] no roles/night/private/hash/thought
  ├── invalid action fallback                   [GAP] trace fallback metadata
  └── output hygiene                            [GAP] gitignore + workspace coverage
```

All paths are planned gaps because implementation has not started. The revised
plan now names each required test before code begins.

#### Performance Review

No database or network performance concerns in Phase 1. The meaningful risks are
runaway match length and artifact growth. The bounds policy now caps rounds,
decisions, replay events, traces, speech length, and serialized bytes.

#### Failure Modes Registry

| Failure Mode | Test Required | Handling Required | User Impact If Missed |
| --- | --- | --- | --- |
| Public trace leaks private role via brute-forceable hash | Schema + artifact privacy test | Omit `privateStateHash` from public artifacts | Public artifact can reveal identities |
| Same seed produces different bytes on different runs | Deterministic runner byte test | Logical time, stable IDs, canonical JSON | Replay cannot be trusted or compared |
| Agent returns illegal night/day action | Runner fallback test | Deterministic legal fallback with trace metadata | Match stalls or corrupts state |
| Match never reaches terminal state | Max-round test | `draw_max_rounds` terminal result | Infinite simulation/output growth |
| Generated speech is too large | Schema/bounds test | Reject/truncate through explicit policy | Artifact bloat and poor DX |
| Example tests not run by root command | Workspace/config test | Include examples in Vitest workspace or required focused command | False green CI/local verification |
| Generated output committed | Gitignore verification | Add output pattern before running example | Repo churn and noisy diffs |

#### Parallelization Strategy

Task 0 is sequential and blocking.

| Step | Modules Touched | Depends On |
| --- | --- | --- |
| Task 0: rules/provenance/visibility | docs | none |
| Task 1: protocol schemas | packages/agent-protocol | Task 0 |
| Task 2: pure engine | packages/werewolf-engine | Task 0 |
| Task 3: timeout strategy | packages/agent-runtime | Task 0 |
| Task 4: runner | examples/werewolf-simulation | Tasks 1, 2, optional 3 |
| Task 5: artifacts | examples/werewolf-simulation, engine redaction | Tasks 1, 2, 4 |
| Task 6: docs/config verification | docs, root config | Tasks 1-5 |

Parallel lanes after Task 0:

- Lane A: `packages/agent-protocol` schemas.
- Lane B: `packages/werewolf-engine` setup/projection/reducer/win logic.
- Lane C: optional `packages/agent-runtime` timeout primitive.
- Lane D: runner and artifact writing after A+B stabilize.
- Lane E: `.gitignore`, `vitest.workspace.ts`, docs, and final verification as
  an integrator lane.

#### Engineering Outside Voices

Codex and Claude subagent agreed on the major corrections:

- make deterministic time/ID/canonical serialization explicit;
- remove public `privateStateHash`;
- pin Phase 1 rules and reveal policy;
- use Werewolf-specific protocol and trace types;
- keep Node artifact serialization out of the pure engine;
- ensure example tests are actually covered;
- add output gitignore and artifact bounds.

#### Engineering Completion Summary

- Step 0 Scope Challenge: scope accepted after CEO reduction, with engineering
  contract tightening.
- Architecture Review: 5 issues found, all auto-decided into plan edits.
- Code Quality Review: 4 issues found, all auto-decided into plan edits.
- Test Review: coverage diagram produced, 23 planned gaps converted to
  implementation requirements.
- Performance Review: no DB/network issues; runaway artifact risks addressed
  with bounds.
- Critical gaps after edits: 0.

### Phase 3.5: DX Review

Status: `COMPLETE_WITH_PLAN_EDITS`

#### Developer Persona Card

- Persona: monorepo maintainer implementing and reviewing the proof-first
  Werewolf slice.
- Goal: produce and verify one deterministic public-safe Werewolf artifact
  quickly enough to trust the next implementation step.
- Benchmark: Competitive DX, 2-5 minutes from dependency-installed checkout to
  first manifest path.
- Primary workflow: read plan, run `pnpm demo:werewolf`, inspect artifacts, run
  `pnpm test:werewolf`, run `pnpm --filter werewolf-simulation run verify`.

#### Developer Empathy Narrative

As the maintainer, I do not want to understand the full future multi-game
platform before seeing value. I want one command that proves the new game can
produce safe replay artifacts. When it fails, I need the failure to name the
broken invariant, the file involved, and the next command to run.

#### Competitive DX Benchmark

| Tool Class | Target TTHW | Relevant Standard |
| --- | ---: | --- |
| Internal monorepo example | 2-5 min | one command after dependencies |
| Mature CLI demo | <2 min | exact success transcript and next command |
| Current plan before DX edits | blocked | commands did not exist |
| Revised plan target | <=5 min | `pnpm demo:werewolf` prints manifest path |

#### Magical Moment

The first useful moment is not a UI. It is terminal output that says:

```text
WEREWOLF DEMO PASS
manifest=examples/werewolf-simulation/output/matches/.../manifest.json
next=pnpm --filter werewolf-simulation run verify -- --seed werewolf-demo-001
```

That tells the maintainer the core proof exists and gives the next verification
step without reading more docs.

#### DX Findings

1. `[P1] (confidence: 9/10) vitest.workspace.ts — root pnpm test coverage for examples cannot be optional.`
   Auto-decided: add `examples/*/vitest.config.ts` to the Vitest workspace as a
   mandatory Phase 1 task.

2. `[P1] (confidence: 8/10) plan:quickstart — command names exist but expected transcript was missing.`
   Auto-decided: add exact `pnpm demo:werewolf` success output shape with seed,
   matchId, winner, five artifact paths, and next command.

3. `[P2] (confidence: 8/10) plan:CLI ergonomics — flags and help text were underspecified.`
   Auto-decided: require `--seed`, `--out`, `--clean`, and `--help`, with help
   text and expected-error tests.

4. `[P2] (confidence: 8/10) plan:error quality — stable error format was missing.`
   Auto-decided: errors print `problem`, `cause`, `path`, `fix`, and
   `next command`; tests snapshot expected stderr/stdout.

5. `[P2] (confidence: 8/10) plan:upgrade path — public artifacts need game/rules/schema version metadata now.`
   Auto-decided: add `game: "werewolf"`, `artifactVersion: 1`,
   `rulesetVersion: "werewolf-9p-v1"`, and migration/changelog requirements for
   breaking artifact changes.

6. `[P2] (confidence: 8/10) plan:measurement — TTHW target needs an executable gate.`
   Auto-decided: require a measured transcript from a dependency-installed
   checkout with first manifest path printed in `<=5 min`.

#### DX Journey Map

```text
Discover
  -> README Werewolf quickstart
Install
  -> pnpm install
Hello World
  -> pnpm demo:werewolf
Inspect
  -> manifest.json -> files -> summary.json
Verify
  -> pnpm --filter werewolf-simulation run verify
Develop
  -> pnpm test:werewolf
Ship confidence
  -> pnpm lint && pnpm test
```

#### DX Scorecard

```text
+====================================================================+
|              DX PLAN REVIEW - SCORECARD                            |
+====================================================================+
| Dimension            | Before | After | Trend                      |
|----------------------|--------|-------|----------------------------|
| Getting Started      | 7/10   | 8/10  | exact command transcript    |
| API/CLI Design       | 6/10   | 8/10  | flags + help contract       |
| Error Messages       | 7/10   | 8/10  | stable error format         |
| Documentation        | 7/10   | 8/10  | quickstart + inspection     |
| Upgrade Path         | 4/10   | 8/10  | artifact/ruleset versioning |
| Dev Environment      | 7/10   | 8/10  | root test coverage required |
| Community            | 5/10   | 5/10  | not relevant for Phase 1    |
| DX Measurement       | 5/10   | 8/10  | measured TTHW gate          |
+--------------------------------------------------------------------+
| TTHW                 | blocked | <=5 min target                  |
| Competitive Rank     | Competitive after implementation          |
| Magical Moment       | designed via terminal demo transcript      |
| Product Type         | internal monorepo developer tool           |
| Mode                 | POLISH                                    |
| Overall DX           | 6/10 -> 7.6/10                            |
+====================================================================+
```

#### DX Implementation Checklist

- [ ] One-command `pnpm demo:werewolf` works after `pnpm install`.
- [ ] Demo does not require a prior `pnpm build`.
- [ ] Demo prints deterministic artifact paths and next command.
- [ ] `pnpm test:werewolf` runs protocol, engine, and simulation tests.
- [ ] Root `pnpm test` includes Werewolf example tests.
- [ ] `verify` prints `DETERMINISM PASS` and `PRIVACY PASS`.
- [ ] CLI supports `--seed`, `--out`, `--clean`, and `--help`.
- [ ] Expected errors have tested, actionable stderr.
- [ ] README has quickstart, expected output, and artifact inspection guide.
- [ ] Artifacts carry `game`, `artifactVersion`, and `rulesetVersion`.
- [ ] Manual TTHW transcript is recorded before Phase 1 is marked done.

#### DX Outside Voices

Codex and Claude subagent agreed on the main DX corrections:

- make root `pnpm test` cover `examples/*`;
- add exact quickstart output;
- provide root scripts and verification scripts;
- add CLI flags/help and stable error output;
- add artifact/ruleset version metadata;
- record a measured TTHW transcript.

#### DX Completion Summary

- Product type: internal monorepo developer tool.
- Mode: DX POLISH.
- TTHW current: blocked until commands exist.
- TTHW target: <=5 minutes after dependencies.
- Issues found: 6.
- Critical unresolved DX gaps after edits: 0.

### Decision Audit Trail

| # | Phase | Decision | Classification | Principle | Rationale | Rejected |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | CEO | Integrate Werewolf into the current monorepo instead of creating a standalone project. | Auto-decision | P1/P3 | Existing monorepo already has strict TS, protocol validation, artifact discipline, auth, realtime, and persistence patterns that match hidden-information games. | Separate Python/FastAPI/Vue project. |
| 2 | CEO | Do not execute the original full API/Web/live vertical as Phase 1. | User challenge, accepted | P1/P2 | Both CEO voices found the plan too broad and insufficiently proven; the accepted direction is a smaller proof-first slice. | Original 8-task full vertical. |
| 3 | CEO | Use `WolfMind-main` as primary behavior reference and `werewolfGameAi` as secondary rules reference only. | Auto-decision | P3/P6 | WolfMind has richer multi-agent behavior and web/live concepts, but both references have stack, privacy, determinism, and provenance risks. | Direct code port from either reference. |
| 4 | CEO | Defer API, Web, realtime, SQLite, invites, human controls, and external Werewolf adapters to Phase 2. | User-selected scope | P1/P2 | Phase 1 should prove engine determinism and artifact safety before expanding product surface. | Complete first-class app vertical in first pass. |
| 5 | CEO | Treat artifact/redaction and visibility matrix as the first implementation gate. | Auto-decision | P1/P5 | Hidden roles, night actions, and generated speech are the core safety risks. | Starting from UI or API route scaffolding. |
| 6 | Eng | Omit public `privateStateHash` from Werewolf decision traces. | Auto-decision | P1/P4 | Werewolf private states are low-entropy and public hashes can be brute-forced. | Reusing poker trace shape unchanged. |
| 7 | Eng | Require injected logical time, stable IDs, canonical JSON, and all-file byte comparisons. | Auto-decision | P1/P5 | Seeded randomness alone does not make artifacts byte-stable. | Allowing `Date.now()`, `randomUUID()`, or timestamp sorting in artifacts. |
| 8 | Eng | Define Werewolf-specific action/request/response/trace schemas. | Auto-decision | P3/P5 | Poker shared types encode hands, streets, chips, and poker actions. | Reusing poker `AgentDecisionRequest`, `LegalAction`, or `DecisionTrace`. |
| 9 | Eng | Move Node artifact serialization/hashing/writing to the simulation example. | Auto-decision | P3/P4 | The engine must remain pure and portable. | Putting SHA-256, Buffer, fs, or byte counting in `werewolf-engine`. |
| 10 | Eng | Pin exact Phase 1 ruleset and default reveal policy before engine work. | Auto-decision | P1/P5 | Tests cannot protect privacy or determinism if rules remain configurable prose. | Defining hunter, witch, ties, max rounds, and reveal policy during implementation. |
| 11 | Eng | Add example test coverage and output hygiene requirements. | Auto-decision | P5/P6 | Root verification would otherwise miss example tests and generated outputs could be committed. | Assuming root `pnpm test` covers `examples/*` without workspace changes. |
| 12 | DX | Make `examples/*/vitest.config.ts` mandatory in `vitest.workspace.ts`. | Auto-decision | P1/P5 | README and repo conventions present `pnpm test` as all tests. False green verification is worse than a longer test run. | Separate example-only verification as the sole required path. |
| 13 | DX | Add exact `pnpm demo:werewolf` success transcript and root scripts. | Auto-decision | P1/P5 | Maintainers need a two-minute artifact proof without reading the whole plan. | Only documenting package-level commands. |
| 14 | DX | Require CLI flags, help text, and stable expected-error output. | Auto-decision | P5/P7 | Debugging privacy/determinism failures needs problem/cause/path/fix/next-command output. | Stack-only or ad hoc CLI errors. |
| 15 | DX | Add `game`, `artifactVersion`, and `rulesetVersion` metadata. | Auto-decision | P3/P6 | Phase 2 replay/API work needs a migration-safe artifact contract. | Unversioned Werewolf public artifacts. |
| 16 | DX | Require a measured TTHW transcript before Phase 1 completion. | Auto-decision | P5/P7 | The 2-5 minute target must be proven, not asserted. | Manual confidence without a recorded command transcript. |

## Phase 4: Final Approval Gate

Autoplan review is complete.

Decisions made:

- 16 total decisions.
- 15 auto-decided or scope-preserving decisions.
- 1 user challenge: original full vertical plan was reduced after user chose C.

User challenges:

- Original full API/Web/live Werewolf vertical should not be Phase 1. Resolved by
  user choice C: monorepo integration remains, Phase 1 becomes proof-first.

Auto-decided:

- `privateStateHash` omitted from public Werewolf artifacts.
- Deterministic logical time, stable IDs, canonical JSON, and all-file byte
  comparison required.
- Werewolf uses game-specific protocol/action/trace types.
- Engine remains pure; Node serialization and file output live in the example.
- Exact Phase 1 ruleset, reveal policy, and artifact bounds are pinned.
- Root `pnpm test` must include example tests.
- CLI quickstart, flags, stable errors, version metadata, and measured TTHW are
  required.

Review scores:

- CEO: cleared after scope reduction.
- Design: skipped because revised Phase 1 has no UI.
- Engineering: clean after plan edits, 9 issues found, 0 unresolved, 0 critical
  gaps.
- DX: clean after plan edits, 6/10 -> 7.6/10, target TTHW <=5 minutes.

Implementation authorization:

- Approved next step is **Phase 1 proof-first implementation only**.
- Do not implement API, Web, realtime, SQLite, invites, human controls, or
  external Werewolf adapters without a new Phase 2 review.
- Start with Task 0, then stop for the Task 0 checkpoint if rules/provenance or
  visibility policy exposes a product decision.

## GSTACK REVIEW REPORT

| Review | Trigger | Why | Runs | Status | Findings |
| --- | --- | --- | --- | --- | --- |
| CEO Review | `/autoplan` | Scope & strategy | 1 | CLEAR | Original full vertical rejected; user accepted proof-first C scope. |
| Codex Review | `/autoplan` outside voices | Independent 2nd opinion | 3 | CLEAR | CEO, engineering, and DX voices agreed on scope reduction and contract hardening. |
| Eng Review | `/plan-eng-review` via `/autoplan` | Architecture & tests | 1 | CLEAR | 9 issues, 0 critical gaps after edits. |
| Design Review | `/plan-design-review` | UI/UX gaps | 0 | SKIPPED | No UI scope in revised Phase 1. |
| DX Review | `/plan-devex-review` via `/autoplan` | Developer experience gaps | 1 | CLEAR | score: 6/10 -> 7.6/10, TTHW: blocked -> <=5 min target. |

- **CROSS-MODEL:** Claude and Codex agreed on the key risks: scope, privacy
  hashes, deterministic bytes, ruleset specificity, test coverage, and DX
  command clarity.
- **UNRESOLVED:** 0.
- **VERDICT:** CEO + ENG + DX cleared for Phase 1 implementation. Design review
  intentionally skipped until a UI/replay surface is proposed.
