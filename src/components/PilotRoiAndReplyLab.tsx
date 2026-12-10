'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MessageSquareWarning,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  computePilotRoiModel,
  formatInrCompact,
  VERTICAL_DEFAULT_ROI,
} from '@/lib/economics';
import type { AccountPlan, CommitteeRoleId, ComplianceCheckResult } from '@/lib/types';

interface PilotRoiAndReplyLabProps {
  plan: AccountPlan;
  suppressedRoles: Set<CommitteeRoleId>;
  onSuppressRole: (roleId: CommitteeRoleId) => void;
  onInjectRoiIntoEconomicBuyer: (roiParagraph: string) => void;
}

interface ReplySimResult {
  classification: string;
  hardStopped: boolean;
  suppressedRoleId: CommitteeRoleId | null;
  suppressedTouchesCount: number;
  urgency: string;
  orchestrationActions: string[];
  draft: {
    subject: string;
    body: string;
    wordCount: number;
    evidenceIds: string[];
    complianceChecks: ComplianceCheckResult[];
  } | null;
  internalPrepNote: string;
}

export function PilotRoiAndReplyLab({
  plan,
  suppressedRoles,
  onSuppressRole,
  onInjectRoiIntoEconomicBuyer,
}: PilotRoiAndReplyLabProps) {
  const defaultCfg = VERTICAL_DEFAULT_ROI[plan.vertical] || VERTICAL_DEFAULT_ROI.lending_nbfc;
  const [monthlyDropoffs, setMonthlyDropoffs] = useState(defaultCfg.inputs.monthlyDropoffs);
  const [recoveryLiftPct, setRecoveryLiftPct] = useState(defaultCfg.inputs.recoveryLiftPct);
  const [marginPerCustomerInr, setMarginPerCustomerInr] = useState(
    defaultCfg.inputs.marginPerCustomerInr
  );
  const [monthlyPilotCostInr, setMonthlyPilotCostInr] = useState(
    defaultCfg.inputs.monthlyPilotCostInr
  );
  const [injected, setInjected] = useState(false);

  // Reply Re-Orchestrator state
  const [replyRole, setReplyRole] = useState<CommitteeRoleId>('risk_compliance');
  const [replyText, setReplyText] = useState(
    `We cannot send borrower PAN or mobile journey data to third-party foreign LLMs under ${plan.regulator} and DPDP rules.`
  );
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [simResult, setSimResult] = useState<ReplySimResult | null>(null);
  const [copiedReply, setCopiedReply] = useState(false);

  const roi = useMemo(
    () =>
      computePilotRoiModel({
        monthlyDropoffs,
        recoveryLiftPct,
        marginPerCustomerInr,
        monthlyPilotCostInr,
      }),
    [monthlyDropoffs, recoveryLiftPct, marginPerCustomerInr, monthlyPilotCostInr]
  );

  const presets: Array<{ label: string; roleId: CommitteeRoleId; text: string }> = [
    {
      label: `${plan.regulator} PII Blocker`,
      roleId: 'risk_compliance',
      text: `We cannot send customer PII or call audio to external foreign LLMs under ${plan.regulator} and DPDP rules.`,
    },
    {
      label: 'Champion Warm Intro',
      roleId: 'champion',
      text: 'This is relevant — loop in our CTO for SDK sizing and send your security pack before we schedule a call.',
    },
    {
      label: 'CFO Payback Challenge',
      roleId: 'economic_buyer',
      text: 'We already run a 60-seat call centre. Why pay for another AI vendor unless payback is inside 30 days?',
    },
    {
      label: 'Opt-Out / Unsubscribe (Hard-Stop)',
      roleId: 'economic_buyer',
      text: 'Please remove me from your outreach list and do not contact me again.',
    },
  ];

  const runSimulation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || simLoading) return;
    setSimLoading(true);
    setSimError(null);

    try {
      const res = await fetch('/api/reorchestrate-reply', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          plan,
          roleId: replyRole,
          replyText: replyText.trim(),
        }),
      });
      const json = (await res.json()) as ReplySimResult & { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || `Request failed (${res.status})`);
      }
      setSimResult(json);
      if (json.hardStopped && json.suppressedRoleId) {
        onSuppressRole(json.suppressedRoleId);
      }
    } catch (err) {
      setSimError(err instanceof Error ? err.message : String(err));
    } finally {
      setSimLoading(false);
    }
  };

  const handleInjectRoi = () => {
    const snippet = `Using illustrative assumptions for ${plan.companyName} (${monthlyDropoffs.toLocaleString('en-IN')} monthly drop-offs, ${formatInrCompact(marginPerCustomerInr)} net margin/customer, ${formatInrCompact(monthlyPilotCostInr)}/mo pilot), break-even requires just ${roi.breakEvenRecoveryPct}% recovery lift (${roi.breakEvenCustomers} customers/mo). At ${recoveryLiftPct}% lift, projected net gain is ${formatInrCompact(roi.netMonthlyGainInr)}/mo (~${roi.roiMultiple}x pilot cost, ASSUMPTION — to validate on a 30-day cohort).`;
    onInjectRoiIntoEconomicBuyer(snippet);
    setInjected(true);
    setTimeout(() => setInjected(false), 2200);
  };

  const maxScenarioRev = Math.max(
    1,
    ...roi.scenarios.map((s) => s.monthlyRevenueInr)
  );

  return (
    <div className="space-y-6">
      {/* MODULE 1: DETERMINISTIC BFSI PILOT ROI & BREAK-EVEN INFLECTION MODELER */}
      <section className="ring-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-borderwarm bg-ivory flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-forest font-semibold">
              <Calculator className="w-3.5 h-3.5" />
              Code-Computed BFSI Pilot Economics · Zero LLM Math
            </div>
            <h2 className="font-serif text-[23px] font-medium text-ink leading-tight mt-0.5">
              {plan.companyName} — Pilot ROI, Break-Even Inflection &amp; Sensitivity
            </h2>
          </div>

          <button
            type="button"
            onClick={handleInjectRoi}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-forest text-white text-[12.5px] font-medium hover:bg-ink transition-colors"
          >
            {injected ? <Check className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
            {injected ? 'Inserted into T3 Economic Buyer Draft' : 'Inject Labeled Math into T3 Draft'}
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Sliders */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl bg-parchment/80 border border-borderwarm p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-stone font-semibold">
                  Interactive Pilot Assumptions
                </span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amberline-soft text-amberline font-semibold">
                  ALL INPUTS: ASSUMPTION
                </span>
              </div>

              <div>
                <div className="flex justify-between text-[12.5px] mb-1">
                  <span className="text-olive">Monthly drop-offs ({defaultCfg.unitLabel.split(' ')[0]}...)</span>
                  <span className="font-mono font-semibold text-ink">
                    {monthlyDropoffs.toLocaleString('en-IN')} / mo
                  </span>
                </div>
                <input
                  type="range"
                  min={1000}
                  max={60000}
                  step={1000}
                  value={monthlyDropoffs}
                  onChange={(e) => setMonthlyDropoffs(Number(e.target.value))}
                  className="w-full accent-[#1B4D3E]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[12.5px] mb-1">
                  <span className="text-olive">Base recovery lift target</span>
                  <span className="font-mono font-semibold text-forest">{recoveryLiftPct}%</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={25}
                  step={0.5}
                  value={recoveryLiftPct}
                  onChange={(e) => setRecoveryLiftPct(Number(e.target.value))}
                  className="w-full accent-[#1B4D3E]"
                />
                <div className="text-[11px] text-stone mt-0.5">
                  Peer reference: {plan.pilotEconomics.relevantRevragCaseStudy.customer} —{' '}
                  <span className="font-mono text-[10px] text-[#1D4E78]">CLAIM</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[12.5px] mb-1">
                  <span className="text-olive">Net margin per recovered customer</span>
                  <span className="font-mono font-semibold text-ink">
                    ₹{marginPerCustomerInr.toLocaleString('en-IN')}
                  </span>
                </div>
                <input
                  type="range"
                  min={300}
                  max={6000}
                  step={100}
                  value={marginPerCustomerInr}
                  onChange={(e) => setMarginPerCustomerInr(Number(e.target.value))}
                  className="w-full accent-[#1B4D3E]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[12.5px] mb-1">
                  <span className="text-olive">Monthly RevRag pilot fee</span>
                  <span className="font-mono font-semibold text-ink">
                    {formatInrCompact(monthlyPilotCostInr)} / mo
                  </span>
                </div>
                <input
                  type="range"
                  min={100000}
                  max={1200000}
                  step={50000}
                  value={monthlyPilotCostInr}
                  onChange={(e) => setMonthlyPilotCostInr(Number(e.target.value))}
                  className="w-full accent-[#1B4D3E]"
                />
              </div>
            </div>

            {/* 30-Day Pilot Kill / Pass / Scale Gate */}
            <div className="rounded-xl bg-ivory border border-borderwarm p-4">
              <div className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-forest font-semibold mb-2.5">
                30-Day Pilot Decision Gate (Derived from Inflection)
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-terracotta-soft/75 border border-terracotta/30 p-2.5">
                  <div className="font-mono text-[10px] text-terracotta font-semibold">KILL</div>
                  <div className="font-serif text-[18px] font-medium text-ink mt-0.5">
                    &lt;{roi.pilotThresholds.killBelowPct}%
                  </div>
                  <div className="text-[10.5px] text-olive">Below break-even</div>
                </div>
                <div className="rounded-lg bg-amberline-soft/60 border border-amberline/30 p-2.5">
                  <div className="font-mono text-[10px] text-amberline font-semibold">PASS</div>
                  <div className="font-serif text-[18px] font-medium text-ink mt-0.5">
                    {roi.pilotThresholds.passAtPct}%+
                  </div>
                  <div className="text-[10.5px] text-olive">2× pilot coverage</div>
                </div>
                <div className="rounded-lg bg-forest-soft border border-[#C5DDD3] p-2.5">
                  <div className="font-mono text-[10px] text-forest font-semibold">SCALE</div>
                  <div className="font-serif text-[18px] font-medium text-ink mt-0.5">
                    {roi.pilotThresholds.scaleAbovePct}%+
                  </div>
                  <div className="text-[10.5px] text-olive">Annual rollout</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Inflection KPIs + Sensitivity Table */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-terracotta-soft/65 border border-terracotta/35 p-3.5">
                <div className="font-mono text-[10px] uppercase text-terracotta font-semibold">
                  Inflection Point
                </div>
                <div className="font-serif text-[26px] font-medium text-ink mt-0.5 tabular-nums leading-none">
                  {roi.breakEvenRecoveryPct}%
                </div>
                <div className="text-[11px] text-olive mt-1">
                  Break-even ({roi.breakEvenCustomers} cust/mo)
                </div>
              </div>

              <div className="rounded-xl bg-ivory border border-borderwarm p-3.5">
                <div className="font-mono text-[10px] uppercase text-stone">
                  Base Recovered
                </div>
                <div className="font-serif text-[26px] font-medium text-forest mt-0.5 tabular-nums leading-none">
                  {roi.recoveredPerMonth.toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-olive mt-1">customers / month</div>
              </div>

              <div className="rounded-xl bg-ivory border border-borderwarm p-3.5">
                <div className="font-mono text-[10px] uppercase text-stone">
                  Net Monthly Gain
                </div>
                <div
                  className={`font-serif text-[26px] font-medium mt-0.5 tabular-nums leading-none ${
                    roi.netMonthlyGainInr >= 0 ? 'text-forest' : 'text-terracotta'
                  }`}
                >
                  {formatInrCompact(roi.netMonthlyGainInr)}
                </div>
                <div className="text-[11px] text-olive mt-1">after pilot fee</div>
              </div>

              <div className="rounded-xl bg-ivory border border-borderwarm p-3.5">
                <div className="font-mono text-[10px] uppercase text-stone">
                  Pilot ROI / Payback
                </div>
                <div className="font-serif text-[26px] font-medium text-ink mt-0.5 tabular-nums leading-none">
                  {roi.roiMultiple}×
                </div>
                <div className="text-[11px] text-olive mt-1">
                  {roi.paybackDays ? `~${roi.paybackDays}d payback` : 'No payback'}
                </div>
              </div>
            </div>

            {/* 4-Scenario Sensitivity Table with Visual Bars */}
            <div className="border border-borderwarm rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-[12.5px]">
                <thead>
                  <tr className="bg-ivory border-b border-borderwarm font-mono text-[10.5px] uppercase text-stone">
                    <th className="py-2.5 px-3.5">Scenario (ASSUMPTION)</th>
                    <th className="py-2.5 px-3">Lift %</th>
                    <th className="py-2.5 px-3">Recovered</th>
                    <th className="py-2.5 px-3 w-[32%]">Monthly Gross Value</th>
                    <th className="py-2.5 px-3.5 text-right">Net Gain</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderwarm bg-white">
                  {roi.scenarios.map((sc) => {
                    const barPct = Math.max(
                      2,
                      Math.round((sc.monthlyRevenueInr / maxScenarioRev) * 100)
                    );
                    const isBase = sc.label.includes('Base');
                    return (
                      <tr key={sc.label} className={isBase ? 'bg-forest-soft/35' : ''}>
                        <td className="py-2.5 px-3.5 font-medium text-ink">{sc.label}</td>
                        <td className="py-2.5 px-3 font-mono text-olive">{sc.recoveryLiftPct}%</td>
                        <td className="py-2.5 px-3 font-mono text-ink">
                          {sc.recoveredCustomers.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 rounded-full bg-sand overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  sc.netMonthlyGainInr < 0 ? 'bg-terracotta' : 'bg-forest'
                                }`}
                                style={{ width: `${sc.monthlyRevenueInr > 0 ? barPct : 0}%` }}
                              />
                            </div>
                            <span className="font-mono text-[11.5px] text-ink w-16 text-right">
                              {formatInrCompact(sc.monthlyRevenueInr)}
                            </span>
                          </div>
                        </td>
                        <td
                          className={`py-2.5 px-3.5 text-right font-mono font-semibold ${
                            sc.netMonthlyGainInr >= 0 ? 'text-forest' : 'text-terracotta'
                          }`}
                        >
                          {formatInrCompact(sc.netMonthlyGainInr)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* MODULE 2: LIVE BUYING-COMMITTEE REPLY & OBJECTION RE-ORCHESTRATOR */}
      <section className="ring-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-borderwarm bg-ivory flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-terracotta font-semibold">
              <MessageSquareWarning className="w-3.5 h-3.5" />
              Live Multi-Thread Re-Orchestration &amp; Consent Hard-Stop
            </div>
            <h2 className="font-serif text-[23px] font-medium text-ink leading-tight mt-0.5">
              Simulate Any Stakeholder Reply or Compliance Objection
            </h2>
          </div>
          <span className="font-mono text-[11px] text-stone">
            Opt-outs trigger deterministic code suppression (0 LLM pitch)
          </span>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={runSimulation} className="lg:col-span-5 space-y-4">
            <div>
              <label className="block font-mono text-[10.5px] uppercase tracking-[0.08em] text-stone font-semibold mb-1.5">
                Quick Realistic BFSI Reply Scenarios
              </label>
              <div className="flex flex-wrap gap-1.5">
                {presets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setReplyRole(p.roleId);
                      setReplyText(p.text);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11.5px] font-medium border transition-colors ${
                      p.label.includes('Opt-Out')
                        ? 'bg-terracotta-soft/60 border-terracotta/30 text-terracotta hover:bg-terracotta hover:text-white'
                        : 'bg-ivory border-borderwarm text-olive hover:border-forest hover:text-forest'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10.5px] uppercase tracking-[0.08em] text-stone font-semibold mb-1">
                Replying Buying-Committee Member
              </label>
              <select
                value={replyRole}
                onChange={(e) => setReplyRole(e.target.value as CommitteeRoleId)}
                className="w-full rounded-xl border border-borderwarm bg-ivory px-3 py-2.5 text-[13.5px] text-ink focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
              >
                {plan.committee.map((m) => (
                  <option key={m.roleId} value={m.roleId}>
                    {m.roleLabel}: {m.name || 'UNFILLED'}
                    {suppressedRoles.has(m.roleId) ? ' [SUPPRESSED]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-[10.5px] uppercase tracking-[0.08em] text-stone font-semibold mb-1">
                Incoming Buyer Reply / Objection
              </label>
              <textarea
                rows={4}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="w-full rounded-xl border border-borderwarm bg-white px-3.5 py-2.5 text-[13.5px] text-ink focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
              />
            </div>

            {simError && <div className="text-[12.5px] text-terracotta font-medium">{simError}</div>}

            <button
              type="submit"
              disabled={simLoading || !replyText.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-ink text-ivory text-[13.5px] font-medium hover:bg-forest disabled:opacity-55 transition-colors"
            >
              {simLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Re-Orchestrating Committee Play...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Re-Orchestrate Next Move
                </>
              )}
            </button>
          </form>

          {/* Right Live Re-Orchestration Result */}
          <div className="lg:col-span-7">
            {!simResult ? (
              <div className="h-full rounded-xl bg-parchment/70 border border-dashed border-borderwarm p-6 flex flex-col items-center justify-center text-center">
                <TrendingUp className="w-7 h-7 text-stone mb-2" />
                <div className="font-serif text-[19px] font-medium text-ink">
                  Test How the Orchestrator Adapts Mid-Deal
                </div>
                <p className="text-[13px] text-olive max-w-md mt-1">
                  Pick a scenario on the left—including an <strong>RBI PII objection</strong> or an <strong>Opt-Out</strong>—to see real-time committee coordination, grounded reply drafting, or deterministic spam-consent suppression.
                </p>
              </div>
            ) : simResult.hardStopped ? (
              <div className="rounded-xl bg-terracotta-soft border border-terracotta/45 p-5 space-y-3">
                <div className="flex items-center gap-2 text-terracotta font-semibold text-[15px]">
                  <AlertOctagon className="w-5 h-5 shrink-0" />
                  OPT-OUT DETECTED — DETERMINISTIC HARD STOP EXECUTED
                </div>
                <ul className="space-y-1.5 text-[13px] text-ink list-disc pl-5">
                  {simResult.orchestrationActions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
                <div className="rounded-lg bg-white/85 border border-terracotta/30 px-3.5 py-2.5 text-[12px] text-olive">
                  {simResult.internalPrepNote} Return to the <strong>Visual Timeline</strong> to see this stakeholder&apos;s swimlane marked suppressed.
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-ivory border border-borderwarm p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] px-2.5 py-1 rounded-full bg-forest-soft text-forest font-semibold">
                    Classified: {simResult.classification.replace(/_/g, ' ')}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-terracotta font-semibold">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    DRAFT FOR HUMAN REVIEW ONLY
                  </span>
                </div>

                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-stone font-semibold mb-1.5">
                    Coordinated Committee Actions
                  </div>
                  <ul className="space-y-1.5 text-[13px] text-ink">
                    {simResult.orchestrationActions.map((act, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                        <span>{act}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {simResult.draft && (
                  <div className="rounded-xl bg-white border border-borderwarm p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 border-b border-borderwarm pb-2">
                      <div className="text-[13px]">
                        <span className="font-mono text-[10.5px] text-stone uppercase mr-2">Subject:</span>
                        <strong className="text-ink">{simResult.draft.subject}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(
                            `Subject: ${simResult.draft!.subject}\n\n${simResult.draft!.body}`
                          );
                          setCopiedReply(true);
                          setTimeout(() => setCopiedReply(false), 1600);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sand text-ink text-[11.5px] font-medium hover:bg-ink hover:text-ivory"
                      >
                        {copiedReply ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedReply ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <div className="whitespace-pre-wrap text-[13.5px] text-ink leading-relaxed">
                      {simResult.draft.body}
                    </div>
                    <div className="pt-2 border-t border-borderwarm flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-olive">
                      <span>
                        {simResult.draft.wordCount} words · Cited: {simResult.draft.evidenceIds.join(', ')}
                      </span>
                      <span className="inline-flex items-center gap-1 text-forest font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {simResult.draft.complianceChecks.filter((c) => c.passed).length}/
                        {simResult.draft.complianceChecks.length} compliance gates passed
                      </span>
                    </div>
                  </div>
                )}

                {simResult.internalPrepNote && (
                  <div className="text-[12px] text-olive">
                    <strong className="text-ink">AE Prep Note:</strong> {simResult.internalPrepNote}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
