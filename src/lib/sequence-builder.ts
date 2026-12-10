import { COMMITTEE_ROLES, VERTICAL_CONFIG } from './revrag-context';
import type {
  BfsiVertical,
  CommitteeRoleId,
  SequenceTouch,
  StakeholderProfile,
  TouchChannel,
} from './types';

interface TouchTemplate {
  id: string;
  week: 1 | 2 | 3 | 4;
  day: number;
  roleId: CommitteeRoleId;
  channel: TouchChannel;
  theme: string;
  objective: string;
  dependsOn: string[];
  buildsOnNote: string;
  triggerRule: string;
  isPreemptiveRiskMove?: boolean;
}

export function buildCoordinatedSequence(
  companyName: string,
  vertical: BfsiVertical,
  committee: StakeholderProfile[]
): SequenceTouch[] {
  const cfg = VERTICAL_CONFIG[vertical];
  const byRole = new Map(committee.map((m) => [m.roleId, m]));

  const champ = byRole.get('champion');
  const eb = byRole.get('economic_buyer');
  const tech = byRole.get('technical_evaluator');
  const risk = byRole.get('risk_compliance');

  const champLabel = champ?.name || 'the Ops / Customer Experience team';

  const templates: TouchTemplate[] = [
    {
      id: 'T1',
      week: 1,
      day: 1,
      roleId: 'champion',
      channel: 'LinkedIn',
      theme: 'Problem-First Warm Open',
      objective: `Open a peer-level conversation on ${cfg.typicalDropoffHook} without pitching RevRag.`,
      dependsOn: [],
      buildsOnNote: 'Anchor touch — establishes the operational drop-off problem with the daily owner before approaching budget or IT.',
      triggerRule: 'Day 1 manual LinkedIn connection note (max 300 chars, zero pitch links).',
    },
    {
      id: 'T2',
      week: 1,
      day: 3,
      roleId: 'champion',
      channel: 'Email',
      theme: 'Friction Observation & Teardown Offer',
      objective: `3-beat Hemingway email citing a real ${companyName} public/app-journey signal and asking one low-friction question.`,
      dependsOn: ['T1'],
      buildsOnNote: 'Follows T1 by 48h; translates the LinkedIn problem theme into one concrete onboarding/call-centre recovery hypothesis.',
      triggerRule: 'Send Day 3 if no LinkedIn reply; zero links in email #1 for deliverability.',
    },
    {
      id: 'T3',
      week: 2,
      day: 8,
      roleId: 'economic_buyer',
      channel: 'Email',
      theme: 'ROI & Conversion Economics Note',
      objective: `Frame abandoned-journey recovery and call-centre capacity expansion in P&L/conversion terms for ${companyName}'s executive sponsor.`,
      dependsOn: ['T1', 'T2'],
      buildsOnNote: `Builds on Week 1 Champion outreach (${champLabel}) by elevating the operational drop-off hypothesis to unit economics — never claiming a reply unless confirmed.`,
      triggerRule: 'Send Week 2 Day 8; reference peer BFSI benchmark tagged as RevRag case study.',
    },
    {
      id: 'T4',
      week: 2,
      day: 10,
      roleId: 'economic_buyer',
      channel: 'LinkedIn',
      theme: 'Light Executive Connection',
      objective: 'Short executive touch reinforcing visibility alongside T3 without repeating the pitch.',
      dependsOn: ['T3'],
      buildsOnNote: 'Pairs with T3 email 48h later to increase executive recognition without spamming.',
      triggerRule: 'Send Day 10 only if Economic Buyer has not opted out.',
    },
    {
      id: 'T5',
      week: 2,
      day: 11,
      roleId: 'technical_evaluator',
      channel: 'Shared Content',
      theme: 'Non-Sales SDK & Architecture Brief',
      objective: 'Share concise Web/iOS/Android SDK footprint, latency, PII-masking observer architecture, and VPC option so IT sees zero core-system risk.',
      dependsOn: ['T2'],
      buildsOnNote: 'Pre-arms the Technical Evaluator with architecture answers before the Champion or Economic Buyer asks IT "how hard is integration?"',
      triggerRule: 'Send Week 2 Day 11 via email/LinkedIn DM with opt-in architecture brief.',
    },
    {
      id: 'T6',
      week: 3,
      day: 15,
      roleId: 'risk_compliance',
      channel: 'Compliance One-Pager',
      theme: `Pre-Emptive ${cfg.regulator} & InfoSec Pack`,
      objective: `Proactively disarm the #1 deal blocker (${cfg.regulator}, DPDP India residency, TRAI calling consent, SOC 2/ISO 27001, PII masking) BEFORE any commercial talk starts.`,
      dependsOn: ['T3', 'T5'],
      buildsOnNote: 'Pre-emptive Stretch Move: removes the 3-6 month BFSI security-review bottleneck before procurement is even triggered.',
      triggerRule: 'Send Week 3 Day 15 with the regulator-tailored Compliance One-Pager attached after human review.',
      isPreemptiveRiskMove: true,
    },
    {
      id: 'T7',
      week: 3,
      day: 18,
      roleId: 'champion',
      channel: 'Shared Content',
      theme: 'Worked BFSI Peer Teardown',
      objective: `Send a 1-page worked recovery walkthrough (how an in-app co-pilot + voice follow-up resolves ${cfg.defaultUseCase}) that the Champion can forward internally.`,
      dependsOn: ['T2', 'T6'],
      buildsOnNote: 'Equips the Champion with internal selling ammo right after Tech (T5) and Risk (T6) have received their respective guardrails.',
      triggerRule: 'Send Week 3 Day 18 (15-day gap from T2 email — respects anti-spam cadence).',
    },
    {
      id: 'T8',
      week: 4,
      day: 22,
      roleId: 'champion',
      channel: 'Event / Demo Invite',
      theme: 'Committee Live Teardown Invite',
      objective: `Invite the Champion (plus optional Tech & Compliance peers) to a 25-minute live walkthrough of a sandboxed ${companyName}-style journey.`,
      dependsOn: ['T5', 'T6', 'T7'],
      buildsOnNote: 'Brings Ops, IT, and Risk into one low-risk synthetic-data walkthrough — zero production PII needed.',
      triggerRule: 'Send Week 4 Day 22; include clear opt-out line and optional peer-invite wording.',
    },
    {
      id: 'T9',
      week: 4,
      day: 25,
      roleId: 'economic_buyer',
      channel: 'Email',
      theme: 'Executive Pilot Scope Recap',
      objective: 'Concise closing note summarizing the operational problem, pre-shared architecture & compliance brief, and proposing a bounded 30-day pilot conversation.',
      dependsOn: ['T3', 'T6', 'T8'],
      buildsOnNote: 'Synthesizes all 4 buying-committee threads (Ops pain + Tech architecture + Pre-cleared Compliance + Executive ROI) into one clean next step.',
      triggerRule: 'Send Week 4 Day 25 (17-day gap from T3 email); final touch in the 4-week play.',
    },
  ];

  // Ensure canonical role labels are attached cleanly
  const roleMap = new Map(COMMITTEE_ROLES.map((r) => [r.id, r]));

  return templates.map((t) => {
    const member = byRole.get(t.roleId);
    const verified = member?.status === 'verified' && Boolean(member.name);
    const roleDef = roleMap.get(t.roleId);
    return {
      ...t,
      recipientName: verified ? member!.name : null,
      recipientTitle: verified
        ? member!.title
        : `UNFILLED (${roleDef?.label || t.roleId}) — Find before sending`,
      status: verified ? 'draft_pending_review' : 'blocked_unfilled_role',
      draft: null,
    };
  });
}

export const CHANNEL_CONSENT_RULES = [
  {
    channel: 'Email (B2B Cold & Follow-up)',
    rule: 'Human review required on every draft. Max 3 emails per stakeholder across 4 weeks, >=48h spacing, zero links in Email #1, explicit opt-out respected immediately.',
    enforcedByCode: 'auditDraftMessage() + auditSequenceCadence() + autoSendAllowed: false',
  },
  {
    channel: 'LinkedIn (Manual Executive Networking)',
    rule: 'Zero LinkedIn automation or bot sending. Connection notes capped under 340 characters, plain language, zero sales pitch in first note.',
    enforcedByCode: 'LinkedIn char-limit gate + manual Copy-for-Send workflow only',
  },
  {
    channel: 'BFSI Voice / WhatsApp (Product Scope)',
    rule: 'Never place unsolicited calls to prospects without consent. Compliance One-Pager explicitly addresses TRAI TCCCPR, DND scrubbing, RBI calling hours (8 AM-7 PM), and DPDP Act.',
    enforcedByCode: 'buildPreemptiveComplianceBlocker() + TODO-CONFIRM tags on unverified SLAs',
  },
  {
    channel: 'Anti-Hallucination & Epistemic Integrity',
    rule: 'Never invent stakeholder names, titles, or reply events. All inferred priorities explicitly labeled "Likely, based on role and public activity".',
    enforcedByCode: 'verifyCandidateStakeholder() literal quote check + banned fake-reply guard',
  },
];
