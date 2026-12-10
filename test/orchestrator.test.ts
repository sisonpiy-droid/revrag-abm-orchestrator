import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPreemptiveComplianceBlocker } from '../src/lib/compliance-builder';
import {
  computeCommitteeReadiness,
  computePilotRoiModel,
  generateStandaloneHtmlBrief,
} from '../src/lib/economics';
import { detectBfsiVertical } from '../src/lib/revrag-context';
import { buildCoordinatedSequence } from '../src/lib/sequence-builder';
import type { AccountPlan, StakeholderProfile } from '../src/lib/types';
import {
  auditDraftMessage,
  auditSequenceCadence,
  detectCrossAccountOverlaps,
  verifyCandidateStakeholder,
} from '../src/lib/verification';

test('anti-hallucination gate: accepts literal quote with name, title, and company', () => {
  const docs = [
    {
      url: 'https://www.bajajfinserv.in/leadership',
      title: 'Bajaj Finance Leadership Team',
      text: 'Rajeev Jain serves as Vice Chairman and Managing Director of Bajaj Finance Limited, leading digital consumer lending growth across India.',
    },
  ];
  const res = verifyCandidateStakeholder(
    {
      roleId: 'economic_buyer',
      name: 'Rajeev Jain',
      title: 'Managing Director',
      quote: 'Rajeev Jain serves as Vice Chairman and Managing Director of Bajaj Finance Limited',
      url: 'https://www.bajajfinserv.in/leadership',
    },
    'Bajaj Finance',
    docs
  );
  assert.equal(res.ok, true);
});

test('anti-hallucination gate: rejects fabricated executive quote not in retrieved corpus', () => {
  const docs = [
    {
      url: 'https://example.com/news',
      title: 'Bajaj Finance Annual Highlights',
      text: 'Bajaj Finance expanded its digital lending footprint across 4,000 Indian locations in FY26.',
    },
  ];
  const res = verifyCandidateStakeholder(
    {
      roleId: 'risk_compliance',
      name: 'Vikram Sharma',
      title: 'Chief Compliance Officer',
      quote: 'Vikram Sharma is the Chief Compliance Officer at Bajaj Finance',
      url: 'https://example.com/news',
    },
    'Bajaj Finance',
    docs
  );
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.match(res.reason, /anti-hallucination/i);
  }
});

test('anti-hallucination gate: rejects placeholder names and cross-company mismatches', () => {
  const docs = [
    {
      url: 'https://otherbank.example/team',
      title: 'Axis Bank Executive Committee',
      text: 'Amitabh Chaudhry is Managing Director and CEO of Axis Bank Limited.',
    },
  ];
  const wrongCompany = verifyCandidateStakeholder(
    {
      roleId: 'economic_buyer',
      name: 'Amitabh Chaudhry',
      title: 'Managing Director and CEO',
      quote: 'Amitabh Chaudhry is Managing Director and CEO of Axis Bank Limited.',
      url: 'https://otherbank.example/team',
    },
    'Bajaj Finance',
    docs
  );
  assert.equal(wrongCompany.ok, false);

  const placeholder = verifyCandidateStakeholder(
    {
      roleId: 'champion',
      name: 'Head of Operations',
      title: 'Head of Operations',
      quote: 'Head of Operations leads the contact centre',
      url: 'https://otherbank.example/team',
    },
    'Axis Bank',
    docs
  );
  assert.equal(placeholder.ok, false);
});

test('cross-account overlap detector flags stakeholder appearing across 2+ account plans', () => {
  const makeMember = (
    roleId: StakeholderProfile['roleId'],
    name: string | null,
    title: string | null
  ): StakeholderProfile => ({
    roleId,
    roleLabel: roleId === 'economic_buyer' ? 'Economic Buyer' : 'Champion',
    roleShortLabel: roleId,
    meddicMapping: roleId,
    status: name ? 'verified' : 'unfilled',
    name,
    title,
    sourceUrl: name ? 'https://example.com/profile' : null,
    sourceTitle: name ? 'Leadership' : null,
    sourceQuote: name ? `${name}, ${title}` : null,
    verificationNote: 'verified',
    publicSignals: [],
    inferredDisclaimer: 'Likely, based on role and public activity',
    likelyPriorities: [],
    likelyPainPoints: [],
    revragValueHook: '',
  });

  const planA = {
    id: 'bajaj-finance-1',
    companyName: 'Bajaj Finance',
    committee: [
      makeMember('economic_buyer', 'Sanjiv Bajaj', 'Chairman'),
      makeMember('champion', 'Anup Saha', 'Deputy Managing Director'),
    ],
  } as unknown as AccountPlan;

  const planB = {
    id: 'bajaj-finserv-2',
    companyName: 'Bajaj Finserv',
    committee: [
      makeMember('economic_buyer', 'Sanjiv Bajaj', 'Chairman and Managing Director'),
      makeMember('champion', null, null),
    ],
  } as unknown as AccountPlan;

  const overlaps = detectCrossAccountOverlaps([planA, planB]);
  assert.equal(overlaps.length, 1);
  assert.equal(overlaps[0].stakeholderName, 'Sanjiv Bajaj');
  assert.equal(overlaps[0].occurrences.length, 2);
  assert.equal(overlaps[0].matchReason, 'name_and_group');
});

test('sequence builder blocks touches for unfilled roles and schedules pre-emptive risk move Week 3', () => {
  const committee: StakeholderProfile[] = [
    {
      roleId: 'champion',
      roleLabel: 'Champion',
      roleShortLabel: 'Champion',
      meddicMapping: 'Champion',
      status: 'verified',
      name: 'Ritu Verma',
      title: 'Head of Customer Experience',
      sourceUrl: 'https://example.com/1',
      sourceTitle: 'Leadership',
      sourceQuote: 'Ritu Verma is Head of Customer Experience',
      verificationNote: 'ok',
      publicSignals: [],
      inferredDisclaimer: 'Likely, based on role and public activity',
      likelyPriorities: [],
      likelyPainPoints: [],
      revragValueHook: '',
    },
    {
      roleId: 'economic_buyer',
      roleLabel: 'Economic Buyer',
      roleShortLabel: 'Economic Buyer',
      meddicMapping: 'EB',
      status: 'unfilled',
      name: null,
      title: null,
      sourceUrl: null,
      sourceTitle: null,
      sourceQuote: null,
      verificationNote: 'unfilled',
      publicSignals: [],
      inferredDisclaimer: 'Likely, based on role and public activity',
      likelyPriorities: [],
      likelyPainPoints: [],
      revragValueHook: '',
    },
    {
      roleId: 'technical_evaluator',
      roleLabel: 'Technical Evaluator',
      roleShortLabel: 'Tech Evaluator',
      meddicMapping: 'Tech',
      status: 'verified',
      name: 'Rohan Mehta',
      title: 'Chief Technology Officer',
      sourceUrl: 'https://example.com/2',
      sourceTitle: 'Tech',
      sourceQuote: 'Rohan Mehta, Chief Technology Officer',
      verificationNote: 'ok',
      publicSignals: [],
      inferredDisclaimer: 'Likely, based on role and public activity',
      likelyPriorities: [],
      likelyPainPoints: [],
      revragValueHook: '',
    },
    {
      roleId: 'risk_compliance',
      roleLabel: 'Risk / Compliance',
      roleShortLabel: 'Risk & Compliance',
      meddicMapping: 'Risk',
      status: 'verified',
      name: 'Priya Nair',
      title: 'Chief Risk Officer',
      sourceUrl: 'https://example.com/3',
      sourceTitle: 'Risk',
      sourceQuote: 'Priya Nair, Chief Risk Officer',
      verificationNote: 'ok',
      publicSignals: [],
      inferredDisclaimer: 'Likely, based on role and public activity',
      likelyPriorities: [],
      likelyPainPoints: [],
      revragValueHook: '',
    },
  ];

  const touches = buildCoordinatedSequence('Acme NBFC', 'lending_nbfc', committee);
  assert.equal(touches.length, 9);
  const ebTouches = touches.filter((t) => t.roleId === 'economic_buyer');
  assert.ok(ebTouches.every((t) => t.status === 'blocked_unfilled_role'));

  const riskMove = touches.find((t) => t.isPreemptiveRiskMove);
  assert.ok(riskMove);
  assert.equal(riskMove.week, 3);
  assert.equal(riskMove.channel, 'Compliance One-Pager');

  const cadence = auditSequenceCadence(touches);
  assert.equal(cadence.cadenceCompliant, true);
  assert.ok(cadence.minSpacingHours >= 48);
});

test('draft compliance gate catches hype, fake replies, Week 1 links, and unknown citations', () => {
  const validIds = new Set(['EV-1', 'EV-2']);
  const badChecks = auditDraftMessage(
    { id: 'T2', week: 1, channel: 'Email' },
    {
      subject: 'quick note',
      body: 'I hope this finds you well! I saw you replied about our revolutionary platform. Check https://spam.example for a 100% guarantee.',
      evidenceIds: ['EV-99'],
    },
    validIds
  );

  assert.equal(
    badChecks.find((c) => c.rule.includes('hype'))?.passed,
    false
  );
  assert.equal(
    badChecks.find((c) => c.rule.includes('evidence'))?.passed,
    false
  );
  assert.equal(
    badChecks.find((c) => c.rule.includes('link-free'))?.passed,
    false
  );
});

test('regulator-specific compliance one-pager adapts across RBI, IRDAI, and SEBI', () => {
  assert.equal(detectBfsiVertical('HDFC ERGO General Insurance'), 'insurance');
  assert.equal(detectBfsiVertical('Motilal Oswal Financial Services'), 'wealth_broking');
  assert.equal(detectBfsiVertical('L&T Finance'), 'lending_nbfc');

  const irdai = buildPreemptiveComplianceBlocker('HDFC ERGO', 'insurance', 'Anuj Tyagi', 'MD & CEO');
  assert.equal(irdai.regulator, 'IRDAI');
  assert.match(irdai.onePager.regulatorFramework, /IRDAI/);
  assert.ok(irdai.onePager.controlMatrix.some((r) => r.epistemicTag === 'CLAIM'));
  assert.ok(irdai.onePager.controlMatrix.some((r) => r.epistemicTag === 'TODO-CONFIRM'));
});

test('pilot ROI model computes break-even inflection and monotonic scenarios in code', () => {
  const res = computePilotRoiModel({
    monthlyDropoffs: 10000,
    recoveryLiftPct: 10,
    marginPerCustomerInr: 2000,
    monthlyPilotCostInr: 400000,
  });
  // Break-even: 400,000 / 2,000 = 200 customers -> 2.0% of 10,000 drop-offs
  assert.equal(res.breakEvenCustomers, 200);
  assert.equal(res.breakEvenRecoveryPct, 2);
  assert.equal(res.recoveredPerMonth, 1000);
  assert.equal(res.monthlyRevenueInr, 2000000);
  assert.equal(res.netMonthlyGainInr, 1600000);
  assert.equal(res.roiMultiple, 5);

  // Zero-lift stress test loses exactly the monthly pilot cost
  assert.equal(res.scenarios[0].netMonthlyGainInr, -400000);
  // Monotonic across conservative -> base -> stretch
  assert.ok(res.scenarios[1].netMonthlyGainInr < res.scenarios[2].netMonthlyGainInr);
  assert.ok(res.scenarios[2].netMonthlyGainInr < res.scenarios[3].netMonthlyGainInr);
});

test('committee readiness rubric sums cleanly and standalone HTML brief escapes hostile text', () => {
  const hostilePlan = {
    id: 'test-xss',
    createdAt: '2026-12-10T10:00:00.000Z',
    companyName: 'Acme <script>alert(1)</script> Finance',
    vertical: 'lending_nbfc',
    verticalLabel: 'Lending / NBFC',
    regulator: 'RBI',
    companySummary: 'Summary text',
    committee: [
      {
        roleId: 'champion',
        roleLabel: 'Champion',
        roleShortLabel: 'Champion',
        meddicMapping: 'Champion',
        status: 'verified',
        name: 'Asha Rao',
        title: 'Head of CX',
        sourceUrl: 'https://example.com',
        sourceTitle: 'Team',
        sourceQuote: 'Asha Rao, Head of CX',
        verificationNote: 'ok',
        publicSignals: [],
        inferredDisclaimer: 'Likely, based on role and public activity',
        likelyPriorities: ['Cut drop-offs'],
        likelyPainPoints: ['KYC friction'],
        revragValueHook: 'In-app co-pilot',
      },
    ],
    touches: [],
    complianceBlocker: buildPreemptiveComplianceBlocker('Acme Finance', 'lending_nbfc', null, null),
    telemetry: {
      verifiedRolesCount: 1,
      unfilledRolesCount: 3,
      candidatesRejectedCount: 0,
      complianceGatesPassed: 10,
      complianceGatesTotal: 10,
      estimatedCostUsd: 0.03,
    },
  } as unknown as AccountPlan;

  const r = computeCommitteeReadiness(hostilePlan, new Set(), 0);
  const sum = r.breakdown.reduce((s, b) => s + b.score, 0);
  assert.equal(r.score, sum);
  assert.ok(r.score >= 0 && r.score <= 100);

  const html = generateStandaloneHtmlBrief(hostilePlan, [], new Set(), {});
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('Human-Review Drafts Only'));
});
