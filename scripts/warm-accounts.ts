import fs from 'node:fs';
import path from 'node:path';
import { orchestrateAccountPlan } from '../src/lib/orchestrator';
import type { AccountPlan, OrchestrateRequest } from '../src/lib/types';
import { detectCrossAccountOverlaps } from '../src/lib/verification';

const TARGETS: OrchestrateRequest[] = [
  {
    companyName: 'Bajaj Finance',
    websiteUrl: 'https://www.bajajfinserv.in',
    vertical: 'lending_nbfc',
    revragFocus: 'Digital lending KYC drop-off recovery and EMI reminder AI voice agents',
  },
  {
    companyName: 'Bajaj Finserv',
    websiteUrl: 'https://www.bajajfinserv.in',
    vertical: 'lending_nbfc',
    revragFocus: 'Group-wide BFSI In-App Co-Pilot across lending, insurance and EMI card journeys',
  },
  {
    companyName: 'L&T Finance',
    websiteUrl: 'https://www.ltfs.com',
    vertical: 'lending_nbfc',
    revragFocus: 'Consumer & rural lending onboarding drop-off recovery and vernacular voice calling (RAISE 26 Top 5 finalist context)',
  },
  {
    companyName: 'HDFC ERGO General Insurance',
    websiteUrl: 'https://www.hdfcergo.com',
    vertical: 'insurance',
    revragFocus: 'Motor & health policy renewal recovery over Voice/WhatsApp and in-app quote completion',
  },
  {
    companyName: 'Bajaj Housing Finance',
    websiteUrl: 'https://www.bajajhousingfinance.in',
    vertical: 'lending_nbfc',
    revragFocus: 'Home loan application document-upload co-pilot and vernacular voice follow-up for dropped applicants',
  },
];

async function main() {
  const outPath = path.join(process.cwd(), 'src', 'data', 'prewarmed-plans.json');
  const plans: AccountPlan[] = [];

  for (const target of TARGETS) {
    console.log(`\n=== Orchestrating LIVE: ${target.companyName} ===`);
    const plan = await orchestrateAccountPlan(target, (ev) => {
      if (ev.type === 'stage') {
        console.log(`  [${ev.stage.toUpperCase()} · ${ev.status}] ${ev.detail}${ev.ms ? ` (${(ev.ms / 1000).toFixed(1)}s)` : ''}`);
      } else if (ev.type === 'log') {
        console.log(`  [LOG] ${ev.message}`);
      }
    });
    plans.push(plan);
    fs.writeFileSync(outPath, JSON.stringify(plans, null, 2), 'utf8');
    console.log(
      `  -> Verified roles: ${plan.telemetry.verifiedRolesCount}/4 | Rejected: ${plan.telemetry.candidatesRejectedCount} | Drafts: ${plan.touches.filter((t) => t.draft).length} | Cost: $${plan.telemetry.estimatedCostUsd}`
    );
    for (const m of plan.committee) {
      console.log(
        `     - ${m.roleLabel}: ${m.status === 'verified' ? `${m.name} (${m.title}) [${m.sourceUrl}]` : 'UNFILLED (flagged, not invented)'}`
      );
    }
  }

  const overlaps = detectCrossAccountOverlaps(plans);
  console.log(`\n=== Cross-Account Overlaps Detected: ${overlaps.length} ===`);
  for (const ov of overlaps) {
    console.log(
      `  * ${ov.stakeholderName}: ${ov.occurrences.map((o) => `${o.companyName} (${o.roleLabel})`).join(' <-> ')}`
    );
  }

  fs.writeFileSync(outPath, JSON.stringify(plans, null, 2), 'utf8');
  console.log(`\nSaved ${plans.length} REAL verified account plans to ${outPath}`);
}

main().catch((err) => {
  console.error('Warm run failed:', err);
  process.exit(1);
});
