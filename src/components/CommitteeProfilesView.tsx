'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  Search,
  ShieldCheck,
  UserX,
} from 'lucide-react';
import type { AccountPlan, StakeholderProfile } from '@/lib/types';

interface CommitteeProfilesViewProps {
  plan: AccountPlan;
  overlappingNames: Set<string>;
  onJumpToOverlaps: () => void;
  onJumpToDrafts: (roleId: StakeholderProfile['roleId']) => void;
}

export function CommitteeProfilesView({
  plan,
  overlappingNames,
  onJumpToOverlaps,
  onJumpToDrafts,
}: CommitteeProfilesViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Verification Guardrail Callout */}
      <div className="ring-ivory rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-[13px] text-olive">
          <ShieldCheck className="w-4 h-4 text-forest shrink-0" />
          <span>
            <strong className="text-ink font-medium">Epistemic Separation Enforced:</strong> Executive names, titles, and public activity come strictly from literal quote-verified web sources. All priorities and pains below are labeled{' '}
            <span className="font-mono text-[11.5px] px-1.5 py-0.5 rounded bg-amberline-soft text-amberline">
              Likely, based on role and public activity
            </span>{' '}
            — never presented as confirmed fact.
          </span>
        </div>
        <span className="font-mono text-[11.5px] text-forest font-semibold">
          {plan.telemetry.verifiedRolesCount}/4 Verified · {plan.telemetry.candidatesRejectedCount} Rejected by Quote Gate
        </span>
      </div>

      {/* 2x2 Stakeholder Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {plan.committee.map((m) => {
          const isVerified = m.status === 'verified';
          const isOverlap = Boolean(
            m.name && overlappingNames.has(m.name.toLowerCase().trim())
          );

          return (
            <article
              key={m.roleId}
              className="ring-card rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                {/* Top Verified vs Unfilled Band */}
                <div
                  className={`px-5 py-4 border-b border-borderwarm ${
                    isVerified ? 'bg-ivory' : 'bg-amberline-soft/35'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] uppercase tracking-[0.09em] font-semibold text-olive">
                        {m.roleLabel}
                      </span>
                      {isOverlap && (
                        <button
                          type="button"
                          onClick={onJumpToOverlaps}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-terracotta-soft text-terracotta border border-terracotta/30 font-mono text-[10px] font-semibold hover:bg-terracotta hover:text-white transition-colors"
                        >
                          <AlertTriangle className="w-3 h-3" />
                          CROSS-ACCOUNT OVERLAP
                        </button>
                      )}
                    </div>

                    {isVerified ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-forest-soft text-forest font-mono text-[10.5px] font-semibold">
                        <CheckCircle2 className="w-3 h-3" />
                        VERIFIED PUBLIC SOURCE
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amberline-soft text-amberline border border-amberline/30 font-mono text-[10.5px] font-semibold">
                        <UserX className="w-3 h-3" />
                        UNFILLED — NOT INVENTED
                      </span>
                    )}
                  </div>

                  {isVerified ? (
                    <div className="mt-2.5">
                      <h3 className="font-serif text-[23px] font-medium text-ink leading-tight">
                        {m.name}
                      </h3>
                      <p className="text-[13.5px] text-olive mt-0.5">{m.title}</p>
                      <p className="font-mono text-[11px] text-stone mt-1">{m.meddicMapping}</p>
                    </div>
                  ) : (
                    <div className="mt-2.5">
                      <h3 className="font-serif text-[21px] font-medium text-amberline leading-tight">
                        No Verified Public Executive Found
                      </h3>
                      <p className="text-[13px] text-olive mt-1">
                        {m.unfilledDiscoveryPlan?.reason ||
                          'No retrieved source verified a current executive name and title for this role. Name intentionally left blank.'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Body */}
                <div className="p-5 space-y-4">
                  {/* Verified Source Quote OR Unfilled Discovery Kit */}
                  {isVerified && m.sourceQuote ? (
                    <div className="rounded-xl bg-parchment/80 border border-borderwarm p-3.5">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-forest font-semibold">
                          Literal Verified Quote {m.evidenceId ? `[${m.evidenceId}]` : ''}
                        </span>
                        {m.sourceUrl && (
                          <a
                            href={m.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-forest hover:underline truncate max-w-[260px]"
                          >
                            {m.sourceTitle || m.sourceUrl}
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        )}
                      </div>
                      <blockquote className="text-[12.5px] text-ink leading-relaxed italic border-l-2 border-forest/40 pl-3">
                        &ldquo;{m.sourceQuote}&rdquo;
                      </blockquote>

                      {m.publicSignals.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-borderwarm space-y-2">
                          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-stone font-semibold">
                            Verified Public Activity / Press Quotes
                          </div>
                          {m.publicSignals.map((sig) => (
                            <div key={sig.id} className="text-[12px] text-olive">
                              <span className="font-mono text-[10.5px] text-forest mr-1">[{sig.id}]</span>
                              <span className="text-ink font-medium">{sig.summary}</span> — &ldquo;{sig.quote}&rdquo;{' '}
                              <a
                                href={sig.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-forest underline"
                              >
                                source
                              </a>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : m.unfilledDiscoveryPlan ? (
                    <div className="rounded-xl bg-amberline-soft/30 border border-amberline/30 p-4 space-y-2.5">
                      <div className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-amberline font-semibold">
                        How to Fill This Role Without Guessing
                      </div>
                      <div className="text-[12.5px] text-ink">
                        <span className="font-semibold">1. RevRag Customer Referral:</span>{' '}
                        {m.unfilledDiscoveryPlan.referralSuggestion}
                      </div>
                      <div className="text-[12.5px] text-ink">
                        <span className="font-semibold">2. Public Regulatory Filing:</span>{' '}
                        {m.unfilledDiscoveryPlan.publicRegistryCheck}
                      </div>
                      <div className="text-[12.5px] text-ink">
                        <span className="font-semibold">3. Warm Champion Path:</span>{' '}
                        {m.unfilledDiscoveryPlan.championIntroPath}
                      </div>
                      <div className="pt-1">
                        <div className="flex items-center justify-between gap-2 bg-white border border-borderwarm rounded-lg px-3 py-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Search className="w-3.5 h-3.5 text-stone shrink-0" />
                            <code className="font-mono text-[11px] text-olive truncate">
                              {m.unfilledDiscoveryPlan.linkedinBooleanQuery}
                            </code>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              copyText(m.roleId, m.unfilledDiscoveryPlan!.linkedinBooleanQuery)
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sand text-ink text-[11px] font-medium shrink-0 hover:bg-forest hover:text-white transition-colors"
                          >
                            <Copy className="w-3 h-3" />
                            {copiedKey === m.roleId ? 'Copied' : 'Copy Query'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* Inferred Priorities & Pains — EXPLICITLY LABELED */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-amberline shrink-0" />
                      <span className="font-mono text-[10.5px] uppercase tracking-[0.07em] font-semibold text-amberline">
                        {m.inferredDisclaimer} (Inferred — Not Confirmed Fact)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <div className="text-[11.5px] font-semibold text-ink mb-1">
                          Likely Priorities
                        </div>
                        <ul className="space-y-1 text-[12.5px] text-olive list-disc pl-4">
                          {m.likelyPriorities.map((p, idx) => (
                            <li key={idx}>{p}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="text-[11.5px] font-semibold text-ink mb-1">
                          Likely Pain Points
                        </div>
                        <ul className="space-y-1 text-[12.5px] text-olive list-disc pl-4">
                          {m.likelyPainPoints.map((p, idx) => (
                            <li key={idx}>{p}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="rounded-lg bg-forest-soft/55 border border-[#D4E6DF] px-3.5 py-2.5 text-[12.5px] text-ink">
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-forest font-semibold block mb-0.5">
                        RevRag Value Angle
                      </span>
                      {m.revragValueHook}
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Footer */}
              <div className="px-5 py-3 border-t border-borderwarm bg-ivory/60 flex items-center justify-between text-[12px]">
                <span className="font-mono text-[11px] text-stone">
                  {plan.touches.filter((t) => t.roleId === m.roleId).length} sequenced touch(es) assigned
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToDrafts(m.roleId)}
                  className="text-forest font-medium hover:underline"
                >
                  {isVerified ? 'Review draft messages →' : 'View blocked touches →'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Anti-Hallucination Rejected Candidates Audit Log */}
      <div className="ring-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-stone font-semibold">
              Deterministic Verification Gate Audit Log
            </span>
            <h3 className="font-serif text-[18px] font-medium text-ink">
              Rejected / Unproven Candidates ({plan.rejectedCandidates.length})
            </h3>
          </div>
          <span className="font-mono text-[11px] text-olive">
            Code enforces literal quote + name + title + company match
          </span>
        </div>

        {plan.rejectedCandidates.length === 0 ? (
          <p className="text-[13px] text-olive">
            All extracted executive candidates in this run passed literal quote verification against the retrieved documents.
          </p>
        ) : (
          <div className="divide-y divide-borderwarm border border-borderwarm rounded-xl overflow-hidden">
            {plan.rejectedCandidates.map((r, i) => (
              <div key={i} className="px-4 py-2.5 bg-ivory/50 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                <div>
                  <span className="font-semibold text-ink">{r.name}</span>{' '}
                  <span className="text-olive">({r.title})</span>
                  <span className="ml-2 font-mono text-[10.5px] uppercase text-stone">{r.roleId}</span>
                </div>
                <span className="text-terracotta text-[12px]">{r.reason}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
