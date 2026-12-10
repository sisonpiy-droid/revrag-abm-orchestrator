'use client';

import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Linkedin,
  Lock,
  Mail,
  ShieldAlert,
  Share2,
} from 'lucide-react';
import type {
  AccountPlan,
  CommitteeRoleId,
  SequenceTouch,
  StakeholderProfile,
  TouchChannel,
} from '@/lib/types';

interface VisualSwimlaneTimelineProps {
  plan: AccountPlan;
  selectedTouchId: string | null;
  approvedTouchIds: Set<string>;
  onSelectTouch: (touch: SequenceTouch) => void;
  onSelectUnfilledRole: (member: StakeholderProfile) => void;
  onOpenCompliancePack: () => void;
}

const WEEK_HEADERS = [
  { week: 1, title: 'Week 1', subtitle: 'Warm Champion on Ops Friction' },
  { week: 2, title: 'Week 2', subtitle: 'Elevate ROI + Arm Tech Lead' },
  { week: 3, title: 'Week 3', subtitle: 'Pre-Empt Risk + Peer Proof' },
  { week: 4, title: 'Week 4', subtitle: 'Joint Demo & Pilot Scope' },
] as const;

const CHANNEL_STYLE: Record<
  TouchChannel,
  { bg: string; text: string; border: string; icon: React.ComponentType<{ className?: string }> }
> = {
  LinkedIn: {
    bg: 'bg-[#EBF2F7]',
    text: 'text-[#1D4E78]',
    border: 'border-[#CBDCE9]',
    icon: Linkedin,
  },
  Email: {
    bg: 'bg-forest-soft',
    text: 'text-forest',
    border: 'border-[#C5DDD3]',
    icon: Mail,
  },
  'Shared Content': {
    bg: 'bg-[#F3EFE6]',
    text: 'text-[#5A4627]',
    border: 'border-[#DFD6C3]',
    icon: Share2,
  },
  'Compliance One-Pager': {
    bg: 'bg-terracotta-soft',
    text: 'text-[#9A3F20]',
    border: 'border-[#E8B8A7]',
    icon: ShieldAlert,
  },
  'Event / Demo Invite': {
    bg: 'bg-[#EFECE6]',
    text: 'text-ink',
    border: 'border-[#D7D2C6]',
    icon: Calendar,
  },
};

const ROLE_ORDER: CommitteeRoleId[] = [
  'champion',
  'economic_buyer',
  'technical_evaluator',
  'risk_compliance',
];

// Deterministic SVG coordinates in normalized 0..1000 x 0..704 viewBox (4 lanes x 176px)
function getTouchAnchor(touch: SequenceTouch, laneIndex: number, siblingIdx: number, siblingTotal: number) {
  const weekColWidth = 250;
  const colStart = (touch.week - 1) * weekColWidth;
  const laneHeight = 176;
  const laneTop = laneIndex * laneHeight;
  const yCenter =
    siblingTotal > 1
      ? laneTop + (siblingIdx === 0 ? 48 : 128)
      : laneTop + laneHeight / 2;
  return { x: colStart + 125, y: yCenter };
}

export function VisualSwimlaneTimeline({
  plan,
  selectedTouchId,
  approvedTouchIds,
  onSelectTouch,
  onSelectUnfilledRole,
  onOpenCompliancePack,
}: VisualSwimlaneTimelineProps) {
  const memberByRole = useMemo(
    () => new Map(plan.committee.map((m) => [m.roleId, m])),
    [plan.committee]
  );

  // Build dependency edges for visual cross-lane flow overlay
  const { anchorMap, edges } = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    ROLE_ORDER.forEach((roleId, laneIdx) => {
      for (let w = 1; w <= 4; w++) {
        const cellTouches = plan.touches.filter((t) => t.roleId === roleId && t.week === w);
        cellTouches.forEach((t, idx) => {
          map.set(t.id, getTouchAnchor(t, laneIdx, idx, cellTouches.length));
        });
      }
    });

    const list: Array<{ from: string; to: string; x1: number; y1: number; x2: number; y2: number; isRisk: boolean }> = [];
    for (const t of plan.touches) {
      const toPt = map.get(t.id);
      if (!toPt) continue;
      // Draw the single primary upstream dependency arc per touch to keep the diagram clean and scannable
      const primaryDep = t.dependsOn[t.dependsOn.length - 1];
      if (!primaryDep) continue;
      const fromPt = map.get(primaryDep);
      if (!fromPt) continue;
      list.push({
        from: primaryDep,
        to: t.id,
        x1: fromPt.x + 22,
        y1: fromPt.y,
        x2: toPt.x - 22,
        y2: toPt.y,
        isRisk: Boolean(t.isPreemptiveRiskMove),
      });
    }
    return { anchorMap: map, edges: list };
  }, [plan.touches]);

  const activeTouchCount = plan.touches.filter((t) => t.status !== 'blocked_unfilled_role').length;
  const blockedTouchCount = plan.touches.length - activeTouchCount;

  return (
    <section className="ring-card rounded-2xl overflow-hidden print-break-avoid">
      {/* Header strip */}
      <div className="px-6 py-4 border-b border-borderwarm bg-ivory flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-forest font-semibold">
              One-Page Visual Swimlane Timeline
            </span>
            <span className="text-borderwarm">·</span>
            <span className="font-mono text-[11px] text-olive">
              4 Weeks · {activeTouchCount} Active Drafts{blockedTouchCount > 0 ? ` · ${blockedTouchCount} Blocked (Unfilled)` : ''}
            </span>
          </div>
          <h2 className="font-serif text-[22px] font-medium text-ink leading-tight mt-0.5">
            Coordinated Multi-Threaded Play — {plan.companyName}
          </h2>
        </div>

        {/* Channel Legend */}
        <div className="flex flex-wrap items-center gap-2">
          {(['LinkedIn', 'Email', 'Shared Content', 'Compliance One-Pager', 'Event / Demo Invite'] as TouchChannel[]).map(
            (ch) => {
              const st = CHANNEL_STYLE[ch];
              const Icon = st.icon;
              return (
                <span
                  key={ch}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${st.bg} ${st.text} ${st.border}`}
                >
                  <Icon className="w-3 h-3" />
                  {ch}
                </span>
              );
            }
          )}
        </div>
      </div>

      {/* Horizontal scroll wrapper for narrow screens */}
      <div className="overflow-x-auto">
        <div className="min-w-[940px]">
          {/* Week Column Header */}
          <div className="grid grid-cols-[230px_1fr] border-b border-borderwarm bg-[#FAF9F4]">
            <div className="px-5 py-3 border-r border-borderwarm flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-stone font-medium">
                Buying Committee Lane
              </span>
            </div>
            <div className="grid grid-cols-4 divide-x divide-borderwarm">
              {WEEK_HEADERS.map((w) => (
                <div key={w.week} className="px-4 py-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-forest font-semibold">
                      {w.title}
                    </span>
                    <span className="font-mono text-[10px] text-stone">
                      Days {(w.week - 1) * 7 + 1}–{w.week * 7}
                    </span>
                  </div>
                  <div className="text-[12px] text-olive mt-0.5">{w.subtitle}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Swimlane Matrix + Background Cross-Lane Dependency SVG */}
          <div className="grid grid-cols-[230px_1fr] relative">
            {/* Left Stakeholder Lane Labels */}
            <div className="divide-y divide-borderwarm border-r border-borderwarm bg-ivory/60">
              {ROLE_ORDER.map((roleId) => {
                const m = memberByRole.get(roleId);
                if (!m) return null;
                const isVerified = m.status === 'verified';
                const isRisk = roleId === 'risk_compliance';
                return (
                  <div
                    key={roleId}
                    className={`px-5 py-4 h-[176px] flex flex-col justify-between ${
                      !isVerified ? 'bg-amberline-soft/35' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] font-semibold text-olive">
                          {m.roleLabel}
                        </span>
                        {isVerified ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-forest-soft text-forest font-mono text-[9.5px] font-semibold">
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            VERIFIED
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amberline-soft text-amberline font-mono text-[9.5px] font-semibold">
                            <AlertTriangle className="w-2.5 h-2.5" />
                            UNFILLED
                          </span>
                        )}
                      </div>

                      {isVerified ? (
                        <div className="mt-1.5">
                          <div className="font-semibold text-[14px] text-ink leading-snug truncate" title={m.name || ''}>
                            {m.name}
                          </div>
                          <div
                            className="text-[11.5px] text-olive leading-snug line-clamp-2 mt-0.5"
                            title={m.title || ''}
                          >
                            {m.title}
                          </div>
                        </div>
                      ) : (
                        <div className="mt-1.5">
                          <div className="text-[13px] font-medium text-amberline leading-snug">
                            No verified name yet
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectUnfilledRole(m)}
                            className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-medium text-ink underline decoration-amberline/60 hover:text-terracotta"
                          >
                            View referral & registry plan
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    {isRisk && (
                      <button
                        type="button"
                        onClick={onOpenCompliancePack}
                        className="text-left inline-flex items-center gap-1 text-[11px] font-medium text-terracotta hover:underline"
                      >
                        <FileText className="w-3 h-3 shrink-0" />
                        Open {plan.regulator} One-Pager
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Right 4x4 Swimlane Canvas with SVG Dependency Threads */}
            <div className="relative bg-white">
              {/* Background SVG Threading Connectors */}
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none z-0"
                viewBox="0 0 1000 704"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <marker
                    id="arrow-thread"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#C4C1B6" />
                  </marker>
                  <marker
                    id="arrow-risk"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="5.5"
                    markerHeight="5.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#C96442" />
                  </marker>
                </defs>
                {edges.map((e) => {
                  const midX = (e.x1 + e.x2) / 2;
                  const pathD = `M ${e.x1} ${e.y1} C ${midX} ${e.y1}, ${midX} ${e.y2}, ${e.x2} ${e.y2}`;
                  return (
                    <path
                      key={`${e.from}-${e.to}`}
                      d={pathD}
                      fill="none"
                      stroke={e.isRisk ? '#D98A6C' : '#D5D2C7'}
                      strokeWidth={e.isRisk ? 2.1 : 1.5}
                      strokeDasharray={e.isRisk ? '5 3' : '4 4'}
                      markerEnd={e.isRisk ? 'url(#arrow-risk)' : 'url(#arrow-thread)'}
                    />
                  );
                })}
              </svg>

              {/* Swimlane Cells */}
              <div className="divide-y divide-borderwarm relative z-10">
                {ROLE_ORDER.map((roleId) => {
                  const member = memberByRole.get(roleId);
                  const isUnfilled = member?.status === 'unfilled';
                  return (
                    <div
                      key={roleId}
                      className={`grid grid-cols-4 divide-x divide-borderwarm/70 h-[176px] ${
                        isUnfilled ? 'bg-amberline-soft/15' : ''
                      }`}
                    >
                      {[1, 2, 3, 4].map((week) => {
                        const cellTouches = plan.touches.filter(
                          (t) => t.roleId === roleId && t.week === week
                        );
                        const compact = cellTouches.length > 1;
                        return (
                          <div
                            key={week}
                            className="p-2 flex flex-col justify-center gap-1.5 relative overflow-hidden"
                          >
                            {cellTouches.map((touch) => {
                              const st = CHANNEL_STYLE[touch.channel];
                              const Icon = st.icon;
                              const isSelected = selectedTouchId === touch.id;
                              const isApproved = approvedTouchIds.has(touch.id);
                              const isBlocked = touch.status === 'blocked_unfilled_role';

                              return (
                                <button
                                  key={touch.id}
                                  type="button"
                                  onClick={() => onSelectTouch(touch)}
                                  className={`w-full text-left rounded-xl transition-all border ${
                                    compact ? 'px-2.5 py-1.5' : 'p-2.5'
                                  } ${
                                    isBlocked
                                      ? 'bg-ivory/95 border-dashed border-amberline/50 hover:border-amberline'
                                      : touch.isPreemptiveRiskMove
                                        ? 'bg-terracotta-soft/95 border-terracotta/50 hover:border-terracotta'
                                        : 'bg-white/95 border-borderwarm hover:border-forest'
                                  } ${
                                    isSelected
                                      ? 'ring-2 ring-forest shadow-sm'
                                      : 'shadow-[0_1px_4px_rgba(20,20,19,0.04)]'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1.5">
                                    <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-ink shrink-0">
                                      <span>{touch.id}</span>
                                      <span className="text-stone font-normal">· D{touch.day}</span>
                                    </span>
                                    <span
                                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium border ${st.bg} ${st.text} ${st.border}`}
                                    >
                                      <Icon className="w-2.5 h-2.5 shrink-0" />
                                      <span className="truncate max-w-[132px]">{touch.channel}</span>
                                    </span>
                                  </div>

                                  <div
                                    className={`${
                                      compact ? 'mt-1 text-[11.5px] truncate' : 'mt-1.5 text-[12.5px] line-clamp-2'
                                    } font-medium text-ink leading-snug`}
                                  >
                                    {touch.theme}
                                  </div>

                                  <div className="mt-1 flex items-center justify-between gap-1 text-[10px] font-mono">
                                    {isBlocked ? (
                                      <span className="inline-flex items-center gap-1 text-amberline font-semibold">
                                        <Lock className="w-2.5 h-2.5" />
                                        Find role first
                                      </span>
                                    ) : isApproved ? (
                                      <span className="inline-flex items-center gap-1 text-forest font-semibold">
                                        <CheckCircle2 className="w-2.5 h-2.5" />
                                        Approved (manual)
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-olive">
                                        <Clock className="w-2.5 h-2.5" />
                                        Human review draft
                                      </span>
                                    )}

                                    {touch.dependsOn.length > 0 && (
                                      <span className="text-stone">
                                        ← {touch.dependsOn[touch.dependsOn.length - 1]}
                                      </span>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sequence & Safety Footer */}
      <div className="px-6 py-3 border-t border-borderwarm bg-ivory flex flex-wrap items-center justify-between gap-3 text-[12px] text-olive">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-terracotta" />
          <span>
            <strong className="text-ink font-medium">Pre-Emptive Blocker Sequence:</strong> Champion warms Week 1 → Economic Buyer ROI &amp; Tech Architecture Week 2 →{' '}
            <strong className="text-terracotta font-medium">{plan.regulator} Compliance One-Pager Week 3 (Pre-Contract)</strong> → Committee Live Demo Week 4.
          </span>
        </div>
        <span className="font-mono text-[11px] text-stone">
          Click any touch node to inspect draft, compliance checks &amp; source quotes · {anchorMap.size} mapped nodes
        </span>
      </div>
    </section>
  );
}
