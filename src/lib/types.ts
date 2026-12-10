export type CommitteeRoleId =
  | 'champion'
  | 'economic_buyer'
  | 'technical_evaluator'
  | 'risk_compliance';

export type BfsiVertical =
  | 'lending_nbfc'
  | 'banking'
  | 'insurance'
  | 'wealth_broking'
  | 'credit_cards'
  | 'fintech_payments';

export type TouchChannel =
  | 'LinkedIn'
  | 'Email'
  | 'Shared Content'
  | 'Compliance One-Pager'
  | 'Event / Demo Invite';

export type EpistemicTag = 'VERIFIED' | 'CLAIM' | 'ASSUMPTION' | 'TODO-CONFIRM';

export interface EvidenceItem {
  id: string;
  claim: string;
  quote: string;
  url: string;
  sourceTitle: string;
  publishedDate?: string | null;
  tag: EpistemicTag;
  roleId?: CommitteeRoleId;
}

export interface PublicActivitySignal {
  id: string;
  summary: string;
  quote: string;
  url: string;
  sourceTitle: string;
  date?: string | null;
  verified: boolean;
}

export interface UnfilledDiscoveryPlan {
  reason: string;
  referralSuggestion: string;
  publicRegistryCheck: string;
  linkedinBooleanQuery: string;
  championIntroPath: string;
}

export interface StakeholderProfile {
  roleId: CommitteeRoleId;
  roleLabel: string;
  roleShortLabel: string;
  meddicMapping: string;
  status: 'verified' | 'unfilled';
  name: string | null;
  title: string | null;
  linkedinUrl?: string | null;
  sourceUrl: string | null;
  sourceTitle: string | null;
  sourceQuote: string | null;
  evidenceId?: string | null;
  verificationNote: string;
  publicSignals: PublicActivitySignal[];
  inferredDisclaimer: 'Likely, based on role and public activity';
  likelyPriorities: string[];
  likelyPainPoints: string[];
  revragValueHook: string;
  unfilledDiscoveryPlan?: UnfilledDiscoveryPlan;
}

export interface SecondaryVerifiedStakeholder {
  roleId: CommitteeRoleId;
  roleLabel: string;
  name: string;
  title: string;
  sourceUrl: string;
  sourceTitle: string;
  sourceQuote: string;
}

export interface RejectedCandidate {
  roleId: CommitteeRoleId;
  name: string;
  title: string;
  reason: string;
  url?: string;
}

export interface ComplianceControlRow {
  concern: string;
  revragPosture: string;
  epistemicTag: EpistemicTag;
  source: string;
}

export interface ComplianceBlocker {
  severity: 'high' | 'medium';
  regulator: string;
  blockerTitle: string;
  whyTheyBlock: string;
  preemptiveMoveTitle: string;
  sendTiming: string;
  onePager: {
    title: string;
    subtitle: string;
    targetAccount: string;
    regulatorFramework: string;
    executiveSummary: string;
    controlMatrix: ComplianceControlRow[];
    deploymentChecklist: string[];
    humanReviewDisclaimer: string;
  };
}

export interface ComplianceCheckResult {
  rule: string;
  passed: boolean;
  detail: string;
}

export interface DraftMessage {
  subject?: string;
  body: string;
  wordCount: number;
  charCount: number;
  evidenceIds: string[];
  criticScore: number | null;
  criticPassed: boolean;
  criticNotes: string[];
  complianceChecks: ComplianceCheckResult[];
  humanReviewRequired: true;
  autoSendAllowed: false;
}

export interface SequenceTouch {
  id: string;
  week: 1 | 2 | 3 | 4;
  day: number;
  roleId: CommitteeRoleId;
  recipientName: string | null;
  recipientTitle: string | null;
  channel: TouchChannel;
  theme: string;
  objective: string;
  dependsOn: string[];
  buildsOnNote: string;
  triggerRule: string;
  status: 'draft_pending_review' | 'approved_for_manual_send' | 'blocked_unfilled_role';
  isPreemptiveRiskMove?: boolean;
  draft: DraftMessage | null;
}

export interface CrossAccountOverlap {
  stakeholderName: string;
  normalizedKey: string;
  matchReason: 'exact_name' | 'linkedin_url' | 'name_and_group';
  occurrences: Array<{
    accountId: string;
    companyName: string;
    roleId: CommitteeRoleId;
    roleLabel: string;
    title: string;
    sourceUrl: string;
    tier?: 'primary' | 'secondary_verified';
  }>;
  riskNote: string;
  recommendedAction: string;
}

export interface PilotEconomics {
  targetUseCase: string;
  relevantRevragCaseStudy: {
    customer: string;
    metric: string;
    source: string;
    tag: 'CLAIM';
  };
  costToRunPlayUsd: number;
  costToRunPlayInr: number;
  breakEvenNote: string;
  assumptions: Array<{
    label: string;
    value: string;
    tag: EpistemicTag;
  }>;
}

export interface RunTelemetry {
  mode: 'live' | 'cached';
  durationMs: number;
  searchCalls: number;
  pagesFetched: number;
  llmCalls: number;
  tokensIn: number;
  tokensOut: number;
  estimatedCostUsd: number;
  verifiedRolesCount: number;
  unfilledRolesCount: number;
  candidatesRejectedCount: number;
  verifiedSignalsCount: number;
  criticAvgScore: number | null;
  complianceGatesPassed: number;
  complianceGatesTotal: number;
}

export interface AccountPlan {
  id: string;
  createdAt: string;
  companyName: string;
  websiteUrl?: string;
  vertical: BfsiVertical;
  verticalLabel: string;
  regulator: string;
  revragAngle: string;
  revragProductContext: string;
  companySummary: string;
  committee: StakeholderProfile[];
  secondaryStakeholders?: SecondaryVerifiedStakeholder[];
  rejectedCandidates: RejectedCandidate[];
  evidence: EvidenceItem[];
  touches: SequenceTouch[];
  complianceBlocker: ComplianceBlocker;
  channelConsentRules: Array<{
    channel: string;
    rule: string;
    enforcedByCode: string;
  }>;
  pilotEconomics: PilotEconomics;
  telemetry: RunTelemetry;
  limitations: string[];
}

export interface OrchestrateRequest {
  companyName: string;
  websiteUrl?: string;
  vertical?: BfsiVertical | 'auto';
  revragFocus?: string;
  customProductContext?: string;
}

export type StreamEvent =
  | { type: 'stage'; stage: string; status: 'running' | 'done' | 'warn'; detail: string; ms?: number }
  | { type: 'log'; message: string }
  | { type: 'complete'; plan: AccountPlan }
  | { type: 'error'; message: string };
