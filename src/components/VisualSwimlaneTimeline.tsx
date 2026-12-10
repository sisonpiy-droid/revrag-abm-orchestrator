'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Linkedin,
  Lock,
  Mail,
  ShieldAlert,
  Share2,
  UserPlus,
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
  suppressedRoles?: Set<CommitteeRoleId>;
  onSelectTouch: (touch: SequenceTouch) => void;
  onUnlockRole: (member: StakeholderProfile) => void;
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
  suppressedRoles = new Set(),
  onSelectTouch,
  onUnlockRole,
  onOpenCompliancePack,
}: VisualSwimlaneTimelineProps) {
  const [hoveredTouchId, setHoveredTouchId] = useState<string | null>(null);

  const memberByRole = useMemo(
    () => new Map(plan.committee.map((m) => [m.roleId, m])),
    [plan.committee]
  );

  // Build dependency edges AND hover causal chain highlight lookup
  const { edges, relatedTouchIds, hoverSummary } = useMemo(() => {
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
      for (const dep of t.dependsOn) {
        const fromPt = map.get(dep);
        if (!fromPt) continue;
        const isPrimary = dep === t.dependsOn[t.dependsOn.length - 1];
        if (!isPrimary && hoveredTouchId !== t.id && hoveredTouchId !== dep) continue;
        list.push({
          from: dep,
          to: t.id,
          x1: fromPt.x + 22,
          y1: fromPt.y,
          x2: toPt.x - 22,
          y2: toPt.y,
          isRisk: Boolean(t.isPreemptiveRiskMove),
        });
      }
    }

    if (!hoveredTouchId) {
      return { edges: list, relatedTouchIds: null, hoverSummary: null };
    }
    const hovered = plan.touches.find((t) => t.id === hoveredTouchId);
    const upstream = hovered?.dependsOn || [];
    const downstream = plan.touches.filter((t) => t.dependsOn.includes(hoveredTouchId)).map((t) => t.id);
    const rel = new Set<string>([hoveredTouchId, ...upstream, ...downstream]);
    const parts: string[] = [];
    if (upstream.length) parts.push(`builds on ${upstream.join(', ')}`);
    if (downstream.length) parts.push(`unlocks ${downstream.join(', ')}`);
    return {
      edges: list,
      relatedTouchIds: rel,
      hoverSummary: hovered ? `${hovered.id} (${hovered.theme}): ${parts.join(' · ') || 'opening anchor touch'}` : null,
    };
  }, [plan.touches, hoveredTouchId]);

  const activeTouches = plan.touches.filter(
    (t) => t.status !== 'blocked_unfilled_role' && !suppressedRoles.has(t.roleId)
  );
  const blockedTouchCount = plan.touches.filter((t) => t.status === 'blocked_unfilled_role').length;
  const approvedCount = activeTouches.filter((t) => approvedTouchIds.has(t.id)).length;
  const reviewPct = activeTouches.length ? Math.round((approvedCount / activeTouches.length) * 100) : 0;

  return (
    <section className="ring-card rounded-2xl overflow-hidden print-break-avoid">
      {/* Header strip */}
      <div className="px-6 py-4 border-b border-borderwarm bg-ivory flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-forest font-semibold">
              One-Page Visual Swimlane Timeline
            </span>
            <span className="text-borderwarm">·</span>
            <span className="font-mono text-[11px] text-olive">
              4 Weeks · {activeTouches.length} Active Drafts{blockedTouchCount > 0 ? ` · ${blockedTouchCount} Blocked (Unfilled)` : ''}
            </span>
            <span className="text-borderwarm hidden sm:inline">·</span>
            <span className="font-mono text-[11px] text-forest font-medium hidden sm:inline">
              {approvedCount}/{activeTouches.length} Human-Approved ({reviewPct}%)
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

      {/* Interactive Hover Thread Strip + Review Progress */}
      <div className="px-6 py-2 border-b border-borderwarm bg-[#FAF9F4] flex flex-wrap items-center justify-between gap-3 text-[11.5px] no-print">
        {hoverSummary ? (
          <div className="font-mono text-forest font-medium flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-forest" />
            <span>Causal Thread: {hoverSummary}</span>
          </div>
        ) : (
          <div className="text-olive">
            Hover any touch card to illuminate its multi-week causal thread across roles · Click to inspect or edit draft.
          </div>
        )}
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="font-mono text-[10.5px] text-stone">
            Max 3 emails/person · &ge;48h spacing · Zero auto-send
          </span>
          <div className="w-20 h-1.5 rounded-full bg-sand overflow-hidden hidden sm:block">
            <div className="h-full bg-forest transition-all duration-300" style={{ width: `${reviewPct}%` }} />
          </div>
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
                const isSuppressed = suppressedRoles.has(roleId);
                const isRisk = roleId === 'risk_compliance';
                return (
                  <div
                    key={roleId}
                    className={`px-5 py-4 h-[176px] flex flex-col justify-between ${
                      isSuppressed ? 'bg-terracotta-soft/35' : !isVerified ? 'bg-amberline-soft/35' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] font-semibold text-olive">
                          {m.roleLabel}
                        </span>
                        {isSuppressed ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-terracotta-soft text-terracotta font-mono text-[9.5px] font-semibold">
                            <Ban className="w-2.5 h-2.5" />
                            OPT-OUT
                          </span>
                        ) : isVerified ? (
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
                          <div
                            className={`font-semibold text-[14px] leading-snug truncate ${
                              isSuppressed ? 'text-stone line-through' : 'text-ink'
                            }`}
                            title={m.name || ''}
                          >
                            {m.name}
                          </div>
                          <div
                            className="text-[11.5px] text-olive leading-snug line-clamp-2 mt-0.5"
                            title={m.title || ''}
                          >
                            {isSuppressed ? 'All touches suppressed (opt-out enforced)' : m.title}
                          </div>
                        </div>
                      ) : (
                        <div className="mt-1.5 space-y-2">
                          <div className="text-[13px] font-medium text-amberline leading-snug">
                            Not invented — referral needed
                          </div>
                          <button
                            type="button"
                            onClick={() => onUnlockRole(m)}
                            className="no-print inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-forest text-white text-[11px] font-medium hover:bg-ink transition-colors"
                          >
                            <UserPlus className="w-3 h-3" />
                            Fill via Referral &amp; Unlock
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

            {/* Right 4x4 Swimlane Canvas with Interactive SVG Dependency Threads */}
            <div className="relative bg-white">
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
                    id="arrow-active"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#1B4D3E" />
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
                  const isHighlighted =
                    hoveredTouchId !== null && (e.from === hoveredTouchId || e.to === hoveredTouchId);
                  const isDimmed = hoveredTouchId !== null && !isHighlighted;
                  return (
                    <path
                      key={`${e.from}-${e.to}`}
                      d={pathD}
                      fill="none"
                      stroke={
                        isHighlighted
                          ? e.isRisk
                            ? '#C96442'
                            : '#1B4D3E'
                          : e.isRisk
                            ? '#D98A6C'
                            : '#D5D2C7'
                      }
                      strokeWidth={isHighlighted ? 2.8 : e.isRisk ? 2.0 : 1.4}
                      strokeOpacity={isDimmed ? 0.22 : 1}
                      strokeDasharray={isHighlighted ? undefined : e.isRisk ? '5 3' : '4 4'}
                      markerEnd={
                        isHighlighted
                          ? e.isRisk
                            ? 'url(#arrow-risk)'
                            : 'url(#arrow-active)'
                          : e.isRisk
                            ? 'url(#arrow-risk)'
                            : 'url(#arrow-thread)'
                      }
                    />
                  );
                })}
              </svg>

              {/* Swimlane Cells */}
              <div className="divide-y divide-borderwarm relative z-10">
                {ROLE_ORDER.map((roleId) => {
                  const member = memberByRole.get(roleId);
                  const isUnfilled = member?.status === 'unfilled';
                  const isSuppressed = suppressedRoles.has(roleId);
                  return (
                    <div
                      key={roleId}
                      className={`grid grid-cols-4 divide-x divide-borderwarm/70 h-[176px] ${
                        isSuppressed ? 'bg-terracotta-soft/15' : isUnfilled ? 'bg-amberline-soft/15' : ''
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
                              const isDimmed = relatedTouchIds !== null && !relatedTouchIds.has(touch.id);
                              const isRelated =
                                relatedTouchIds !== null &&
                                relatedTouchIds.has(touch.id) &&
                                hoveredTouchId !== touch.id;

                              return (
                                <button
                                  key={touch.id}
                                  type="button"
                                  onMouseEnter={() => setHoveredTouchId(touch.id)}
                                  onMouseLeave={() => setHoveredTouchId(null)}
                                  onClick={() => onSelectTouch(touch)}
                                  className={`w-full text-left rounded-xl transition-all duration-150 border ${
                                    compact ? 'px-2.5 py-1.5' : 'p-2.5'
                                  } ${
                                    isSuppressed
                                      ? 'bg-ivory/80 border-dashed border-terracotta/45 opacity-65'
                                      : isBlocked
                                        ? 'bg-ivory/95 border-dashed border-amberline/50 hover:border-amberline'
                                        : touch.isPreemptiveRiskMove
                                          ? 'bg-terracotta-soft/95 border-terracotta/50 hover:border-terracotta'
                                          : 'bg-white/95 border-borderwarm hover:border-forest'
                                  } ${
                                    isSelected
                                      ? 'ring-2 ring-forest shadow-sm'
                                      : isRelated
                                        ? 'ring-1 ring-forest/70 shadow-sm'
                                        : 'shadow-[0_1px_4px_rgba(20,20,19,0.04)]'
                                  } ${isDimmed ? 'opacity-40' : 'opacity-100'}`}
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
                                    } font-medium leading-snug ${
                                      isSuppressed ? 'line-through text-stone' : 'text-ink'
                                    }`}
                                  >
                                    {touch.theme}
                                  </div>

                                  <div className="mt-1 flex items-center justify-between gap-1 text-[10px] font-mono">
                                    {isSuppressed ? (
                                      <span className="inline-flex items-center gap-1 text-terracotta font-semibold">
                                        <Ban className="w-2.5 h-2.5" />
                                        Opt-out suppressed
                                      </span>
                                    ) : isBlocked ? (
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
      </div>
    </section>
  );
}
