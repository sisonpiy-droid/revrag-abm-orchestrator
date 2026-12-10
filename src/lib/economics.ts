import type {
  AccountPlan,
  BfsiVertical,
  CrossAccountOverlap,
  EpistemicTag,
} from './types';

export interface CommitteeReadinessBreakdown {
  label: string;
  score: number;
  max: number;
  detail: string;
}

export interface CommitteeReadinessResult {
  score: number;
  grade: 'Pilot-Ready' | 'Active Play' | 'Needs Discovery';
  breakdown: CommitteeReadinessBreakdown[];
}

export function computeCommitteeReadiness(
  plan: AccountPlan,
  approvedTouchIds: Set<string>,
  activeOverlapCount: number
): CommitteeReadinessResult {
  const verifiedRoles = plan.committee.filter((m) => m.status === 'verified').length;
  const roleScore = verifiedRoles * 10; // max 40

  const signalCount = plan.committee.reduce((sum, m) => sum + (m.publicSignals?.length || 0), 0);
  const signalScore = Math.min(20, verifiedRoles * 3 + signalCount * 4); // max 20

  const hasRiskOnePager = Boolean(plan.complianceBlocker?.onePager?.controlMatrix?.length);
  const riskTouchActive = plan.touches.some(
    (t) => t.isPreemptiveRiskMove && t.status !== 'blocked_unfilled_role'
  );
  const complianceScore = (hasRiskOnePager ? 12 : 0) + (riskTouchActive ? 8 : 0); // max 20

  const draftedTouches = plan.touches.filter((t) => Boolean(t.draft));
  const approvedCount = draftedTouches.filter((t) => approvedTouchIds.has(t.id)).length;
  const reviewRatio = draftedTouches.length ? approvedCount / draftedTouches.length : 0;
  const gatesRatio = plan.telemetry.complianceGatesTotal
    ? plan.telemetry.complianceGatesPassed / plan.telemetry.complianceGatesTotal
    : 1;
  const executionScore = Math.min(
    20,
    Math.round(gatesRatio * 12 + reviewRatio * 8)
  ); // max 20

  const score = Math.min(100, roleScore + signalScore + complianceScore + executionScore);
  const grade =
    score >= 80 ? 'Pilot-Ready' : score >= 60 ? 'Active Play' : 'Needs Discovery';

  return {
    score,
    grade,
    breakdown: [
      {
        label: 'Verified Committee Coverage',
        score: roleScore,
        max: 40,
        detail: `${verifiedRoles}/4 BFSI roles quote-verified (never invented)`,
      },
      {
        label: 'Public Signal Grounding',
        score: signalScore,
        max: 20,
        detail: `${signalCount} verified press/filing signals attached`,
      },
      {
        label: 'Pre-Emptive Risk Disarming',
        score: complianceScore,
        max: 20,
        detail: riskTouchActive
          ? `${plan.regulator} One-Pager scheduled Week 3 pre-contract`
          : `${plan.regulator} One-Pager ready (unblock Risk role to schedule)`,
      },
      {
        label: 'Draft Compliance & Human Review',
        score: executionScore,
        max: 20,
        detail: `${plan.telemetry.complianceGatesPassed}/${plan.telemetry.complianceGatesTotal} code gates · ${approvedCount}/${draftedTouches.length} approved${
          activeOverlapCount > 0 ? ` · ${activeOverlapCount} overlap(s) flagged` : ''
        }`,
      },
    ],
  };
}

export interface PilotRoiInputs {
  monthlyDropoffs: number;
  recoveryLiftPct: number;
  marginPerCustomerInr: number;
  monthlyPilotCostInr: number;
}

export interface PilotScenarioRow {
  label: string;
  recoveryLiftPct: number;
  recoveredCustomers: number;
  monthlyRevenueInr: number;
  netMonthlyGainInr: number;
  roiMultiple: number;
  tag: EpistemicTag;
}

export interface PilotRoiResult {
  inputs: PilotRoiInputs;
  recoveredPerMonth: number;
  monthlyRevenueInr: number;
  netMonthlyGainInr: number;
  roiMultiple: number;
  breakEvenCustomers: number;
  breakEvenRecoveryPct: number;
  paybackDays: number | null;
  scenarios: PilotScenarioRow[];
  pilotThresholds: {
    killBelowPct: number;
    passAtPct: number;
    scaleAbovePct: number;
  };
}

export const VERTICAL_DEFAULT_ROI: Record<
  BfsiVertical,
  {
    inputs: PilotRoiInputs;
    unitLabel: string;
    marginRationale: string;
  }
> = {
  lending_nbfc: {
    inputs: {
      monthlyDropoffs: 12000,
      recoveryLiftPct: 8,
      marginPerCustomerInr: 1800,
      monthlyPilotCostInr: 350000,
    },
    unitLabel: 'abandoned loan / KYC applications per month',
    marginRationale: 'Estimated contribution margin per disbursed retail loan (ASSUMPTION)',
  },
  banking: {
    inputs: {
      monthlyDropoffs: 18000,
      recoveryLiftPct: 7,
      marginPerCustomerInr: 1400,
      monthlyPilotCostInr: 450000,
    },
    unitLabel: 'abandoned digital account / FD journeys per month',
    marginRationale: 'Estimated first-year margin per funded account (ASSUMPTION)',
  },
  insurance: {
    inputs: {
      monthlyDropoffs: 9000,
      recoveryLiftPct: 9,
      marginPerCustomerInr: 2200,
      monthlyPilotCostInr: 350000,
    },
    unitLabel: 'lapsed renewals & abandoned policy quotes per month',
    marginRationale: 'Estimated net commission/margin per recovered policy (ASSUMPTION)',
  },
  wealth_broking: {
    inputs: {
      monthlyDropoffs: 10000,
      recoveryLiftPct: 10,
      marginPerCustomerInr: 1500,
      monthlyPilotCostInr: 300000,
    },
    unitLabel: 'stalled Demat KYC & first-order activations per month',
    marginRationale: 'Estimated first-year brokerage/AUM margin per activated client (ASSUMPTION)',
  },
  credit_cards: {
    inputs: {
      monthlyDropoffs: 15000,
      recoveryLiftPct: 8,
      marginPerCustomerInr: 2000,
      monthlyPilotCostInr: 400000,
    },
    unitLabel: 'incomplete V-KYC applications & inactive 30-day cards per month',
    marginRationale: 'Estimated interchange + fee margin per active cardholder (ASSUMPTION)',
  },
  fintech_payments: {
    inputs: {
      monthlyDropoffs: 25000,
      recoveryLiftPct: 6,
      marginPerCustomerInr: 900,
      monthlyPilotCostInr: 350000,
    },
    unitLabel: 'dropped cross-sell / mandate journeys per month',
    marginRationale: 'Estimated net margin per converted cross-sell user (ASSUMPTION)',
  },
};

export function computePilotRoiModel(raw: PilotRoiInputs): PilotRoiResult {
  const monthlyDropoffs = Math.max(100, Math.round(Number(raw.monthlyDropoffs) || 1000));
  const recoveryLiftPct = Math.max(0, Math.min(60, Number(raw.recoveryLiftPct) || 0));
  const marginPerCustomerInr = Math.max(100, Math.round(Number(raw.marginPerCustomerInr) || 1000));
  const monthlyPilotCostInr = Math.max(25000, Math.round(Number(raw.monthlyPilotCostInr) || 300000));

  const calc = (pct: number) => {
    const recovered = Math.round((monthlyDropoffs * pct) / 100);
    const rev = recovered * marginPerCustomerInr;
    const net = rev - monthlyPilotCostInr;
    const roi = monthlyPilotCostInr > 0 ? Number((rev / monthlyPilotCostInr).toFixed(2)) : 0;
    return { recovered, rev, net, roi };
  };

  const base = calc(recoveryLiftPct);
  const breakEvenCustomers = Math.ceil(monthlyPilotCostInr / marginPerCustomerInr);
  const breakEvenRecoveryPct = Number(((breakEvenCustomers / monthlyDropoffs) * 100).toFixed(2));
  const paybackDays = base.rev > 0 ? Math.max(1, Math.round((monthlyPilotCostInr / base.rev) * 30)) : null;

  const consPct = Number(Math.max(0.5, recoveryLiftPct * 0.5).toFixed(1));
  const stretchPct = Number(Math.min(45, recoveryLiftPct * 1.6).toFixed(1));
  const cons = calc(consPct);
  const stretch = calc(stretchPct);

  return {
    inputs: {
      monthlyDropoffs,
      recoveryLiftPct,
      marginPerCustomerInr,
      monthlyPilotCostInr,
    },
    recoveredPerMonth: base.recovered,
    monthlyRevenueInr: base.rev,
    netMonthlyGainInr: base.net,
    roiMultiple: base.roi,
    breakEvenCustomers,
    breakEvenRecoveryPct,
    paybackDays,
    scenarios: [
      {
        label: 'Zero-Lift Stress Test',
        recoveryLiftPct: 0,
        recoveredCustomers: 0,
        monthlyRevenueInr: 0,
        netMonthlyGainInr: -monthlyPilotCostInr,
        roiMultiple: 0,
        tag: 'ASSUMPTION',
      },
      {
        label: 'Conservative (0.5×)',
        recoveryLiftPct: consPct,
        recoveredCustomers: cons.recovered,
        monthlyRevenueInr: cons.rev,
        netMonthlyGainInr: cons.net,
        roiMultiple: cons.roi,
        tag: 'ASSUMPTION',
      },
      {
        label: 'Base Pilot Target (1.0×)',
        recoveryLiftPct,
        recoveredCustomers: base.recovered,
        monthlyRevenueInr: base.rev,
        netMonthlyGainInr: base.net,
        roiMultiple: base.roi,
        tag: 'ASSUMPTION',
      },
      {
        label: 'Stretch Upside (1.6×)',
        recoveryLiftPct: stretchPct,
        recoveredCustomers: stretch.recovered,
        monthlyRevenueInr: stretch.rev,
        netMonthlyGainInr: stretch.net,
        roiMultiple: stretch.roi,
        tag: 'ASSUMPTION',
      },
    ],
    pilotThresholds: {
      killBelowPct: Number(Math.max(breakEvenRecoveryPct, 0.5).toFixed(2)),
      passAtPct: Number(Math.max(breakEvenRecoveryPct * 2, consPct).toFixed(2)),
      scaleAbovePct: Number(Math.max(recoveryLiftPct, breakEvenRecoveryPct * 3).toFixed(2)),
    },
  };
}

export function formatInrCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  return `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`;
}

function escapeHtml(s: string | null | undefined): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function generateStandaloneHtmlBrief(
  plan: AccountPlan,
  overlaps: CrossAccountOverlap[],
  approvedIds: Set<string>,
  editedDrafts: Record<string, { subject?: string; body: string }>
): string {
  const accountOverlaps = overlaps.filter((o) =>
    o.occurrences.some((occ) => occ.accountId === plan.id)
  );
  const rolesHtml = plan.committee
    .map((m) => {
      const verified = m.status === 'verified';
      return `<tr>
        <td><strong>${escapeHtml(m.roleLabel)}</strong></td>
        <td>${verified ? `<strong>${escapeHtml(m.name)}</strong><br/><span class="muted">${escapeHtml(m.title)}</span>` : '<span class="warn">UNFILLED — NOT INVENTED</span>'}</td>
        <td>${verified && m.sourceUrl ? `<a href="${escapeHtml(m.sourceUrl)}" target="_blank">${escapeHtml(m.sourceTitle || m.sourceUrl)}</a><div class="quote">"${escapeHtml(m.sourceQuote)}"</div>` : escapeHtml(m.unfilledDiscoveryPlan?.referralSuggestion || '')}</td>
        <td><div class="tag-warn">Likely, based on role &amp; public activity</div><ul>${m.likelyPriorities.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul></td>
      </tr>`;
    })
    .join('');

  const timelineRows = plan.committee
    .map((m) => {
      const cells = [1, 2, 3, 4]
        .map((w) => {
          const items = plan.touches.filter((t) => t.roleId === m.roleId && t.week === w);
          return `<td>${items
            .map(
              (t) =>
                `<div class="pill ${t.isPreemptiveRiskMove ? 'risk' : t.status === 'blocked_unfilled_role' ? 'blocked' : ''}"><strong>${escapeHtml(t.id)} · D${t.day}</strong> (${escapeHtml(t.channel)})<br/>${escapeHtml(t.theme)}</div>`
            )
            .join('')}</td>`;
        })
        .join('');
      return `<tr><td><strong>${escapeHtml(m.roleLabel)}</strong><br/><span class="muted">${escapeHtml(m.name || 'UNFILLED')}</span></td>${cells}</tr>`;
    })
    .join('');

  const draftsHtml = plan.touches
    .filter((t) => t.draft)
    .map((t) => {
      const subj = editedDrafts[t.id]?.subject ?? t.draft?.subject;
      const body = editedDrafts[t.id]?.body ?? t.draft?.body ?? '';
      const status = approvedIds.has(t.id) ? 'APPROVED FOR MANUAL SEND' : 'DRAFT — HUMAN REVIEW REQUIRED';
      return `<div class="draft-card">
        <div class="draft-head">
          <span><strong>${escapeHtml(t.id)}</strong> · Week ${t.week} Day ${t.day} · ${escapeHtml(t.channel)} → ${escapeHtml(t.recipientName)} (${escapeHtml(t.recipientTitle)})</span>
          <span class="badge">${status}</span>
        </div>
        ${subj ? `<div class="subj">Subject: ${escapeHtml(subj)}</div>` : ''}
        <pre>${escapeHtml(body)}</pre>
        <div class="muted small">Builds on: ${escapeHtml(t.buildsOnNote)} · Citations: ${(t.draft?.evidenceIds || []).join(', ')}</div>
      </div>`;
    })
    .join('');

  const complianceRows = plan.complianceBlocker.onePager.controlMatrix
    .map(
      (r) =>
        `<tr><td><strong>${escapeHtml(r.concern)}</strong></td><td>${escapeHtml(r.revragPosture)}</td><td><span class="badge">${escapeHtml(r.epistemicTag)}</span></td></tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>RevRag ABM Account Plan — ${escapeHtml(plan.companyName)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #F5F4ED; color: #141413; margin: 0; padding: 28px; line-height: 1.5; }
  .wrap { max-width: 1120px; margin: 0 auto; background: #fff; border: 1px solid #E6E4DA; border-radius: 16px; padding: 32px; }
  h1, h2 { font-family: Georgia, serif; font-weight: 500; margin: 0 0 8px; }
  h1 { font-size: 28px; }
  h2 { font-size: 19px; margin-top: 26px; padding-bottom: 6px; border-bottom: 1px solid #E6E4DA; color: #1B4D3E; }
  .meta { font-family: ui-monospace, monospace; font-size: 12px; color: #5E5D59; margin-bottom: 14px; }
  .muted { color: #5E5D59; }
  .small { font-size: 12px; }
  .warn { color: #B45309; font-weight: 600; }
  .tag-warn { font-size: 10.5px; font-family: ui-monospace, monospace; color: #B45309; text-transform: uppercase; margin-bottom: 4px; }
  .banner { background: #FAEDE8; border: 1px solid #E8B8A7; color: #8C371B; padding: 12px 16px; border-radius: 10px; font-size: 13px; margin: 14px 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
  th, td { border: 1px solid #E6E4DA; padding: 10px; vertical-align: top; text-align: left; }
  th { background: #FAF9F5; font-family: ui-monospace, monospace; font-size: 11px; text-transform: uppercase; color: #5E5D59; }
  .quote { font-style: italic; font-size: 12px; color: #5E5D59; margin-top: 4px; border-left: 2px solid #1B4D3E; padding-left: 8px; }
  .pill { background: #FAF9F5; border: 1px solid #E6E4DA; border-radius: 8px; padding: 6px 8px; margin-bottom: 6px; font-size: 12px; }
  .pill.risk { background: #FAEDE8; border-color: #C96442; }
  .pill.blocked { background: #FEF3C7; border-style: dashed; border-color: #B45309; }
  .draft-card { border: 1px solid #E6E4DA; border-radius: 10px; padding: 14px; margin-top: 12px; background: #FAF9F5; page-break-inside: avoid; }
  .draft-head { display: flex; justify-content: space-between; gap: 12px; font-size: 12.5px; margin-bottom: 6px; }
  .subj { font-weight: 600; margin-bottom: 6px; font-size: 13px; }
  pre { white-space: pre-wrap; font-family: inherit; background: #fff; border: 1px solid #E6E4DA; border-radius: 8px; padding: 10px; margin: 0 0 6px; font-size: 13px; }
  .badge { font-family: ui-monospace, monospace; font-size: 10.5px; background: #E7F1EC; color: #1B4D3E; padding: 2px 7px; border-radius: 5px; font-weight: 600; }
  ul { margin: 4px 0 0; padding-left: 18px; }
  @media print { body { background: #fff; padding: 0; } .wrap { border: none; padding: 0; } }
</style>
</head>
<body>
<div class="wrap">
  <div class="meta">REVRAG AI · BFSI ABM ORCHESTRATOR · ${escapeHtml(plan.verticalLabel)} · ${escapeHtml(plan.regulator)} REGULATED · GENERATED ${escapeHtml(plan.createdAt.slice(0, 10))}</div>
  <h1>${escapeHtml(plan.companyName)} — Coordinated Buying-Committee Account Plan</h1>
  <p class="muted">${escapeHtml(plan.companySummary)}</p>
  <div class="banner"><strong>Human-Review Drafts Only (Auto-Send Disabled):</strong> Verified ${plan.telemetry.verifiedRolesCount}/4 roles (${plan.telemetry.candidatesRejectedCount} unproven candidates rejected by quote gate). API Cost: $${plan.telemetry.estimatedCostUsd.toFixed(4)} (~₹${(plan.telemetry.estimatedCostUsd * 85).toFixed(2)}).</div>
  ${accountOverlaps.length ? `<div class="banner"><strong>Cross-Account Stakeholder Overlap Flagged:</strong> ${accountOverlaps.map((o) => `${escapeHtml(o.stakeholderName)} (${o.occurrences.map((x) => escapeHtml(x.companyName)).join(' &amp; ')})`).join('; ')} — consolidate executive outreach before sending.</div>` : ''}
  <h2>1. 4-Week Visual Swimlane Timeline</h2>
  <table><thead><tr><th>Buying Committee Role</th><th>Week 1 (Warm Ops)</th><th>Week 2 (ROI + Tech)</th><th>Week 3 (Pre-Empt Risk)</th><th>Week 4 (Joint Demo)</th></tr></thead><tbody>${timelineRows}</tbody></table>
  <h2>2. Verified Buying Committee &amp; Inferred Profiles</h2>
  <table><thead><tr><th>Role</th><th>Verified Executive</th><th>Literal Source Quote / Discovery Plan</th><th>Inferred Priorities</th></tr></thead><tbody>${rolesHtml}</tbody></table>
  <h2>3. Pre-Emptive Risk/Compliance One-Pager (${escapeHtml(plan.regulator)})</h2>
  <p><strong>Blocker:</strong> ${escapeHtml(plan.complianceBlocker.blockerTitle)} — <em>${escapeHtml(plan.complianceBlocker.sendTiming)}</em></p>
  <table><thead><tr><th>BFSI Risk Concern</th><th>RevRag AI Posture</th><th>Tag</th></tr></thead><tbody>${complianceRows}</tbody></table>
  <h2>4. Sequenced Human-Review Message Drafts</h2>
  ${draftsHtml}
</div>
</body>
</html>`;
}
