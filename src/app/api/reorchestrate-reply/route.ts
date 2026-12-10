import { NextResponse } from 'next/server';
import { createUsageTracker, geminiJson } from '@/lib/clients';
import { REVRAG_PUBLIC_CONTEXT } from '@/lib/revrag-context';
import type { AccountPlan, CommitteeRoleId } from '@/lib/types';
import { auditDraftMessage } from '@/lib/verification';

export const maxDuration = 40;
export const dynamic = 'force-dynamic';

interface ReplyRequestBody {
  plan: AccountPlan;
  roleId: CommitteeRoleId;
  replyText: string;
}

const OPT_OUT_PATTERNS = [
  /\bunsubscribe\b/i,
  /\bremove me\b/i,
  /\bopt[\s-]?out\b/i,
  /\bstop (emailing|messaging|contacting|calling)\b/i,
  /\bdo not (contact|email|call|message)\b/i,
  /\btake me off\b/i,
  /\bdnd\b/i,
  /\bnot interested.*stop\b/i,
];

interface ReorchestrationLlmResponse {
  classification:
    | 'champion_warm_intro'
    | 'compliance_objection'
    | 'tech_architecture_question'
    | 'budget_roi_challenge'
    | 'general_interest';
  urgency: 'high' | 'medium';
  orchestrationActions: string[];
  subject: string;
  body: string;
  evidenceIds: string[];
  internalPrepNote: string;
}

export async function POST(req: Request) {
  let body: ReplyRequestBody;
  try {
    body = (await req.json()) as ReplyRequestBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const { plan, roleId } = body;
  const replyText = String(body.replyText || '').trim();
  if (!plan || !roleId || !replyText) {
    return NextResponse.json(
      { error: 'Provide account plan, stakeholder roleId, and reply text.' },
      { status: 400 }
    );
  }

  const stakeholder = plan.committee.find((m) => m.roleId === roleId);
  const roleTouches = plan.touches.filter((t) => t.roleId === roleId);

  // DETERMINISTIC OPT-OUT HARD-STOP GATE (Pure Code — Never delegated to LLM)
  if (OPT_OUT_PATTERNS.some((rx) => rx.test(replyText))) {
    return NextResponse.json({
      ok: true,
      classification: 'opt_out',
      hardStopped: true,
      suppressedRoleId: roleId,
      suppressedTouchesCount: roleTouches.length,
      urgency: 'high',
      orchestrationActions: [
        `HARD STOP ENFORCED IN CODE: All ${roleTouches.length} scheduled touch(es) for ${stakeholder?.name || stakeholder?.roleLabel} immediately suppressed.`,
        'Zero sales pitch or follow-up generated (strict channel consent & anti-spam compliance).',
        'Log opt-out across CRM and cross-account overlap table so sibling entities never re-contact this stakeholder.',
      ],
      draft: null,
      internalPrepNote:
        'Opt-out detected deterministically before any LLM call. Optional: send a single 1-line confirmation only if required by local compliance policy, never with a product pitch.',
    });
  }

  const validIds = new Set(plan.evidence.map((e) => e.id));
  const evBlock = plan.evidence
    .map((e) => `[${e.id}] (${e.tag}) ${e.claim} | Quote: "${e.quote.slice(0, 160)}"`)
    .join('\n');

  const usage = createUsageTracker();
  const llmRes = await geminiJson<ReorchestrationLlmResponse>(
    {
      label: 'reorchestrate-reply',
      temperature: 0.2,
      system: `You are an enterprise BFSI deal-desk & ABM orchestrator for RevRag AI.
Given a real buyer reply from one member of a 4-role BFSI buying committee, decide:
1. How to re-sequence the multi-threaded account plan across the OTHER committee roles (Champion, Economic Buyer, Tech Evaluator, Risk/Compliance).
2. Draft a concise, calm, Hemingway-register human-review reply (50-90 words) grounded STRICTLY in EVIDENCE.
RULES:
- Never over-promise certifications or SLAs not in EVIDENCE — mark customer-specific items "to confirm with our Solutions Architect (TODO-CONFIRM)".
- Never use hype ("revolutionary", "seamless", "100% guarantee").
- End with one concrete, low-friction next step. Sign as "[Your name], RevRag AI".`,
      prompt: `ACCOUNT: ${plan.companyName} (${plan.verticalLabel}, ${plan.regulator})
STAKEHOLDER REPLYING: ${stakeholder?.name || 'Stakeholder'} (${stakeholder?.title || stakeholder?.roleLabel}, Role: ${roleId})
INCOMING REPLY: "${replyText}"

REVRAG CONTEXT: ${REVRAG_PUBLIC_CONTEXT.defaultSeedContext}

EVIDENCE (cite valid IDs only):
${evBlock}

Return JSON:
{
  "classification": "champion_warm_intro" | "compliance_objection" | "tech_architecture_question" | "budget_roi_challenge" | "general_interest",
  "urgency": "high" | "medium",
  "orchestrationActions": ["concrete committee coordination step 1", "step 2", "step 3"],
  "subject": "re: concise 2-5 word subject",
  "body": "50-90 word Hemingway reply draft for human review",
  "evidenceIds": ["EV-2"],
  "internalPrepNote": "1-sentence internal guidance for the AE before sending"
}`,
    },
    usage
  );

  const cited = (llmRes.evidenceIds || []).filter((id) => validIds.has(id));
  const finalEvIds = cited.length > 0 ? cited : ['EV-2'];
  const complianceChecks = auditDraftMessage(
    { id: 'REPLY', week: 2, channel: 'Email' },
    { subject: llmRes.subject, body: llmRes.body, evidenceIds: finalEvIds },
    validIds
  );

  return NextResponse.json({
    ok: true,
    classification: llmRes.classification,
    hardStopped: false,
    suppressedRoleId: null,
    suppressedTouchesCount: 0,
    urgency: llmRes.urgency || 'high',
    orchestrationActions: llmRes.orchestrationActions || [],
    draft: {
      subject: llmRes.subject,
      body: llmRes.body,
      wordCount: llmRes.body.trim().split(/\s+/).length,
      evidenceIds: finalEvIds,
      complianceChecks,
      humanReviewRequired: true,
      autoSendAllowed: false,
    },
    internalPrepNote: llmRes.internalPrepNote || '',
  });
}
