'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calculator,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  Gauge,
  Layers,
  Loader2,
  Lock,
  Plus,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  computeCommitteeReadiness,
  generateStandaloneHtmlBrief,
} from '@/lib/economics';
import type {
  AccountPlan,
  BfsiVertical,
  CommitteeRoleId,
  SequenceTouch,
  StakeholderProfile,
  StreamEvent,
} from '@/lib/types';
import { detectCrossAccountOverlaps } from '@/lib/verification';
import { CommitteeProfilesView } from './CommitteeProfilesView';
import { CompliancePackView } from './CompliancePackView';
import { DraftReviewStudio } from './DraftReviewStudio';
import { OverlapsAndProofView } from './OverlapsAndProofView';
import { PilotRoiAndReplyLab } from './PilotRoiAndReplyLab';
import { UnlockRoleModal } from './UnlockRoleModal';
import { VisualSwimlaneTimeline } from './VisualSwimlaneTimeline';

interface AbmOrchestratorAppProps {
  initialPlans: AccountPlan[];
  liveSearchReady: boolean;
}

type ActiveTab = 'timeline' | 'committee' | 'drafts' | 'compliance' | 'lab' | 'proof';

const LOCAL_PLANS_KEY = 'revrag_abm_live_plans_v1';
const LOCAL_APPROVALS_KEY = 'revrag_abm_approvals_v1';

const STAGE_LABELS: Record<string, string> = {
  seed: '1. Seed & Regulator',
  discover: '2. 4-Role Public Search',
  verify: '3. Literal Quote Gate',
  profile: '4. Profiles & Compliance Pack',
  draft: '5. Sequenced Drafts & Critic',
  complete: '6. Account Plan Ready',
};

export function AbmOrchestratorApp({
  initialPlans,
  liveSearchReady,
}: AbmOrchestratorAppProps) {
  const [plans, setPlans] = useState<AccountPlan[]>(initialPlans);
  const [activePlanId, setActivePlanId] = useState<string>(initialPlans[0]?.id || '');
  const [activeTab, setActiveTab] = useState<ActiveTab>('timeline');
  const [roleDraftFilter, setRoleDraftFilter] = useState<CommitteeRoleId | 'all'>('all');

  // Interactive Draft, Slide-Over, Unlock Modal, Readiness & Opt-Out Suppression State
  const [drawerTouch, setDrawerTouch] = useState<SequenceTouch | null>(null);
  const [unlockTarget, setUnlockTarget] = useState<StakeholderProfile | null>(null);
  const [readinessOpen, setReadinessOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [selectedTouchId, setSelectedTouchId] = useState<string | null>(null);
  const [approvedByPlan, setApprovedByPlan] = useState<Record<string, string[]>>({});
  const [suppressedByPlan, setSuppressedByPlan] = useState<Record<string, CommitteeRoleId[]>>({});
  const [editedByPlan, setEditedByPlan] = useState<
    Record<string, Record<string, { subject?: string; body: string }>>
  >({});
  const [copiedDrawer, setCopiedDrawer] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 3200);
  };

  // Live Orchestrator Composer State
  const [composerOpen, setComposerOpen] = useState<boolean>(initialPlans.length === 0);
  const [companyInput, setCompanyInput] = useState('');
  const [websiteInput, setWebsiteInput] = useState('');
  const [verticalInput, setVerticalInput] = useState<BfsiVertical | 'auto'>('auto');
  const [focusInput, setFocusInput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [streamStages, setStreamStages] = useState<
    Array<{ stage: string; status: 'running' | 'done' | 'warn'; detail: string; ms?: number }>
  >([]);

  // Hydrate locally persisted user runs & approvals cleanly
  useEffect(() => {
    try {
      const savedPlans = JSON.parse(localStorage.getItem(LOCAL_PLANS_KEY) || '[]') as AccountPlan[];
      if (Array.isArray(savedPlans) && savedPlans.length > 0) {
        setPlans((prev) => {
          const prevIds = new Set(prev.map((p) => p.id));
          const merged = [...prev];
          for (const sp of savedPlans) {
            if (!sp || !sp.id) continue;
            if (prevIds.has(sp.id)) {
              const idx = merged.findIndex((x) => x.id === sp.id);
              if (idx >= 0) merged[idx] = sp;
            } else {
              merged.unshift(sp);
            }
          }
          return merged;
        });
      }
      const savedApprovals = JSON.parse(
        localStorage.getItem(LOCAL_APPROVALS_KEY) || '{}'
      ) as Record<string, string[]>;
      if (savedApprovals && typeof savedApprovals === 'object') {
        setApprovedByPlan(savedApprovals);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const activePlan = useMemo(
    () => plans.find((p) => p.id === activePlanId) || plans[0] || null,
    [plans, activePlanId]
  );

  const overlaps = useMemo(() => detectCrossAccountOverlaps(plans), [plans]);

  const activePlanOverlaps = useMemo(() => {
    if (!activePlan) return [];
    return overlaps.filter((ov) =>
      ov.occurrences.some((occ) => occ.accountId === activePlan.id)
    );
  }, [overlaps, activePlan]);

  const overlappingNames = useMemo(
    () => new Set(overlaps.map((o) => o.stakeholderName.toLowerCase().trim())),
    [overlaps]
  );

  const approvedSet = useMemo(
    () => new Set(activePlan ? approvedByPlan[activePlan.id] || [] : []),
    [approvedByPlan, activePlan]
  );

  const suppressedSet = useMemo(
    () => new Set<CommitteeRoleId>(activePlan ? suppressedByPlan[activePlan.id] || [] : []),
    [suppressedByPlan, activePlan]
  );

  const readiness = useMemo(
    () =>
      activePlan
        ? computeCommitteeReadiness(activePlan, approvedSet, activePlanOverlaps.length)
        : null,
    [activePlan, approvedSet, activePlanOverlaps.length]
  );

  const editedMap = useMemo(
    () => (activePlan ? editedByPlan[activePlan.id] || {} : {}),
    [editedByPlan, activePlan]
  );

  const handleSuppressRole = (roleId: CommitteeRoleId) => {
    if (!activePlan) return;
    setSuppressedByPlan((prev) => {
      const cur = new Set(prev[activePlan.id] || []);
      cur.add(roleId);
      return { ...prev, [activePlan.id]: [...cur] };
    });
    showToast('Opt-out hard-stop enforced: stakeholder lane suppressed on timeline.');
  };

  const handleRoleUnlocked = (updatedPlan: AccountPlan, unlockedTouchIds: string[]) => {
    setPlans((prev) => {
      const next = prev.map((p) => (p.id === updatedPlan.id ? updatedPlan : p));
      try {
        const existingLocal = JSON.parse(
          localStorage.getItem(LOCAL_PLANS_KEY) || '[]'
        ) as AccountPlan[];
        const mergedLocal = [
          updatedPlan,
          ...existingLocal.filter((p) => p.id !== updatedPlan.id),
        ].slice(0, 12);
        localStorage.setItem(LOCAL_PLANS_KEY, JSON.stringify(mergedLocal));
      } catch {
        // ignore
      }
      return next;
    });
    setUnlockTarget(null);
    setDrawerTouch(null);
    showToast(
      `Role verified & unlocked ${unlockedTouchIds.join(', ')} with human-review draft(s).`
    );
  };

  const handleInjectRoiIntoEconomicBuyer = (roiParagraph: string) => {
    if (!activePlan) return;
    const t3 = activePlan.touches.find((t) => t.id === 'T3');
    if (!t3 || !t3.draft) {
      showToast('Economic Buyer T3 is blocked until the Economic Buyer role is verified.');
      return;
    }
    const existingBody = editedMap.T3?.body ?? t3.draft.body;
    const updatedBody = existingBody.includes('break-even requires just')
      ? existingBody
      : `${existingBody}\n\n${roiParagraph}`;
    handleEditDraft('T3', {
      subject: editedMap.T3?.subject ?? t3.draft.subject,
      body: updatedBody,
    });
    setSelectedTouchId('T3');
    showToast('Injected labeled ROI & break-even paragraph into T3 Economic Buyer draft.');
  };

  const exportOnePageHtml = () => {
    if (!activePlan) return;
    const html = generateStandaloneHtmlBrief(activePlan, overlaps, approvedSet, editedMap);
    const blob = new Blob([html], { type: 'text/html; charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RevRag-ABM-Plan-${activePlan.id}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    showToast('Downloaded standalone offline HTML account plan.');
  };

  const toggleApprove = (touchId: string) => {
    if (!activePlan) return;
    setApprovedByPlan((prev) => {
      const cur = new Set(prev[activePlan.id] || []);
      if (cur.has(touchId)) cur.delete(touchId);
      else cur.add(touchId);
      const next = { ...prev, [activePlan.id]: [...cur] };
      try {
        localStorage.setItem(LOCAL_APPROVALS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleEditDraft = (touchId: string, next: { subject?: string; body: string }) => {
    if (!activePlan) return;
    setEditedByPlan((prev) => ({
      ...prev,
      [activePlan.id]: {
        ...(prev[activePlan.id] || {}),
        [touchId]: next,
      },
    }));
  };

  const handleOrchestrate = async (e: React.FormEvent) => {
    e.preventDefault();
    const companyName = companyInput.trim();
    if (!companyName || isRunning) return;

    setIsRunning(true);
    setRunError(null);
    setStreamStages([]);

    try {
      const res = await fetch('/api/orchestrate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          companyName,
          websiteUrl: websiteInput.trim() || undefined,
          vertical: verticalInput,
          revragFocus: focusInput.trim() || undefined,
        }),
      });

      if (!res.ok || !res.body) {
        const errJson = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errJson.error || `Request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line) as StreamEvent;
          if (ev.type === 'stage') {
            setStreamStages((prev) => {
              const idx = prev.findIndex((s) => s.stage === ev.stage);
              if (idx >= 0) {
                const clone = [...prev];
                clone[idx] = { stage: ev.stage, status: ev.status, detail: ev.detail, ms: ev.ms };
                return clone;
              }
              return [...prev, { stage: ev.stage, status: ev.status, detail: ev.detail, ms: ev.ms }];
            });
          } else if (ev.type === 'complete') {
            const newPlan = ev.plan;
            setPlans((prev) => {
              const next = [newPlan, ...prev.filter((p) => p.id !== newPlan.id)];
              try {
                const existingLocal = JSON.parse(
                  localStorage.getItem(LOCAL_PLANS_KEY) || '[]'
                ) as AccountPlan[];
                const mergedLocal = [newPlan, ...existingLocal.filter((p) => p.id !== newPlan.id)].slice(0, 12);
                localStorage.setItem(LOCAL_PLANS_KEY, JSON.stringify(mergedLocal));
              } catch {
                // ignore
              }
              return next;
            });
            setActivePlanId(newPlan.id);
            setActiveTab('timeline');
            setDrawerTouch(null);
            setComposerOpen(false);
            setCompanyInput('');
            setWebsiteInput('');
            setFocusInput('');
          } else if (ev.type === 'error') {
            setRunError(ev.message);
          }
        }
      }
    } catch (err) {
      setRunError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsRunning(false);
    }
  };

  const exportPlanJson = () => {
    if (!activePlan) return;
    const blob = new Blob([JSON.stringify(activePlan, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `revrag-abm-plan-${activePlan.id}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  const handleSelectTouchFromTimeline = (touch: SequenceTouch) => {
    setSelectedTouchId(touch.id);
    setDrawerTouch(touch);
  };

  const evidenceMap = useMemo(
    () => new Map((activePlan?.evidence || []).map((e) => [e.id, e])),
    [activePlan]
  );

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Institutional Workspace Header */}
      <header className="sticky top-0 z-30 bg-ivory/95 backdrop-blur border-b border-borderwarm no-print">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-forest text-ivory flex items-center justify-center font-serif font-semibold text-[15px] shrink-0">
              R
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-serif text-[17px] font-medium text-ink truncate">
                  RevRag ABM Orchestrator
                </span>
                <span className="hidden lg:inline-flex items-center px-2 py-0.5 rounded-full bg-forest-soft text-forest font-mono text-[10px] font-semibold whitespace-nowrap">
                  BFSI Buying-Committee GTM
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-[10.5px] ${
                liveSearchReady
                  ? 'bg-forest-soft text-forest'
                  : 'bg-amberline-soft text-amberline'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  liveSearchReady ? 'bg-forest' : 'bg-amberline'
                }`}
              />
              {liveSearchReady ? 'Live Exa + Gemini Ready' : 'Cached Mode'}
            </span>

            <button
              type="button"
              onClick={() => setComposerOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-terracotta text-ivory text-[12.5px] font-medium hover:bg-[#B25435] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Orchestrate Account</span>
            </button>

            {activePlan && (
              <>
                <button
                  type="button"
                  onClick={exportOnePageHtml}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-forest-soft text-forest text-[12.5px] font-medium hover:bg-forest hover:text-white transition-colors"
                  title="Download self-contained offline HTML one-page executive account brief"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>HTML Brief</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sand text-ink text-[12.5px] font-medium hover:bg-ink hover:text-ivory transition-colors"
                  title="Print one-page visual account plan or save as PDF"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={exportPlanJson}
                  className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-borderwarm text-olive text-[12.5px] font-medium hover:text-ink hover:border-ink/40 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>JSON</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Expandable Live Account Orchestrator Drawer / Command Strip */}
      {composerOpen && (
        <div className="bg-white border-b border-borderwarm no-print">
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-5">
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-terracotta font-semibold">
                  Live Multi-Agent ABM Pipeline
                </span>
                <h2 className="font-serif text-[21px] font-medium text-ink leading-tight">
                  Turn Any BFSI Target Company Into a Verified 4-Week Account Play
                </h2>
              </div>
              {plans.length > 0 && !isRunning && (
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="p-1.5 rounded-lg text-stone hover:text-ink hover:bg-sand/60"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <form onSubmit={handleOrchestrate} className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-4">
                <label className="block font-mono text-[10px] uppercase tracking-[0.08em] text-stone font-semibold mb-1">
                  Target BFSI Company *
                </label>
                <input
                  type="text"
                  required
                  value={companyInput}
                  onChange={(e) => setCompanyInput(e.target.value)}
                  placeholder="e.g. Axis Bank, KreditBee, ICICI Lombard, Navi"
                  className="w-full rounded-xl border border-borderwarm bg-ivory px-3.5 py-2.5 text-[14px] text-ink focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-mono text-[10px] uppercase tracking-[0.08em] text-stone font-semibold mb-1">
                  BFSI Vertical
                </label>
                <select
                  value={verticalInput}
                  onChange={(e) => setVerticalInput(e.target.value as BfsiVertical | 'auto')}
                  className="w-full rounded-xl border border-borderwarm bg-ivory px-3 py-2.5 text-[13.5px] text-ink focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
                >
                  <option value="auto">Auto-Detect</option>
                  <option value="lending_nbfc">Lending / NBFC (RBI)</option>
                  <option value="banking">Retail Banking (RBI)</option>
                  <option value="insurance">Insurance (IRDAI)</option>
                  <option value="wealth_broking">Wealth / Broking (SEBI)</option>
                  <option value="credit_cards">Credit Cards (RBI)</option>
                  <option value="fintech_payments">Payments / Fintech</option>
                </select>
              </div>

              <div className="md:col-span-4">
                <label className="block font-mono text-[10px] uppercase tracking-[0.08em] text-stone font-semibold mb-1">
                  RevRag Focus Hook (Optional)
                </label>
                <input
                  type="text"
                  value={focusInput}
                  onChange={(e) => setFocusInput(e.target.value)}
                  placeholder="e.g. Video-KYC drop-off + Hindi/regional voice recovery"
                  className="w-full rounded-xl border border-borderwarm bg-ivory px-3.5 py-2.5 text-[13.5px] text-ink focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
                />
              </div>

              <div className="md:col-span-2 flex items-end">
                <button
                  type="submit"
                  disabled={isRunning || !companyInput.trim()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-forest text-white text-[13.5px] font-medium hover:bg-ink disabled:opacity-55 transition-colors"
                >
                  {isRunning ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Running...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Run Play</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Quick-Fill Real Indian BFSI Suggestions */}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px]">
              <span className="text-stone">Try live on an unseen BFSI target:</span>
              {['Axis Bank', 'ICICI Lombard', 'KreditBee', 'SBI Cards', 'Motilal Oswal'].map(
                (sample) => (
                  <button
                    key={sample}
                    type="button"
                    disabled={isRunning}
                    onClick={() => setCompanyInput(sample)}
                    className="px-2.5 py-0.5 rounded-full bg-ivory border border-borderwarm text-olive hover:border-forest hover:text-forest transition-colors"
                  >
                    {sample}
                  </button>
                )
              )}
            </div>

            {/* Live NDJSON Streaming Stage Trace */}
            {(streamStages.length > 0 || runError) && (
              <div className="mt-4 rounded-xl bg-ivory border border-borderwarm p-4 space-y-2">
                {streamStages.map((st) => (
                  <div key={st.stage} className="flex items-center justify-between gap-3 text-[12.5px]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {st.status === 'running' ? (
                        <span className="w-2 h-2 rounded-full bg-terracotta pulse-dot shrink-0" />
                      ) : st.status === 'done' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-forest shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amberline shrink-0" />
                      )}
                      <span className="font-mono text-[11.5px] font-semibold text-ink shrink-0">
                        {STAGE_LABELS[st.stage] || st.stage}
                      </span>
                      <span className="text-olive truncate">{st.detail}</span>
                    </div>
                    {st.ms != null && (
                      <span className="font-mono text-[11px] text-stone shrink-0">
                        {(st.ms / 1000).toFixed(1)}s
                      </span>
                    )}
                  </div>
                ))}
                {runError && (
                  <div className="text-[12.5px] font-medium text-terracotta pt-1">
                    Error: {runError}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Account Territory Switcher Strip */}
      {plans.length > 0 && (
        <div className="bg-parchment border-b border-borderwarm no-print">
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-2 overflow-x-auto">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-stone font-semibold shrink-0 mr-1">
              Target Accounts ({plans.length}):
            </span>
            {plans.map((p) => {
              const selected = activePlan?.id === p.id;
              const hasOverlap = overlaps.some((o) =>
                o.occurrences.some((occ) => occ.accountId === p.id)
              );
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setActivePlanId(p.id);
                    setDrawerTouch(null);
                    setSelectedTouchId(null);
                  }}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-[12.5px] font-medium transition-all shrink-0 border ${
                    selected
                      ? 'bg-ink text-ivory border-ink shadow-sm'
                      : 'bg-white text-ink border-borderwarm hover:border-forest'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5 opacity-75" />
                  <span>{p.companyName}</span>
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                      selected
                        ? 'bg-white/15 text-ivory'
                        : p.telemetry.verifiedRolesCount === 4
                          ? 'bg-forest-soft text-forest'
                          : 'bg-amberline-soft text-amberline'
                    }`}
                  >
                    {p.telemetry.verifiedRolesCount}/4
                  </span>
                  {hasOverlap && (
                    <span
                      className="w-2 h-2 rounded-full bg-terracotta"
                      title="Cross-account stakeholder overlap flagged"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {!activePlan ? (
          <div className="ring-card rounded-2xl p-10 text-center max-w-xl mx-auto my-12">
            <h1 className="font-serif text-[28px] font-medium text-ink">
              Ready to Orchestrate Your First BFSI Account
            </h1>
            <p className="text-[14px] text-olive mt-2">
              Enter any bank, NBFC, insurer, card issuer, or wealth platform above to map its verified 4-role buying committee and coordinated 4-week RevRag play.
            </p>
          </div>
        ) : (
          <>
            {/* Executive Account Summary Header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <span className="px-2 py-0.5 rounded bg-forest-soft text-forest font-semibold">
                    {activePlan.verticalLabel}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-sand text-ink font-semibold">
                    {activePlan.regulator} Regulated
                  </span>
                  <span className="text-stone">
                    Verified {activePlan.telemetry.verifiedRolesCount}/4 Roles ·{' '}
                    {activePlan.touches.filter((t) => t.draft).length} Human-Review Drafts · API Cost ₹
                    {(activePlan.telemetry.estimatedCostUsd * 85).toFixed(2)}
                  </span>
                </div>
                <h1 className="font-serif text-[32px] sm:text-[36px] font-medium text-ink leading-[1.12] mt-1.5">
                  {activePlan.companyName} — Full BFSI Account Plan
                </h1>
                <p className="text-[14px] text-olive leading-relaxed mt-1.5">
                  {activePlan.companySummary}
                </p>
              </div>

              {/* Right Executive Telemetry Stack: Readiness Score + Overlap Alert */}
              <div className="no-print flex flex-wrap items-start gap-3">
                {readiness && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setReadinessOpen((v) => !v)}
                      className="text-left rounded-xl bg-white border border-borderwarm px-4 py-2.5 hover:border-forest transition-colors flex items-center gap-3"
                    >
                      <div className="w-10 h-10 rounded-full bg-forest-soft border border-[#C5DDD3] flex items-center justify-center font-mono text-[13px] font-bold text-forest">
                        {readiness.score}
                      </div>
                      <div>
                        <div className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.08em] text-stone font-semibold">
                          <Gauge className="w-3 h-3 text-forest" />
                          Deal Readiness
                        </div>
                        <div className="text-[13px] font-semibold text-ink leading-tight">
                          {readiness.grade} ({readiness.score}/100)
                        </div>
                      </div>
                    </button>

                    {readinessOpen && (
                      <div className="absolute left-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-white border border-borderwarm shadow-xl p-4 z-30 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-forest font-semibold">
                            Deterministic Rubric Breakdown
                          </span>
                          <button
                            type="button"
                            onClick={() => setReadinessOpen(false)}
                            className="text-stone hover:text-ink"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {readiness.breakdown.map((b) => (
                          <div key={b.label} className="space-y-1">
                            <div className="flex items-center justify-between text-[12px]">
                              <span className="font-medium text-ink">{b.label}</span>
                              <span className="font-mono text-[11px] font-semibold text-forest">
                                {b.score}/{b.max}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-sand overflow-hidden">
                              <div
                                className="h-full bg-forest"
                                style={{ width: `${Math.round((b.score / b.max) * 100)}%` }}
                              />
                            </div>
                            <div className="text-[11px] text-olive">{b.detail}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activePlanOverlaps.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('proof')}
                    className="text-left rounded-xl bg-terracotta-soft border border-terracotta/40 px-4 py-2.5 max-w-sm hover:border-terracotta transition-colors"
                  >
                    <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-terracotta font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Cross-Account Overlap Flagged ({activePlanOverlaps.length})
                    </div>
                    <div className="text-[12.5px] text-ink mt-0.5">
                      <strong>{activePlanOverlaps[0].stakeholderName}</strong> also appears in{' '}
                      {activePlanOverlaps[0].occurrences
                        .filter((o) => o.accountId !== activePlan.id)
                        .map((o) => o.companyName)
                        .join(', ')}
                      . Click to de-conflict →
                    </div>
                  </button>
                )}
              </div>
            </div>

            {/* Primary Navigation Tabs (6 clean buyer views) */}
            <nav className="flex items-center gap-1.5 border-b border-borderwarm pb-px overflow-x-auto no-print">
              {(
                [
                  ['timeline', 'Visual Timeline', Layers],
                  ['committee', 'Committee & Profiles', Users],
                  ['drafts', 'Draft Review Queue', FileText],
                  ['compliance', `Risk & ${activePlan.regulator} Pack`, ShieldAlert],
                  ['lab', 'ROI & Reply Lab', Calculator],
                  ['proof', `Overlaps (${overlaps.length}) & Proof`, ShieldCheck],
                ] as const
              ).map(([id, label, Icon]) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setActiveTab(id);
                      if (id !== 'drafts') setRoleDraftFilter('all');
                    }}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-[13.5px] font-medium border-b-2 transition-colors shrink-0 ${
                      isActive
                        ? 'border-forest text-forest'
                        : 'border-transparent text-olive hover:text-ink'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>

            {/* TAB 1: ONE-PAGE VISUAL SWIMLANE TIMELINE & EXECUTIVE OVERVIEW */}
            {activeTab === 'timeline' && (
              <div className="space-y-6">
                <VisualSwimlaneTimeline
                  plan={activePlan}
                  selectedTouchId={selectedTouchId}
                  approvedTouchIds={approvedSet}
                  suppressedRoles={suppressedSet}
                  onSelectTouch={handleSelectTouchFromTimeline}
                  onUnlockRole={(member) => setUnlockTarget(member)}
                  onOpenCompliancePack={() => setActiveTab('compliance')}
                />

                {/* Compact 4-Card Buying Committee Snapshot Strip right below the timeline */}
                <section className="space-y-2.5 print-break-avoid">
                  <div className="flex items-center justify-between">
                    <h2 className="font-mono text-[11px] uppercase tracking-[0.1em] text-stone font-semibold">
                      Buying Committee Map — Verified Sources &amp; Inferred Priorities
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('committee')}
                      className="text-[12.5px] font-medium text-forest hover:underline no-print"
                    >
                      Open deep profiles &amp; quotes →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {activePlan.committee.map((m) => {
                      const isVerified = m.status === 'verified';
                      const isOverlap = Boolean(
                        m.name && overlappingNames.has(m.name.toLowerCase().trim())
                      );
                      return (
                        <div
                          key={m.roleId}
                          className={`rounded-xl p-4 border ${
                            isVerified
                              ? 'bg-white border-borderwarm'
                              : 'bg-amberline-soft/30 border-dashed border-amberline/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-olive font-semibold">
                              {m.roleLabel}
                            </span>
                            {isOverlap ? (
                              <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-terracotta-soft text-terracotta font-semibold">
                                OVERLAP
                              </span>
                            ) : isVerified ? (
                              <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-forest-soft text-forest font-semibold">
                                VERIFIED
                              </span>
                            ) : (
                              <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-amberline-soft text-amberline font-semibold">
                                UNFILLED
                              </span>
                            )}
                          </div>

                          <div className="mt-2">
                            <div className="font-serif text-[18px] font-medium text-ink leading-snug">
                              {isVerified ? m.name : 'Not found (not invented)'}
                            </div>
                            <div className="text-[12px] text-olive line-clamp-2 mt-0.5">
                              {isVerified
                                ? m.title
                                : m.unfilledDiscoveryPlan?.referralSuggestion}
                            </div>
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-borderwarm/70">
                            <div className="font-mono text-[9.5px] uppercase text-amberline font-semibold">
                              Likely priority (inferred)
                            </div>
                            <div className="text-[12px] text-ink mt-0.5 line-clamp-2">
                              {m.likelyPriorities[0]}
                            </div>
                          </div>

                          {isVerified && m.sourceUrl && (
                            <a
                              href={m.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-forest hover:underline no-print"
                            >
                              Source citation <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Pre-Emptive Risk Callout Strip on Page 1 */}
                <section className="rounded-xl bg-terracotta-soft/60 border border-terracotta/30 px-5 py-4 flex flex-wrap items-center justify-between gap-4 print-break-avoid">
                  <div className="max-w-3xl">
                    <div className="font-mono text-[10.5px] uppercase tracking-[0.09em] text-terracotta font-semibold">
                      Pre-Emptive Risk / Compliance Move · {activePlan.complianceBlocker.sendTiming}
                    </div>
                    <div className="text-[14px] font-semibold text-ink mt-0.5">
                      {activePlan.complianceBlocker.blockerTitle}
                    </div>
                    <div className="text-[12.5px] text-olive mt-0.5">
                      {activePlan.complianceBlocker.preemptiveMoveTitle} — covers SOC 2 Type II, ISO 27001, India DPDP residency, TRAI consent, and {activePlan.regulator} guardrails prior to contract talk.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('compliance')}
                    className="no-print inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-terracotta text-ivory text-[12.5px] font-medium hover:bg-[#B25435] transition-colors shrink-0"
                  >
                    Inspect {activePlan.regulator} One-Pager
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </section>
              </div>
            )}

            {/* TAB 2: BUYING COMMITTEE & PROFILES */}
            {activeTab === 'committee' && (
              <CommitteeProfilesView
                plan={activePlan}
                overlappingNames={overlappingNames}
                onJumpToOverlaps={() => setActiveTab('proof')}
                onJumpToDrafts={(roleId) => {
                  setRoleDraftFilter(roleId);
                  setActiveTab('drafts');
                }}
                onUnlockRole={(member) => setUnlockTarget(member)}
              />
            )}

            {/* TAB 3: HUMAN-IN-THE-LOOP DRAFT REVIEW QUEUE */}
            {activeTab === 'drafts' && (
              <DraftReviewStudio
                plan={activePlan}
                initialRoleFilter={roleDraftFilter}
                selectedTouchId={selectedTouchId}
                approvedTouchIds={approvedSet}
                editedDrafts={editedMap}
                onSelectTouch={(t) => setSelectedTouchId(t.id)}
                onToggleApprove={toggleApprove}
                onEditDraft={handleEditDraft}
              />
            )}

            {/* TAB 4: PRE-EMPTIVE RISK BLOCKER & COMPLIANCE ONE-PAGER */}
            {activeTab === 'compliance' && <CompliancePackView plan={activePlan} />}

            {/* TAB 5: PILOT ROI MODELER & LIVE REPLY / OBJECTION RE-ORCHESTRATOR */}
            {activeTab === 'lab' && (
              <PilotRoiAndReplyLab
                plan={activePlan}
                suppressedRoles={suppressedSet}
                onSuppressRole={handleSuppressRole}
                onInjectRoiIntoEconomicBuyer={handleInjectRoiIntoEconomicBuyer}
              />
            )}

            {/* TAB 6: CROSS-ACCOUNT OVERLAPS & REAL PROOF BENCHMARK */}
            {activeTab === 'proof' && (
              <OverlapsAndProofView
                allPlans={plans}
                activePlan={activePlan}
                overlaps={overlaps}
                onSwitchAccount={(id) => {
                  setActivePlanId(id);
                  setActiveTab('timeline');
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Slide-Over Touch Draft & Evidence Inspector Drawer (triggered from Visual Timeline) */}
      {drawerTouch && activePlan && (
        <div className="fixed inset-0 z-40 flex justify-end bg-ink/25 no-print" onClick={() => setDrawerTouch(null)}>
          <aside
            className="w-full max-w-lg bg-white h-full shadow-2xl border-l border-borderwarm overflow-y-auto flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-borderwarm bg-ivory flex items-start justify-between gap-3 sticky top-0 z-10">
              <div>
                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <span className="px-2 py-0.5 rounded bg-ink text-ivory font-semibold">
                    {drawerTouch.id}
                  </span>
                  <span className="text-olive">
                    Week {drawerTouch.week}, Day {drawerTouch.day} · {drawerTouch.channel}
                  </span>
                </div>
                <h3 className="font-serif text-[21px] font-medium text-ink mt-1 leading-snug">
                  {drawerTouch.theme}
                </h3>
                <div className="text-[12.5px] text-olive mt-0.5">
                  To:{' '}
                  <strong className="text-ink font-medium">
                    {drawerTouch.recipientName || 'UNFILLED ROLE'}
                  </strong>
                  {drawerTouch.recipientTitle ? ` · ${drawerTouch.recipientTitle}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerTouch(null)}
                className="p-1.5 rounded-lg text-stone hover:text-ink hover:bg-sand/70"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 flex-1">
              {/* Human Review Lock Banner */}
              <div className="rounded-lg bg-terracotta-soft/75 border border-terracotta/30 px-3.5 py-2 text-[12px] text-[#8C371B] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Draft for human review only — never auto-sent.</span>
              </div>

              <div className="rounded-xl bg-parchment/80 border border-borderwarm p-3.5 text-[12.5px] space-y-1">
                <div>
                  <strong className="text-ink">Sequencing dependency:</strong>{' '}
                  <span className="text-olive">{drawerTouch.buildsOnNote}</span>
                </div>
                <div>
                  <strong className="text-ink">Trigger rule:</strong>{' '}
                  <span className="text-olive">{drawerTouch.triggerRule}</span>
                </div>
              </div>

              {drawerTouch.status === 'blocked_unfilled_role' || !drawerTouch.draft ? (
                <div className="rounded-xl bg-amberline-soft/45 border border-amberline/35 p-4 text-[13px] space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-amberline">
                    <Lock className="w-4 h-4" />
                    Blocked — Stakeholder Not Yet Verified
                  </div>
                  <p className="text-ink">
                    Never invent an executive name. Fill this role once verified via referral or regulatory filing to automatically draft and unlock this touch.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const m = activePlan.committee.find(
                          (c) => c.roleId === drawerTouch.roleId
                        );
                        setDrawerTouch(null);
                        if (m) setUnlockTarget(m);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-forest text-white text-[12px] font-medium hover:bg-ink"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Fill via Referral &amp; Unlock Now
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerTouch(null);
                        setActiveTab('committee');
                      }}
                      className="text-forest text-[12.5px] font-medium underline"
                    >
                      Open discovery kit →
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Draft Preview */}
                  <div className="rounded-xl border border-borderwarm bg-white p-4 space-y-2.5">
                    {(editedMap[drawerTouch.id]?.subject ?? drawerTouch.draft.subject) && (
                      <div className="text-[13px] border-b border-borderwarm pb-2">
                        <span className="font-mono text-[10.5px] uppercase text-stone mr-2">
                          Subject:
                        </span>
                        <span className="font-semibold text-ink">
                          {editedMap[drawerTouch.id]?.subject ?? drawerTouch.draft.subject}
                        </span>
                      </div>
                    )}
                    <div className="whitespace-pre-wrap text-[13.5px] text-ink leading-relaxed">
                      {editedMap[drawerTouch.id]?.body ?? drawerTouch.draft.body}
                    </div>
                    <div className="pt-2 border-t border-borderwarm flex items-center justify-between text-[11px] font-mono text-stone">
                      <span>
                        {drawerTouch.draft.wordCount} words · Critic {drawerTouch.draft.criticScore ?? '-'}/5
                      </span>
                      <span>
                        {drawerTouch.draft.complianceChecks.filter((c) => c.passed).length}/
                        {drawerTouch.draft.complianceChecks.length} gates passed
                      </span>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleApprove(drawerTouch.id)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[12.5px] font-medium transition-colors ${
                        approvedSet.has(drawerTouch.id)
                          ? 'bg-forest text-white'
                          : 'bg-forest-soft text-forest hover:bg-forest hover:text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {approvedSet.has(drawerTouch.id) ? 'Approved (Manual Send)' : 'Approve Draft'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const subj = editedMap[drawerTouch.id]?.subject ?? drawerTouch.draft?.subject;
                        const body = editedMap[drawerTouch.id]?.body ?? drawerTouch.draft?.body ?? '';
                        navigator.clipboard?.writeText(subj ? `Subject: ${subj}\n\n${body}` : body);
                        setCopiedDrawer(true);
                        setTimeout(() => setCopiedDrawer(false), 1600);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sand text-ink text-[12.5px] font-medium hover:bg-ink hover:text-ivory transition-colors"
                    >
                      {copiedDrawer ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedDrawer ? 'Copied' : 'Copy'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTouchId(drawerTouch.id);
                        setDrawerTouch(null);
                        setActiveTab('drafts');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-borderwarm text-[12.5px] font-medium text-olive hover:text-ink"
                    >
                      Edit in Studio
                    </button>
                  </div>

                  {/* Grounded Evidence List */}
                  <div className="space-y-2 pt-2">
                    <div className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-stone font-semibold">
                      Verified Source Quotes Used
                    </div>
                    {drawerTouch.draft.evidenceIds.map((evId) => {
                      const ev = evidenceMap.get(evId);
                      if (!ev) return null;
                      return (
                        <div
                          key={evId}
                          className="rounded-lg bg-ivory border border-borderwarm p-3 text-[12px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10.5px] font-semibold text-forest">
                              [{ev.id}] · {ev.tag}
                            </span>
                            {ev.url && (
                              <a
                                href={ev.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-forest hover:underline"
                              >
                                Source <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                          <div className="text-ink font-medium mt-1">{ev.claim}</div>
                          <div className="text-olive italic mt-0.5">&ldquo;{ev.quote}&rdquo;</div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Human-in-the-Loop Unfilled Role Verification Modal */}
      {unlockTarget && activePlan && (
        <UnlockRoleModal
          plan={activePlan}
          member={unlockTarget}
          onClose={() => setUnlockTarget(null)}
          onUnlocked={handleRoleUnlocked}
        />
      )}

      {/* Subtle Action Confirmation Toast */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-ink text-ivory px-4 py-2.5 text-[13px] shadow-xl flex items-center gap-2 no-print">
          <CheckCircle2 className="w-4 h-4 text-[#7CD4B1] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
