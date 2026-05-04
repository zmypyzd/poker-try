import { z } from 'zod';
import type {
  AgentDecisionRequestSchema,
  AgentDecisionResponseSchema,
  PublicGameStateSchema,
  PrivatePlayerStateSchema,
  LegalActionSchema,
  ReasoningConsideredActionSchema,
  ReasoningSummarySchema,
  WerewolfActionSchema,
  WerewolfActionTypeSchema,
  WerewolfDecisionRequestSchema,
  WerewolfDecisionResponseSchema,
  WerewolfDecisionTraceLogSchema,
  WerewolfDecisionTraceSchema,
  WerewolfDecisionTraceFallbackReasonSchema,
  WerewolfLegalActionSchema,
  WerewolfPhaseSchema,
  WerewolfPlayerStatusSchema,
  WerewolfPrivateStateSchema,
  WerewolfPublicPlayerSchema,
  WerewolfPublicStateSchema,
  WerewolfReasoningConsideredActionSchema,
  WerewolfReasoningIntentSchema,
  WerewolfReasoningRiskLevelSchema,
  WerewolfReasoningSummarySchema,
  WerewolfReplayEventSchema,
  WerewolfReplayLogSchema,
  WerewolfRevealPolicySchema,
  WerewolfRoleSchema,
  WerewolfRulesetVersionSchema,
  WerewolfTeamSchema,
  WerewolfWinnerSchema,
  DecisionTraceActionSchema,
  DecisionTraceAppliedActionSchema,
  DecisionTraceSchema,
  GameActionSchema,
  HandSummarySchema,
  ReplayEventSchema,
  TableConfigSchema,
  BlindConfigSchema,
  CardSchema,
  PotSchema,
  PublicPlayerSchema,
  HandEvaluationSchema,
  HandPlayerSummarySchema,
  HandResultSchema,
  MatchArtifactFileRefSchema,
  MatchSummarySchema,
  MatchArtifactManifestSchema,
  MatchArtifactIndexEntrySchema,
  MatchArtifactRecordSchema,
  SimulateRequestSchema,
  AddAgentRequestSchema,
  CreateTableRequestSchema,
  CreateAgentInviteRequestSchema,
  RegisterAgentInviteRequestSchema,
} from './schemas.js';

export type AgentDecisionRequestZod = z.infer<typeof AgentDecisionRequestSchema>;
export type AgentDecisionResponseZod = z.infer<typeof AgentDecisionResponseSchema>;
export type PublicGameStateZod = z.infer<typeof PublicGameStateSchema>;
export type PrivatePlayerStateZod = z.infer<typeof PrivatePlayerStateSchema>;
export type LegalActionZod = z.infer<typeof LegalActionSchema>;
export type ReasoningConsideredActionZod = z.infer<typeof ReasoningConsideredActionSchema>;
export type ReasoningSummaryZod = z.infer<typeof ReasoningSummarySchema>;
export type WerewolfActionZod = z.infer<typeof WerewolfActionSchema>;
export type WerewolfActionTypeZod = z.infer<typeof WerewolfActionTypeSchema>;
export type WerewolfDecisionRequestZod = z.infer<typeof WerewolfDecisionRequestSchema>;
export type WerewolfDecisionResponseZod = z.infer<typeof WerewolfDecisionResponseSchema>;
export type WerewolfDecisionTraceLogZod = z.infer<typeof WerewolfDecisionTraceLogSchema>;
export type WerewolfDecisionTraceZod = z.infer<typeof WerewolfDecisionTraceSchema>;
export type WerewolfDecisionTraceFallbackReasonZod = z.infer<typeof WerewolfDecisionTraceFallbackReasonSchema>;
export type WerewolfLegalActionZod = z.infer<typeof WerewolfLegalActionSchema>;
export type WerewolfPhaseZod = z.infer<typeof WerewolfPhaseSchema>;
export type WerewolfPlayerStatusZod = z.infer<typeof WerewolfPlayerStatusSchema>;
export type WerewolfPrivateStateZod = z.infer<typeof WerewolfPrivateStateSchema>;
export type WerewolfPublicPlayerZod = z.infer<typeof WerewolfPublicPlayerSchema>;
export type WerewolfPublicStateZod = z.infer<typeof WerewolfPublicStateSchema>;
export type WerewolfReasoningConsideredActionZod = z.infer<typeof WerewolfReasoningConsideredActionSchema>;
export type WerewolfReasoningIntentZod = z.infer<typeof WerewolfReasoningIntentSchema>;
export type WerewolfReasoningRiskLevelZod = z.infer<typeof WerewolfReasoningRiskLevelSchema>;
export type WerewolfReasoningSummaryZod = z.infer<typeof WerewolfReasoningSummarySchema>;
export type WerewolfReplayEventZod = z.infer<typeof WerewolfReplayEventSchema>;
export type WerewolfReplayLogZod = z.infer<typeof WerewolfReplayLogSchema>;
export type WerewolfRevealPolicyZod = z.infer<typeof WerewolfRevealPolicySchema>;
export type WerewolfRoleZod = z.infer<typeof WerewolfRoleSchema>;
export type WerewolfRulesetVersionZod = z.infer<typeof WerewolfRulesetVersionSchema>;
export type WerewolfTeamZod = z.infer<typeof WerewolfTeamSchema>;
export type WerewolfWinnerZod = z.infer<typeof WerewolfWinnerSchema>;
export type DecisionTraceActionZod = z.infer<typeof DecisionTraceActionSchema>;
export type DecisionTraceAppliedActionZod = z.infer<typeof DecisionTraceAppliedActionSchema>;
export type DecisionTraceZod = z.infer<typeof DecisionTraceSchema>;
export type GameActionZod = z.infer<typeof GameActionSchema>;
export type HandSummaryZod = z.infer<typeof HandSummarySchema>;
export type ReplayEventZod = z.infer<typeof ReplayEventSchema>;
export type TableConfigZod = z.infer<typeof TableConfigSchema>;
export type BlindConfigZod = z.infer<typeof BlindConfigSchema>;
export type CardZod = z.infer<typeof CardSchema>;
export type PotZod = z.infer<typeof PotSchema>;
export type PublicPlayerZod = z.infer<typeof PublicPlayerSchema>;
export type HandEvaluationZod = z.infer<typeof HandEvaluationSchema>;
export type HandPlayerSummaryZod = z.infer<typeof HandPlayerSummarySchema>;
export type HandResultZod = z.infer<typeof HandResultSchema>;
export type SimulateRequestZod = z.infer<typeof SimulateRequestSchema>;
export type AddAgentRequestZod = z.infer<typeof AddAgentRequestSchema>;
export type CreateTableRequestZod = z.infer<typeof CreateTableRequestSchema>;
export type CreateAgentInviteRequestZod = z.infer<typeof CreateAgentInviteRequestSchema>;
export type RegisterAgentInviteRequestZod = z.infer<typeof RegisterAgentInviteRequestSchema>;
export type MatchArtifactFileRefZod = z.infer<typeof MatchArtifactFileRefSchema>;
export type MatchSummaryZod = z.infer<typeof MatchSummarySchema>;
export type MatchArtifactManifestZod = z.infer<typeof MatchArtifactManifestSchema>;
export type MatchArtifactIndexEntryZod = z.infer<typeof MatchArtifactIndexEntrySchema>;
export type MatchArtifactRecordZod = z.infer<typeof MatchArtifactRecordSchema>;
