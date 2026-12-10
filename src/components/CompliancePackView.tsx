'use client';

import React, { useState } from 'react';
import {
  AlertOctagon,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import type { AccountPlan } from '@/lib/types';

interface CompliancePackViewProps {
  plan: AccountPlan;
}

export function CompliancePackView({ plan }: CompliancePackViewProps) {
  const [copied, setCopied] = useState(false);
  const { complianceBlocker: cb } = plan;
  const { onePager } = cb;

  const exportMarkdown = () => {
    const rows = onePager.controlMatrix
      .map((r) => `| ${r.concern} | ${r.revragPosture} | ${r.epistemicTag} | ${r.source} |`)
      .join('\n');
    const md = [
      `# ${onePager.title}`,
      `*${onePager.subtitle}*`,
      '',
      `**Regulator Framework:** ${onePager.regulatorFramework}`,
      `**Pre-Emptive Send Timing:** ${cb.sendTiming}`,
      '',
      '## Executive Summary',
      onePager.executiveSummary,
      '',
      '## Security, Privacy & Regulatory Control Matrix',
      '| Concern | RevRag AI Posture | Tag | Source |',
      '|---|---|---|---|',
      rows,
      '',
      '## Phased Zero-PII-First Deployment Checklist',
      ...onePager.deploymentChecklist.map((c, i) => `${i + 1}. ${c}`),
      '',
      `> ${onePager.humanReviewDisclaimer}`,
    ].join('\n');
    navigator.clipboard?.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Blocker Diagnosis Card */}
      <section className="rounded-2xl bg-terracotta-soft/70 border border-terracotta/35 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.1em] font-semibold text-terracotta">
              <AlertOctagon className="w-3.5 h-3.5" />
              Likely Deal Blocker Spotted · {cb.regulator} Regulated
            </div>
            <h2 className="font-serif text-[25px] font-medium text-ink leading-snug mt-1">
              {cb.blockerTitle}
            </h2>
            <p className="text-[14px] text-ink/85 leading-relaxed mt-2">
              {cb.whyTheyBlock}
            </p>
          </div>

          <div className="rounded-xl bg-white border border-terracotta/30 p-4 min-w-[240px] max-w-xs">
            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-terracotta font-semibold">
              Pre-Emptive Counter-Move
            </div>
            <div className="text-[13.5px] font-semibold text-ink mt-1">
              {cb.preemptiveMoveTitle}
            </div>
            <div className="text-[12px] text-olive mt-1.5">{cb.sendTiming}</div>
          </div>
        </div>
      </section>

      {/* Printable / Copyable One-Pager Artifact */}
      <article className="ring-card rounded-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-borderwarm bg-ivory flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-forest font-semibold">
              Pre-Contract Compliance One-Pager Artifact
            </span>
            <h3 className="font-serif text-[24px] font-medium text-ink leading-tight mt-0.5">
              {onePager.title}
            </h3>
            <p className="text-[13px] text-olive mt-0.5">{onePager.subtitle}</p>
          </div>

          <div className="flex items-center gap-2 no-print">
            <button
              type="button"
              onClick={exportMarkdown}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sand text-ink text-[12.5px] font-medium hover:bg-ink hover:text-ivory transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied Markdown' : 'Copy One-Pager'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-forest text-white text-[12.5px] font-medium hover:bg-ink transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl bg-parchment/80 border border-borderwarm p-4 md:col-span-2">
              <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-stone font-semibold mb-1">
                Executive Context
              </div>
              <p className="text-[13.5px] text-ink leading-relaxed">{onePager.executiveSummary}</p>
            </div>
            <div className="rounded-xl bg-ivory border border-borderwarm p-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-stone font-semibold mb-1">
                Applicable Regulatory Scope
              </div>
              <p className="text-[13px] font-medium text-ink leading-relaxed">
                {onePager.regulatorFramework}
              </p>
            </div>
          </div>

          {/* Control Matrix */}
          <div>
            <h4 className="font-mono text-[11px] uppercase tracking-[0.09em] text-olive font-semibold mb-2.5">
              Security, Privacy &amp; Regulatory Control Matrix
            </h4>
            <div className="overflow-x-auto border border-borderwarm rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-ivory border-b border-borderwarm text-[11px] font-mono uppercase tracking-[0.06em] text-stone">
                    <th className="py-3 px-4 w-[24%]">BFSI Risk Concern</th>
                    <th className="py-3 px-4 w-[48%]">RevRag AI Posture</th>
                    <th className="py-3 px-4 w-[12%]">Status Tag</th>
                    <th className="py-3 px-4 w-[16%]">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderwarm text-[13px]">
                  {onePager.controlMatrix.map((row, idx) => (
                    <tr key={idx} className="bg-white">
                      <td className="py-3 px-4 font-medium text-ink align-top">{row.concern}</td>
                      <td className="py-3 px-4 text-olive leading-relaxed align-top">
                        {row.revragPosture}
                      </td>
                      <td className="py-3 px-4 align-top">
                        <span
                          className={`inline-block font-mono text-[10.5px] font-semibold px-2 py-0.5 rounded ${
                            row.epistemicTag === 'TODO-CONFIRM'
                              ? 'bg-amberline-soft text-amberline'
                              : row.epistemicTag === 'CLAIM'
                                ? 'bg-[#EBF2F7] text-[#1D4E78]'
                                : 'bg-forest-soft text-forest'
                          }`}
                        >
                          {row.epistemicTag}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[12px] text-stone align-top break-all">
                        {row.source.startsWith('http') ? (
                          <a
                            href={row.source}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-forest underline"
                          >
                            revrag.ai
                          </a>
                        ) : (
                          row.source
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Phased Zero-PII Checklist */}
          <div className="rounded-xl bg-ivory border border-borderwarm p-5">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-forest font-semibold mb-3">
              <FileCheck2 className="w-4 h-4" />
              Phased Zero-PII-First Pilot Rollout (Low-Friction Path Past InfoSec)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {onePager.deploymentChecklist.map((step, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2.5 bg-white border border-borderwarm rounded-xl p-3.5 text-[12.5px] text-ink"
                >
                  <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                  <span>{step}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Honest Disclaimer */}
          <div className="rounded-lg bg-amberline-soft/45 border border-amberline/30 px-4 py-2.5 flex items-center gap-2 text-[12px] text-ink">
            <ShieldAlert className="w-4 h-4 text-amberline shrink-0" />
            <span>{onePager.humanReviewDisclaimer}</span>
          </div>
        </div>
      </article>
    </div>
  );
}
