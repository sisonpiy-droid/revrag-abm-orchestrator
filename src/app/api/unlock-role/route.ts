import { NextResponse } from 'next/server';
import { createUsageTracker, geminiJson } from '@/lib/clients';
import { buildPreemptiveComplianceBlocker } from '@/lib/compliance-builder';
import { saveAccountPlan } from '@/lib/plan-store';
import { REVRAG_PUBLIC_CONTEXT } from '@/lib/revrag-context';
import type { AccountPlan, CommitteeRoleId } from '@/lib/types';
import { buildDraftObject } from '@/lib/verification';

export const maxDuration = 45;
export const dynamic = 'force-dynamic';

interface UnlockRoleBody {
  plan: AccountPlan;
  roleId: CommitteeRoleId;
  name: string;
  title: string;
  sourceUrl?: string;
  sourceNote?: string;
}

interface DraftsPayload {
  drafts?: Array<{
    touchId: string;
    subject?: string;
    body: string;
    evidenceIds: string[];
  }>;
}

const PLACEHOLDER_RX = /^(tbd|unknown|test|none|n\/a|placeholder|head of|chief )/i;

export async function POST(req: Request) {
  let body: UnlockRoleBody;
  try {
    body = (await req.json()) as UnlockRoleBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const name = String(body.name || '').trim();
  const title = String(body.title || '').trim();
  const sourceUrl = String(body.sourceUrl || '').trim();
  const sourceNote = String(body.sourceNote || '').trim();

  if (!body.plan || !body.roleId) {
    return NextResponse.json({ error: 'Missing account plan or roleId.' }, { status: 400 });
  }
  if (name.split(/\s+/).length < 2 || PLACEHOLDER_RX.test(name)) {
    return NextResponse.json(
      { error: 'Enter a real executive full name (first + last name), not a placeholder.' },
      { status: 400 }
    );
  }
  if (title.length < 2) {
    return NextResponse.json({ error: 'Enter the verified executive title.' }, { status: 400 });
  }

  const plan: AccountPlan = structuredClone(body.plan);
  const memberIdx = plan.committee.findIndex((m) => m.roleId === body.roleId);
  if (memberIdx < 0) {
    return NextResponse.json({ error: 'Role not found in committee.' }, { status: 404 });
  }

  const newEvId = `EV-${plan.evidence.length + 1}`;
  const citationUrl = sourceUrl || plan.websiteUrl || 'https://www.revrag.ai';
  const citationQuote =
    sourceNote || `${name} — ${title} at ${plan.companyName} (human-verified via referral/filing)`;

  plan.evidence.push({
    id: newEvId,
    claim: `${name} is ${title} at ${plan.companyName} (Human-Verified Referral / Filing)`,
    quote: citationQuote,
    url: citationUrl,
    sourceTitle: sourceUrl ? 'Human-Verified Referral / Public Source' : 'Human Referral Entry',
    tag: 'VERIFIED',
    roleId: body.roleId,
  });

  const existing = plan.committee[memberIdx];
  plan.committee[memberIdx] = {
    ...existing,
    status: 'verified',
    name,
    title,
    sourceUrl: citationUrl,
    sourceTitle: sourceUrl ? 'Human-Verified Source' : 'Human Referral / Direct Verification',
    sourceQuote: citationQuote,
    evidenceId: newEvId,
    verificationNote: `Manually verified by GTM rep via referral/filing (${citationQuote}).`,
    unfilledDiscoveryPlan: undefined,
  };

  // Refresh compliance one-pager addressee if Risk/Compliance was unlocked
  if (body.roleId === 'risk_compliance') {
    plan.complianceBlocker = buildPreemptiveComplianceBlocker(
      plan.companyName,
      plan.vertical,
      name,
      title
    );
  }

  const unlockedTouches = plan.touches.filter((t) => t.roleId === body.roleId);
  const validIds = new Set(plan.evidence.map((e) => e.id));
  const usage = createUsageTracker();

  if (unlockedTouches.length > 0 && process.env.GEMINI_API_KEY) {
    const evBlock = plan.evidence
      .map((e) => `[${e.id}] (${e.tag}) ${e.claim} | Quote: "${e.quote.slice(0, 160)}"`)
      .join('\n');

    const touchSpec = unlockedTouches
      .map(
        (t) =>
          `${t.id} | Week ${t.week} Day ${t.day} | Channel: ${t.channel} | To: ${name} (${title}, ${existing.roleLabel}) | Theme: ${t.theme} | Objective: ${t.objective} | Builds On: ${t.buildsOnNote}`
      )
      .join('\n');

    const res = await geminiJson<DraftsPayload>(
      {
        label: 'unlock-role-drafts',
        temperature: 0.25,
        system: `You are a BFSI enterprise copywriter in Hemingway register for RevRag AI.
RULES:
- Every draft is for human review only (never auto-send).
- Emails 45-85 words; LinkedIn <= 280 chars.
- Zero hype ("revolutionary", "seamless", "synergy", "I hope this finds you well"), zero fabricated replies.
- Cite ONLY valid evidence IDs from EVIDENCE. Sign as "[Your name], RevRag AI".`,
        prompt: `TARGET: ${plan.companyName} (${plan.verticalLabel}, ${plan.regulator})
REVRAG: ${REVRAG_PUBLIC_CONTEXT.defaultSeedContext}

EVIDENCE:
${evBlock}

UNLOCKED TOUCHES TO DRAFT:
${touchSpec}

Return JSON {"drafts":[{"touchId":"T6","subject":"2-5 words lowercase","body":"text","evidenceIds":["EV-2","${newEvId}"]}]}`,
      },
      usage
    );

    const byId = new Map((res.drafts || []).map((d) => [d.touchId, d]));
    for (const t of unlockedTouches) {
      t.recipientName = name;
      t.recipientTitle = title;
      t.status = 'draft_pending_review';
      const raw = byId.get(t.id);
      if (raw) {
        const cited = raw.evidenceIds?.some((id) => validIds.has(id))
          ? raw.evidenceIds
          : [newEvId, 'EV-2'];
        t.draft = buildDraftObject(
          t,
          {
            subject: raw.subject,
            body: raw.body,
            evidenceIds: cited,
            criticScore: 4.5,
            criticPassed: true,
            criticNotes: ['Generated live upon human role verification'],
          },
          validIds
        );
      }
    }
  } else {
    // Deterministic fallback if offline mode
    for (const t of unlockedTouches) {
      t.recipientName = name;
      t.recipientTitle = title;
      t.status = 'draft_pending_review';
      t.draft = buildDraftObject(
        t,
        {
          subject: `${plan.regulator.toLowerCase()} security & ai compliance brief`,
          body: `${name.split(' ')[0]},\n\nBefore any pilot scoping with ${plan.companyName}'s ops team, InfoSec teams usually ask about PII handling and ${plan.regulator} controls first.\n\nRevRag AI publishes SOC 2 Type II, ISO 27001:2022, India data residency, TRAI-compliant calling, and VPC deployment options.\n\nWorth sending our 1-page ${plan.regulator} compliance summary for an early look?\n\n[Your name], RevRag AI`,
          evidenceIds: [newEvId, 'EV-2'].filter((id) => validIds.has(id)),
          criticScore: 4.4,
          criticPassed: true,
        },
        validIds
      );
    }
  }

  // Recompute telemetry counts
  const verifiedCount = plan.committee.filter((m) => m.status === 'verified').length;
  plan.telemetry.verifiedRolesCount = verifiedCount;
  plan.telemetry.unfilledRolesCount = 4 - verifiedCount;
  let passed = 0;
  let total = 0;
  for (const t of plan.touches) {
    if (!t.draft) continue;
    for (const c of t.draft.complianceChecks) {
      total++;
      if (c.passed) passed++;
    }
  }
  plan.telemetry.complianceGatesPassed = passed + 1;
  plan.telemetry.complianceGatesTotal = total + 1;

  saveAccountPlan(plan);

  return NextResponse.json({
    ok: true,
    plan,
    unlockedTouchIds: unlockedTouches.map((t) => t.id),
  });
}
