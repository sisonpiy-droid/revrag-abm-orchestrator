import fs from 'node:fs';
import path from 'node:path';
import prewarmedRaw from '@/data/prewarmed-plans.json';
import type { AccountPlan } from './types';
import { detectCrossAccountOverlaps } from './verification';

const LIVE_RUNS_DIR = process.env.VERCEL
  ? path.join('/tmp', 'revrag-abm-runs')
  : path.join(process.cwd(), 'data', 'live-runs');

const PREWARMED_PLANS = (Array.isArray(prewarmedRaw) ? prewarmedRaw : []) as unknown as AccountPlan[];

export function listAllAccountPlans(): AccountPlan[] {
  const livePlans: AccountPlan[] = [];
  const seenIds = new Set<string>();

  // 1. Live runs first (newest-first)
  try {
    if (fs.existsSync(LIVE_RUNS_DIR)) {
      const files = fs
        .readdirSync(LIVE_RUNS_DIR)
        .filter((f) => f.endsWith('.json'))
        .sort()
        .reverse();
      for (const f of files) {
        try {
          const parsed = JSON.parse(
            fs.readFileSync(path.join(LIVE_RUNS_DIR, f), 'utf8')
          ) as AccountPlan;
          if (parsed && parsed.id && !seenIds.has(parsed.id)) {
            seenIds.add(parsed.id);
            livePlans.push(parsed);
          }
        } catch {
          // skip corrupt file
        }
      }
    }
  } catch {
    // ignore read errors
  }

  livePlans.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // 2. Append committed pre-warmed real accounts in flagship order (Bajaj Finance -> Bajaj Finserv -> L&T Finance -> HDFC ERGO -> Bajaj Housing Finance)
  const prewarmedOrdered: AccountPlan[] = [];
  for (const p of PREWARMED_PLANS) {
    if (p && p.id && !seenIds.has(p.id)) {
      seenIds.add(p.id);
      prewarmedOrdered.push(p);
    }
  }

  return [...livePlans, ...prewarmedOrdered];
}

export function saveAccountPlan(plan: AccountPlan): void {
  try {
    fs.mkdirSync(LIVE_RUNS_DIR, { recursive: true });
    const file = path.join(LIVE_RUNS_DIR, `${plan.id}.json`);
    fs.writeFileSync(file, JSON.stringify(plan, null, 2), 'utf8');
  } catch {
    // non-fatal on read-only environments
  }
}

export function computeTerritoryProof(plans: AccountPlan[]) {
  const overlaps = detectCrossAccountOverlaps(plans);
  const totalAccounts = plans.length;
  const totalRoleSlots = totalAccounts * 4;
  const totalVerifiedRoles = plans.reduce((s, p) => s + p.telemetry.verifiedRolesCount, 0);
  const totalUnfilledRoles = plans.reduce((s, p) => s + p.telemetry.unfilledRolesCount, 0);
  const totalRejectedCandidates = plans.reduce((s, p) => s + p.telemetry.candidatesRejectedCount, 0);
  const totalDrafts = plans.reduce(
    (s, p) => s + p.touches.filter((t) => Boolean(t.draft)).length,
    0
  );
  const totalGatesPassed = plans.reduce((s, p) => s + p.telemetry.complianceGatesPassed, 0);
  const totalGates = plans.reduce((s, p) => s + p.telemetry.complianceGatesTotal, 0);
  const avgDurationMs = totalAccounts
    ? Math.round(plans.reduce((s, p) => s + p.telemetry.durationMs, 0) / totalAccounts)
    : 0;
  const avgCostUsd = totalAccounts
    ? Number(
        (
          plans.reduce((s, p) => s + p.telemetry.estimatedCostUsd, 0) / totalAccounts
        ).toFixed(4)
      )
    : 0;
  const criticScores = plans
    .map((p) => p.telemetry.criticAvgScore)
    .filter((n): n is number => typeof n === 'number');
  const avgCriticScore = criticScores.length
    ? Number((criticScores.reduce((a, b) => a + b, 0) / criticScores.length).toFixed(2))
    : null;

  return {
    overlaps,
    proof: {
      totalAccounts,
      totalRoleSlots,
      totalVerifiedRoles,
      totalUnfilledRoles,
      verifiedCoveragePct: totalRoleSlots ? Math.round((totalVerifiedRoles / totalRoleSlots) * 100) : 0,
      totalRejectedCandidates,
      totalDrafts,
      compliancePassPct: totalGates ? Math.round((totalGatesPassed / totalGates) * 100) : 100,
      totalGatesPassed,
      totalGates,
      avgDurationSec: Number((avgDurationMs / 1000).toFixed(1)),
      avgCostUsd,
      avgCostInr: Number((avgCostUsd * 85).toFixed(2)),
      avgCriticScore,
      overlappingStakeholdersCount: overlaps.length,
    },
  };
}
