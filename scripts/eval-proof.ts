import fs from 'node:fs';
import path from 'node:path';
import type { AccountPlan } from '../src/lib/types';
import { auditSequenceCadence, detectCrossAccountOverlaps } from '../src/lib/verification';

const plansPath = path.join(process.cwd(), 'src', 'data', 'prewarmed-plans.json');
const plans = JSON.parse(fs.readFileSync(plansPath, 'utf8')) as AccountPlan[];

const overlaps = detectCrossAccountOverlaps(plans);

let totalRoles = 0;
let verifiedRoles = 0;
let unfilledRoles = 0;
let rejectedTotal = 0;
let totalDrafts = 0;
let totalGatesPassed = 0;
let totalGates = 0;
let allDraftsHumanOnly = true;
let allProfilesLabeledInferred = true;
let allCadencesCompliant = true;
let allHaveComplianceOnePager = true;

for (const p of plans) {
  totalRoles += p.committee.length;
  verifiedRoles += p.telemetry.verifiedRolesCount;
  unfilledRoles += p.telemetry.unfilledRolesCount;
  rejectedTotal += p.telemetry.candidatesRejectedCount;
  totalGatesPassed += p.telemetry.complianceGatesPassed;
  totalGates += p.telemetry.complianceGatesTotal;

  for (const m of p.committee) {
    if (m.inferredDisclaimer !== 'Likely, based on role and public activity') {
      allProfilesLabeledInferred = false;
    }
  }
  for (const t of p.touches) {
    if (t.draft) {
      totalDrafts++;
      if (!t.draft.humanReviewRequired || t.draft.autoSendAllowed) {
        allDraftsHumanOnly = false;
      }
    }
  }
  if (!auditSequenceCadence(p.touches).cadenceCompliant) {
    allCadencesCompliant = false;
  }
  if (!p.complianceBlocker?.onePager?.controlMatrix?.length) {
    allHaveComplianceOnePager = false;
  }
}

const avgMs = plans.length
  ? Math.round(plans.reduce((s, p) => s + p.telemetry.durationMs, 0) / plans.length)
  : 0;
const avgCost = plans.length
  ? Number((plans.reduce((s, p) => s + p.telemetry.estimatedCostUsd, 0) / plans.length).toFixed(4))
  : 0;

const report = {
  accountsEvaluated: plans.length,
  verifiedRoles: `${verifiedRoles}/${totalRoles} (${totalRoles ? Math.round((verifiedRoles / totalRoles) * 100) : 0}%)`,
  unfilledRolesHonestlyFlagged: unfilledRoles,
  hallucinatedOrUnprovenCandidatesRejected: rejectedTotal,
  totalSequencedDraftsGenerated: totalDrafts,
  codeComplianceGates: `${totalGatesPassed}/${totalGates} (${totalGates ? Math.round((totalGatesPassed / totalGates) * 100) : 0}%)`,
  allDraftsHumanReviewOnly: allDraftsHumanOnly,
  allPrioritiesExplicitlyLabeledInferred: allProfilesLabeledInferred,
  allChannelCadencesCompliant: allCadencesCompliant,
  allAccountsHavePreemptiveComplianceOnePager: allHaveComplianceOnePager,
  crossAccountOverlapsFlagged: overlaps.map((o) => ({
    name: o.stakeholderName,
    accounts: o.occurrences.map((x) => `${x.companyName} (${x.roleLabel})`),
  })),
  avgLatencySeconds: Number((avgMs / 1000).toFixed(1)),
  avgApiCostUsd: avgCost,
  avgApiCostInr: Number((avgCost * 85).toFixed(2)),
};

console.log(JSON.stringify(report, null, 2));
