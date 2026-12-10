'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { AccountPlan, CommitteeRoleId, SequenceTouch } from '@/lib/types';

interface DraftReviewStudioProps {
  plan: AccountPlan;
  initialRoleFilter?: CommitteeRoleId | 'all';
  selectedTouchId: string | null;
  approvedTouchIds: Set<string>;
  editedDrafts: Record<string, { subject?: string; body: string }>;
  onSelectTouch: (touch: SequenceTouch) => void;
  onToggleApprove: (touchId: string) => void;
  onEditDraft: (touchId: string, next: { subject?: string; body: string }) => void;
}

export function DraftReviewStudio({
  plan,
  initialRoleFilter = 'all',
  selectedTouchId,
  approvedTouchIds,
  editedDrafts,
  onSelectTouch,
  onToggleApprove,
  onEditDraft,
}: DraftReviewStudioProps) {
  const [weekFilter, setWeekFilter] = useState<number | 'all'>('all');
  const [roleFilter, setRoleFilter] = useState<CommitteeRoleId | 'all'>(initialRoleFilter);
  const [copied, setCopied] = useState(false);

  const filteredTouches = useMemo(() => {
    return plan.touches.filter((t) => {
      if (weekFilter !== 'all' && t.week !== weekFilter) return false;
      if (roleFilter !== 'all' && t.roleId !== roleFilter) return false;
      return true;
    });
  }, [plan.touches, weekFilter, roleFilter]);

  const activeTouch =
    filteredTouches.find((t) => t.id === selectedTouchId) ||
    filteredTouches[0] ||
    plan.touches[0];

  const evidenceMap = useMemo(
    () => new Map(plan.evidence.map((e) => [e.id, e])),
    [plan.evidence]
  );

  const memberForTouch = activeTouch
    ? plan.committee.find((m) => m.roleId === activeTouch.roleId)
    : undefined;

  const currentSubject =
    activeTouch && editedDrafts[activeTouch.id]?.subject !== undefined
      ? editedDrafts[activeTouch.id].subject
      : activeTouch?.draft?.subject || '';

  const currentBody =
    activeTouch && editedDrafts[activeTouch.id]?.body !== undefined
      ? editedDrafts[activeTouch.id].body
      : activeTouch?.draft?.body || '';

  const wordCount = currentBody.trim() ? currentBody.trim().split(/\s+/).length : 0;
  const charCount = currentBody.length;
  const isApproved = activeTouch ? approvedTouchIds.has(activeTouch.id) : false;

  const handleCopy = () => {
    if (!activeTouch) return;
    const payload = currentSubject ? `Subject: ${currentSubject}\n\n${currentBody}` : currentBody;
    navigator.clipboard?.writeText(payload);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-4">
      {/* Permanent Human-Review Safety Strip */}
      <div className="rounded-xl bg-terracotta-soft/75 border border-terracotta/30 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
        <div className="flex items-center gap-2 text-[#8C371B]">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>
            <strong className="font-semibold">Human-in-the-Loop Draft Queue Only:</strong> Auto-send is disabled by design. Review every draft, verify claims against linked sources, then copy to send manually under channel consent &amp; anti-spam rules.
          </span>
        </div>
        <span className="font-mono text-[11px] font-semibold text-[#8C371B]">
          {approvedTouchIds.size} / {plan.touches.filter((t) => t.draft).length} Approved for Manual Send
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center rounded-lg bg-ivory border border-borderwarm p-1 gap-1">
          {(['all', 1, 2, 3, 4] as const).map((w) => (
            <button
              key={String(w)}
              type="button"
              onClick={() => setWeekFilter(w)}
              className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors ${
                weekFilter === w
                  ? 'bg-forest text-white'
                  : 'text-olive hover:text-ink'
              }`}
            >
              {w === 'all' ? 'All Weeks' : `Week ${w}`}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center rounded-lg bg-ivory border border-borderwarm p-1 gap-1 flex-wrap">
          {(
            [
              ['all', 'All Roles'],
              ['champion', 'Champion'],
              ['economic_buyer', 'Economic Buyer'],
              ['technical_evaluator', 'Tech Evaluator'],
              ['risk_compliance', 'Risk & Compliance'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setRoleFilter(id)}
              className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors ${
                roleFilter === id
                  ? 'bg-ink text-ivory'
                  : 'text-olive hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Split-Pane Queue + Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5 items-start">
        {/* Left Touch List */}
        <div className="ring-card rounded-2xl overflow-hidden divide-y divide-borderwarm">
          {filteredTouches.map((t) => {
            const selected = activeTouch?.id === t.id;
            const approved = approvedTouchIds.has(t.id);
            const blocked = t.status === 'blocked_unfilled_role';
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTouch(t)}
                className={`w-full text-left px-4 py-3.5 transition-colors ${
                  selected ? 'bg-forest-soft/65' : 'bg-white hover:bg-ivory'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-ink">
                    {t.id} · W{t.week} D{t.day} · {t.channel}
                  </span>
                  {blocked ? (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amberline-soft text-amberline font-semibold">
                      BLOCKED
                    </span>
                  ) : approved ? (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-forest-soft text-forest font-semibold">
                      APPROVED
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-sand text-olive">
                      DRAFT
                    </span>
                  )}
                </div>
                <div className="text-[13.5px] font-medium text-ink mt-1">{t.theme}</div>
                <div className="text-[12px] text-olive mt-0.5 truncate">
                  To: {t.recipientName || `UNFILLED (${memberForTouch?.roleLabel || t.roleId})`}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Draft Inspector & Editor */}
        {activeTouch && (
          <div className="ring-card rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-borderwarm bg-ivory flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-ink text-ivory">
                    {activeTouch.id}
                  </span>
                  <span className="font-mono text-[11px] text-olive">
                    Week {activeTouch.week}, Day {activeTouch.day} · {activeTouch.channel}
                  </span>
                  {activeTouch.isPreemptiveRiskMove && (
                    <span className="font-mono text-[10.5px] font-semibold px-2 py-0.5 rounded bg-terracotta-soft text-terracotta">
                      PRE-EMPTIVE BLOCKER MOVE
                    </span>
                  )}
                </div>
                <h3 className="font-serif text-[22px] font-medium text-ink mt-1">
                  {activeTouch.theme}
                </h3>
                <div className="text-[13px] text-olive mt-0.5">
                  Recipient:{' '}
                  <strong className="text-ink font-medium">
                    {activeTouch.recipientName || 'UNFILLED ROLE — DO NOT SEND'}
                  </strong>
                  {activeTouch.recipientTitle ? ` · ${activeTouch.recipientTitle}` : ''}
                </div>
              </div>

              {activeTouch.status !== 'blocked_unfilled_role' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sand text-ink text-[12.5px] font-medium hover:bg-ink hover:text-ivory transition-colors"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied Draft' : 'Copy for Manual Send'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleApprove(activeTouch.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] font-medium transition-colors ${
                      isApproved
                        ? 'bg-forest text-white'
                        : 'bg-white border border-forest text-forest hover:bg-forest-soft'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isApproved ? 'Approved (Human Reviewed)' : 'Approve Draft'}
                  </button>
                </div>
              )}
            </div>

            <div className="p-6 space-y-5">
              {/* Threading & Sequencing Continuity */}
              <div className="rounded-xl bg-parchment/80 border border-borderwarm px-4 py-3 text-[12.5px] space-y-1">
                <div>
                  <span className="font-semibold text-ink">Builds on earlier touches:</span>{' '}
                  <span className="text-olive">{activeTouch.buildsOnNote}</span>
                </div>
                <div>
                  <span className="font-semibold text-ink">Send trigger &amp; consent rule:</span>{' '}
                  <span className="text-olive">{activeTouch.triggerRule}</span>
                </div>
              </div>

              {activeTouch.status === 'blocked_unfilled_role' ? (
                <div className="rounded-xl bg-amberline-soft/40 border border-amberline/35 p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-amberline font-semibold text-[14px]">
                    <Lock className="w-4 h-4" />
                    Touch Blocked — Verified Stakeholder Required First
                  </div>
                  <p className="text-[13px] text-ink">
                    Per anti-hallucination rules, this orchestrator never invents an executive name. Fill this role via referral or statutory filing before unlocking this touch:
                  </p>
                  {memberForTouch?.unfilledDiscoveryPlan && (
                    <ul className="list-disc pl-5 text-[12.5px] text-olive space-y-1">
                      <li>{memberForTouch.unfilledDiscoveryPlan.referralSuggestion}</li>
                      <li>{memberForTouch.unfilledDiscoveryPlan.publicRegistryCheck}</li>
                    </ul>
                  )}
                </div>
              ) : (
                <>
                  {/* Editable Draft Area */}
                  <div className="space-y-3">
                    {activeTouch.channel !== 'LinkedIn' && (
                      <div>
                        <label className="block font-mono text-[10.5px] uppercase tracking-[0.08em] text-stone font-semibold mb-1">
                          Subject Line (Editable Draft)
                        </label>
                        <input
                          type="text"
                          value={currentSubject}
                          onChange={(e) =>
                            onEditDraft(activeTouch.id, {
                              subject: e.target.value,
                              body: currentBody,
                            })
                          }
                          className="w-full rounded-xl border border-borderwarm bg-ivory px-3.5 py-2 text-[14px] text-ink font-medium focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
                        />
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-stone font-semibold">
                          Message Body (Editable Human-Review Draft)
                        </label>
                        <span className="font-mono text-[11px] text-olive">
                          {wordCount} words · {charCount} chars
                          {activeTouch.draft?.criticScore != null
                            ? ` · Critic ${activeTouch.draft.criticScore}/5`
                            : ''}
                        </span>
                      </div>
                      <textarea
                        rows={7}
                        value={currentBody}
                        onChange={(e) =>
                          onEditDraft(activeTouch.id, {
                            subject: currentSubject,
                            body: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-borderwarm bg-white px-4 py-3 text-[14px] leading-relaxed text-ink focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
                      />
                    </div>
                  </div>

                  {/* Deterministic Compliance & Quality Checks */}
                  {activeTouch.draft && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-xl bg-ivory border border-borderwarm p-4">
                        <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-forest font-semibold mb-2.5">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Code-Enforced Quality &amp; Consent Gates
                        </div>
                        <ul className="space-y-2">
                          {activeTouch.draft.complianceChecks.map((c, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-[12px]">
                              {c.passed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-forest shrink-0 mt-0.5" />
                              ) : (
                                <AlertTriangle className="w-3.5 h-3.5 text-terracotta shrink-0 mt-0.5" />
                              )}
                              <div>
                                <div className="font-medium text-ink">{c.rule}</div>
                                <div className="text-olive text-[11.5px]">{c.detail}</div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Linked Grounded Evidence Citations */}
                      <div className="rounded-xl bg-ivory border border-borderwarm p-4">
                        <div className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-stone font-semibold mb-2.5">
                          Grounded Evidence Cited ({activeTouch.draft.evidenceIds.length})
                        </div>
                        <div className="space-y-2.5">
                          {activeTouch.draft.evidenceIds.map((evId) => {
                            const ev = evidenceMap.get(evId);
                            if (!ev) return null;
                            return (
                              <div
                                key={evId}
                                className="rounded-lg bg-white border border-borderwarm p-2.5 text-[12px]"
                              >
                                <div className="flex items-center justify-between gap-2 mb-1">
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
                                <div className="text-ink font-medium">{ev.claim}</div>
                                <div className="text-olive italic text-[11.5px] mt-1 line-clamp-2">
                                  &ldquo;{ev.quote}&rdquo;
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
