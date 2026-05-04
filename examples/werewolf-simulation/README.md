# Werewolf Simulation

Offline deterministic multi-agent Werewolf proof for the Agent Poker monorepo.
This package does not expose API routes, React pages, realtime subscriptions, or
human controls.

## Quickstart

```bash
pnpm demo:werewolf -- --seed werewolf-demo-001 --clean
pnpm --filter werewolf-simulation run verify -- --seed werewolf-demo-001 --clean
```

The demo writes public artifacts under:

```text
examples/werewolf-simulation/output/matches/{matchId}/
```

The verify command runs the same seed twice, byte-compares all generated files,
and scans public artifacts for forbidden private fields. Success prints:

```text
DETERMINISM PASS
PRIVACY PASS
```

## Artifacts

- `manifest.json`: artifact metadata, hashes, byte counts, `game`,
  `artifactVersion`, and `rulesetVersion`.
- `summary.json`: public-safe match outcome, public player status, winner, and
  round count.
- `replay.jsonl`: public event sequence for match start, public phase changes,
  speeches, votes, deaths, exiles, hunter shots, and completion.
- `decision-trace.jsonl`: bounded public decision traces with `publicStateHash`,
  redacted private night decisions, fallback metadata, timing, and bounded
  `reasoningSummary`.
- `analysis-summary.json`: deterministic aggregate Werewolf metrics.

Public artifacts must never contain hidden roles, role reveal maps, private
night targets, wolf chat, seer results, witch inventory, private prompts, raw
chain-of-thought, or `privateStateHash`.

## Versioning

Current artifact metadata:

```json
{
  "game": "werewolf",
  "artifactVersion": 1,
  "rulesetVersion": "werewolf-9p-v1",
  "revealPolicy": "none"
}
```

Change `rulesetVersion` when Werewolf rules or visibility semantics change.
Change `artifactVersion` when the public artifact shape changes in a breaking
way, and include migration notes in the relevant release documentation.
