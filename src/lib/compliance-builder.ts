import { REVRAG_PUBLIC_CONTEXT, VERTICAL_CONFIG } from './revrag-context';
import type { BfsiVertical, ComplianceBlocker, ComplianceControlRow } from './types';

export function buildPreemptiveComplianceBlocker(
  companyName: string,
  vertical: BfsiVertical,
  riskStakeholderName: string | null,
  riskStakeholderTitle: string | null
): ComplianceBlocker {
  const cfg = VERTICAL_CONFIG[vertical];

  const baseControls: ComplianceControlRow[] = [
    {
      concern: 'Information Security Certifications',
      revragPosture: 'SOC 2 Type II and ISO/IEC 27001:2022 controls, plus annual VAPT and RBAC + MFA.',
      epistemicTag: 'CLAIM',
      source: 'https://www.revrag.ai',
    },
    {
      concern: 'India Data Residency & DPDP Act Alignment',
      revragPosture:
        'DPDPA-compliant India hosting and customer-VPC deployment option so borrower/customer data stays inside approved boundaries.',
      epistemicTag: 'CLAIM',
      source: 'https://www.revrag.ai/ai-agents/omnichannel-agents',
    },
    {
      concern: 'PII Protection inside In-App SDK',
      revragPosture:
        'PII-masking observers at the SDK layer with AES-256 encryption at rest and TLS 1.2/1.3 in transit; sensitive fields (OTP, CVV, Aadhaar/PAN inputs) excluded from model prompts.',
      epistemicTag: 'CLAIM',
      source: 'https://www.revrag.ai',
    },
    {
      concern: 'Outbound Voice & WhatsApp Consent (TRAI / DND)',
      revragPosture:
        'TRAI-compliant outbound calling infrastructure and Official WhatsApp Business API; calling restricted to consented journeys and permitted BFSI calling windows.',
      epistemicTag: 'CLAIM',
      source: 'https://www.revrag.ai/ai-agents/omnichannel-agents',
    },
  ];

  const verticalControl: ComplianceControlRow =
    vertical === 'insurance'
      ? {
          concern: 'IRDAI Anti-Mis-Selling & Mandatory Call Audit',
          revragPosture:
            'Deterministic policy-guardrail prompts with zero unauthorized benefit promises; full call transcript + recording archival exportable to insurer compliance vault (confirm exact retention years with RevRag Solutions Architecture).',
          epistemicTag: 'TODO-CONFIRM',
          source: 'RevRag SA confirmation required before pilot sign-off',
        }
      : vertical === 'wealth_broking'
        ? {
            concern: 'SEBI Advisory vs Execution Guardrail',
            revragPosture:
              'Strict non-advisory guardrail restricting the In-App Co-Pilot to KYC, onboarding, and factual product workflows without stock/scheme recommendations; full interaction audit trail (confirm SEBI CSCRF log format with RevRag SA).',
            epistemicTag: 'TODO-CONFIRM',
            source: 'RevRag SA confirmation required before pilot sign-off',
          }
        : vertical === 'credit_cards'
          ? {
              concern: 'PCI-DSS Cardholder Data Scope Isolation',
              revragPosture:
                'SDK observer masks card PAN, CVV, PIN, and OTP view containers client-side so RevRag stays outside PCI-DSS CDE scope (confirm formal Attestation of Non-Storage during InfoSec review).',
              epistemicTag: 'TODO-CONFIRM',
              source: 'RevRag InfoSec confirmation required',
            }
          : {
              concern: `${cfg.regulator} Outsourcing, Fair Practices & LLM Zero-Retention`,
              revragPosture:
                'Zero customer-data training on third-party foundation models, deterministic escalation to human agents on grievance/dispute intents, and complete audit logs (confirm signed Data Processing Addendum & VPC region SLA with RevRag SA).',
              epistemicTag: 'TODO-CONFIRM',
              source: 'RevRag InfoSec / DPA confirmation required',
            };

  const addressedTo = riskStakeholderName
    ? `${riskStakeholderName}${riskStakeholderTitle ? ` (${riskStakeholderTitle})` : ''}`
    : `${companyName} CISO / Chief Compliance Officer`;

  return {
    severity: 'high',
    regulator: cfg.regulator,
    blockerTitle: cfg.blockerTitle,
    whyTheyBlock: cfg.whyTheyBlock,
    preemptiveMoveTitle: `Send ${cfg.regulator}-Aligned RevRag Security & Governance One-Pager (Pre-Contract)`,
    sendTiming: 'Week 3, Day 15 — proactively before any commercial proposal or procurement gate opens',
    onePager: {
      title: `RevRag AI × ${companyName}: Pre-Pilot Security, Privacy & ${cfg.regulator} Governance Brief`,
      subtitle: `Prepared for ${addressedTo} · Pre-emptive Risk & InfoSec Review Artifact`,
      targetAccount: companyName,
      regulatorFramework: cfg.regulatorFramework,
      executiveSummary: `BFSI AI pilots stall when Risk and InfoSec are looped in after commercial scoping. This brief outlines how RevRag AI's In-App Co-Pilot SDK and Omnichannel Voice/WhatsApp platform operate inside ${companyName}'s ${cfg.regulator} compliance boundaries—prior to any production data integration or contract discussion.`,
      controlMatrix: [...baseControls, verticalControl],
      deploymentChecklist: [
        'Phase 0 (Sandbox / Synthetic Data Only): Demo in-app co-pilot and voice scripts on non-PII synthetic journeys—zero production borrower/customer PII touched.',
        `Phase 1 (Scoped Pilot + InfoSec Sign-off): Share RevRag SOC 2 Type II / ISO 27001:2022 certificates, SDK security review pack, and ${cfg.regulator}-aligned DPA with ${companyName}'s InfoSec team.`,
        'Phase 2 (Human-in-the-Loop Guardrails): Mandatory AI disclosure line on outbound voice calls, hard stop on sensitive inputs (OTP/PAN/Aadhaar), and instant human escalation on opt-out or grievance intent.',
        'Phase 3 (VPC / Data-Residency Verification): Confirm India-region data residency and log retention period before expanding beyond initial pilot cohort.',
      ],
      humanReviewDisclaimer: `DRAFT FOR HUMAN REVIEW — Items tagged CLAIM reflect public disclosures on ${REVRAG_PUBLIC_CONTEXT.website}; items tagged TODO-CONFIRM must be verified with RevRag Security/Legal before external sharing.`,
    },
  };
}
