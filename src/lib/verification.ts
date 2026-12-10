import type {
  AccountPlan,
  CommitteeRoleId,
  ComplianceCheckResult,
  CrossAccountOverlap,
  DraftMessage,
  SequenceTouch,
} from './types';

export interface RetrievedDoc {
  url: string;
  title: string;
  text: string;
  publishedDate?: string | null;
}

export interface CandidatePersonInput {
  roleId: CommitteeRoleId;
  name: string;
  title: string;
  quote: string;
  url: string;
  linkedinUrl?: string | null;
}

export const STOP_WORDS = new Set([
  'ltd',
  'limited',
  'pvt',
  'private',
  'inc',
  'corp',
  'corporation',
  'india',
  'indian',
  'company',
  'group',
  'holdings',
  'services',
  'financial',
  'finance',
  'bank',
  'insurance',
  'general',
  'life',
  'capital',
  'the',
  'and',
  'of',
  'for',
  'co',
]);

const TITLE_SYNONYMS: Record<string, string[]> = {
  ceo: ['chief executive officer', 'ceo', 'chief executive'],
  md: ['managing director', 'md', 'md & ceo', 'md and ceo'],
  cfo: ['chief financial officer', 'cfo'],
  coo: ['chief operating officer', 'coo', 'operations'],
  cto: ['chief technology officer', 'cto', 'technology'],
  cio: ['chief information officer', 'cio', 'information officer'],
  ciso: ['chief information security officer', 'ciso', 'information security'],
  cro: ['chief risk officer', 'cro', 'risk officer'],
  cco: ['chief compliance officer', 'cco', 'compliance officer'],
  cdo: ['chief digital officer', 'cdo', 'digital officer', 'head of digital'],
  cbo: ['chief business officer', 'cbo', 'business officer'],
  cxo: ['chief experience officer', 'customer experience', 'cx'],
  dpo: ['data protection officer', 'dpo', 'grievance officer'],
  vp: ['vice president', 'vp', 'svp', 'evp', 'senior vice president', 'executive vice president'],
  head: ['head', 'president', 'director', 'chief', 'lead', 'svp', 'evp'],
};

const PLACEHOLDER_NAME_PATTERNS = [
  /^(tbd|unknown|not found|n\/a|none|placeholder|unfilled|john doe|jane doe|example)/i,
  /\b(head of|chief |director of|vp of|manager|officer|lead|executive|stakeholder|champion|buyer|evaluator)\b/i,
];

const BANNED_PHRASES = [
  'i hope this finds you well',
  'hope this email finds you well',
  'revolutionary',
  'game-changing',
  'game changer',
  'synergy',
  '100% guarantee',
  'guaranteed roi',
  'cutting-edge',
  'seamless integration',
  'delve into',
  'tapestry',
  'i saw you replied',
  'thanks for replying',
  'as we discussed',
  'following up on our call',
  'per our conversation',
];

export function normalizeText(s: string | null | undefined): string {
  return String(s || '')
    .toLowerCase()
    .replace(/[‘’`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeNameKey(name: string): string {
  return normalizeText(name)
    .replace(/^(mr|mrs|ms|dr|shri|smt)\s+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeLinkedinSlug(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = /linkedin\.com\/in\/([a-z0-9-%_]+)/i.exec(url);
  return m ? m[1].toLowerCase().replace(/\/+$/, '') : null;
}

export function companyTokens(companyName: string): string[] {
  const all = normalizeText(companyName)
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  const distinctive = all.filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
  return distinctive.length > 0 ? distinctive : all;
}

export function verifyLiteralQuote(
  quote: string,
  corpusText: string,
  minLen = 12
): boolean {
  const q = normalizeText(quote);
  if (q.length < minLen) return false;
  const hay = normalizeText(corpusText);
  return hay.includes(q);
}

function titleMatchesWindow(title: string, windowText: string): boolean {
  const normWindow = normalizeText(windowText);
  const tokens = normalizeText(title)
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !['of', 'and', 'the', 'at', 'in', 'for', 'to'].includes(t));
  if (tokens.length === 0) return true;

  let matched = 0;
  for (const tok of tokens) {
    if (normWindow.includes(tok)) {
      matched++;
      continue;
    }
    const alts = TITLE_SYNONYMS[tok];
    if (alts && alts.some((a) => normWindow.includes(a))) {
      matched++;
      continue;
    }
    // Check reverse: if token is part of a synonym expansion whose acronym appears in window
    const reverseHit = Object.entries(TITLE_SYNONYMS).some(
      ([abbr, expansions]) =>
        expansions.some((exp) => exp.includes(tok)) &&
        new RegExp(`\\b${abbr}\\b`).test(normWindow)
    );
    if (reverseHit) {
      matched++;
    }
  }
  return matched / tokens.length >= 0.45;
}

export function verifyCandidateStakeholder(
  candidate: CandidatePersonInput,
  companyName: string,
  docs: RetrievedDoc[]
): { ok: true; matchedDoc: RetrievedDoc; verificationNote: string } | { ok: false; reason: string } {
  const rawName = String(candidate?.name || '').trim();
  const rawTitle = String(candidate?.title || '').trim();
  const rawQuote = String(candidate?.quote || '').trim();

  if (!rawName || rawName.split(/\s+/).length < 2) {
    return { ok: false, reason: 'Name must include at least first and last name.' };
  }
  if (PLACEHOLDER_NAME_PATTERNS.some((rx) => rx.test(rawName))) {
    return { ok: false, reason: `Rejected generic/placeholder name "${rawName}".` };
  }
  if (!rawTitle) {
    return { ok: false, reason: 'Missing executive title.' };
  }
  if (normalizeText(rawQuote).length < 12) {
    return { ok: false, reason: 'Source quote too short to verify.' };
  }

  const normQuote = normalizeText(rawQuote);
  const normName = normalizeNameKey(rawName);
  const nameParts = normName.split(/\s+/).filter((p) => p.length >= 2);

  // 1. Literal quote MUST exist in an actually retrieved document
  const matchedDoc = docs.find((d) => normalizeText(d.text).includes(normQuote));
  if (!matchedDoc) {
    return {
      ok: false,
      reason: 'Source quote does not literally appear in any retrieved page (blocked by anti-hallucination gate).',
    };
  }

  // 2. Full name (or all first/last tokens) MUST appear in the verified quote
  const hasFullNameInQuote =
    normQuote.includes(normName) ||
    (nameParts.length >= 2 &&
      normQuote.includes(nameParts[0]) &&
      normQuote.includes(nameParts[nameParts.length - 1]));
  if (!hasFullNameInQuote) {
    return {
      ok: false,
      reason: `Verified quote does not name "${rawName}".`,
    };
  }

  // 3. Company association MUST appear in quote, document title, document URL, or nearby 450-char context
  const normDocText = normalizeText(matchedDoc.text);
  const quoteIdx = normDocText.indexOf(normQuote);
  const localWindow = normDocText.slice(
    Math.max(0, quoteIdx - 450),
    Math.min(normDocText.length, quoteIdx + normQuote.length + 450)
  );
  const docMetaHay = `${normQuote} ${normalizeText(matchedDoc.title)} ${normalizeText(matchedDoc.url)} ${localWindow}`;
  const cTokens = companyTokens(companyName);
  const companyMatched = cTokens.some((tok) => docMetaHay.includes(tok));
  if (!companyMatched) {
    return {
      ok: false,
      reason: `Retrieved source does not link "${rawName}" to ${companyName}.`,
    };
  }

  // 4. Title tokens MUST match the verified quote or tight 220-char surrounding window
  const tightWindow = normDocText.slice(
    Math.max(0, quoteIdx - 180),
    Math.min(normDocText.length, quoteIdx + normQuote.length + 180)
  );
  if (!titleMatchesWindow(rawTitle, `${normQuote} ${tightWindow}`)) {
    return {
      ok: false,
      reason: `Title "${rawTitle}" is not confirmed in the retrieved quote/context.`,
    };
  }

  return {
    ok: true,
    matchedDoc,
    verificationNote: `Literal quote verified in retrieved source (${matchedDoc.url}) confirming name, title, and ${companyName} affiliation.`,
  };
}

export function verifySignalQuote(
  quote: string,
  docs: RetrievedDoc[]
): RetrievedDoc | null {
  const normQ = normalizeText(quote);
  if (normQ.length < 14) return null;
  return docs.find((d) => normalizeText(d.text).includes(normQ)) || null;
}

export function auditDraftMessage(
  touch: Pick<SequenceTouch, 'id' | 'week' | 'channel'>,
  draft: { subject?: string; body: string; evidenceIds: string[] },
  validEvidenceIds: Set<string>
): ComplianceCheckResult[] {
  const body = String(draft.body || '').trim();
  const fullText = `${draft.subject || ''} ${body}`;
  const normFull = normalizeText(fullText);
  const words = body.split(/\s+/).filter(Boolean).length;
  const chars = body.length;

  const checks: ComplianceCheckResult[] = [];

  // 1. Human-review-only lock
  checks.push({
    rule: 'Human-review draft only (no auto-send)',
    passed: true,
    detail: 'Locked as manual review draft; auto-send disabled by architecture.',
  });

  // 2. Conciseness / Channel length gate
  if (touch.channel === 'LinkedIn') {
    const ok = chars <= 340;
    checks.push({
      rule: 'LinkedIn character limit (<=340 chars)',
      passed: ok,
      detail: `${chars} chars (${words} words).`,
    });
  } else {
    const maxW = touch.channel === 'Compliance One-Pager' ? 140 : 110;
    const ok = words <= maxW && words >= 18;
    checks.push({
      rule: `Concise length (18-${maxW} words)`,
      passed: ok,
      detail: `${words} words.`,
    });
  }

  // 3. Banned hype & fabricated-reply guard
  const hitBanned = BANNED_PHRASES.filter((p) => normFull.includes(normalizeText(p)));
  checks.push({
    rule: 'No hype / AI-slop / fake reply claims',
    passed: hitBanned.length === 0,
    detail: hitBanned.length === 0 ? 'Clean plain-English tone.' : `Flagged phrase(s): ${hitBanned.join(', ')}`,
  });

  // 4. Evidence citation validity
  const cited = draft.evidenceIds || [];
  const unknown = cited.filter((id) => !validEvidenceIds.has(id));
  checks.push({
    rule: 'Grounded in verified evidence IDs',
    passed: unknown.length === 0 && cited.length > 0,
    detail:
      unknown.length > 0
        ? `Unknown citation(s): ${unknown.join(', ')}`
        : cited.length > 0
          ? `Cites ${cited.join(', ')}.`
          : 'No evidence ID attached.',
  });

  // 5. Cold email #1 deliverability (no raw http links in Week 1 cold email)
  if (touch.week === 1 && touch.channel === 'Email') {
    const hasLink = /https?:\/\/|www\./i.test(body);
    checks.push({
      rule: 'Week 1 cold email link-free deliverability',
      passed: !hasLink,
      detail: hasLink ? 'Remove URL from first cold email to protect deliverability.' : 'Zero links in first cold email.',
    });
  }

  return checks;
}

export function auditSequenceCadence(touches: SequenceTouch[]): {
  maxTouchesPerStakeholder: number;
  minSpacingHours: number;
  cadenceCompliant: boolean;
} {
  const byRole = new Map<CommitteeRoleId, number[]>();
  for (const t of touches) {
    if (t.status === 'blocked_unfilled_role') continue;
    const arr = byRole.get(t.roleId) || [];
    arr.push(t.day);
    byRole.set(t.roleId, arr);
  }
  let maxTouches = 0;
  let minSpacingDays = 99;
  for (const days of byRole.values()) {
    days.sort((a, b) => a - b);
    if (days.length > maxTouches) maxTouches = days.length;
    for (let i = 1; i < days.length; i++) {
      minSpacingDays = Math.min(minSpacingDays, days[i] - days[i - 1]);
    }
  }
  const minHours = minSpacingDays === 99 ? 96 : minSpacingDays * 24;
  return {
    maxTouchesPerStakeholder: maxTouches,
    minSpacingHours: minHours,
    cadenceCompliant: maxTouches <= 4 && minHours >= 48,
  };
}

export function detectCrossAccountOverlaps(plans: AccountPlan[]): CrossAccountOverlap[] {
  type Occ = CrossAccountOverlap['occurrences'][number];
  const byName = new Map<string, { displayName: string; occurrences: Occ[]; slugs: Set<string> }>();

  for (const plan of plans) {
    for (const member of plan.committee) {
      if (member.status !== 'verified' || !member.name) continue;
      const key = normalizeNameKey(member.name);
      if (!key) continue;
      const entry = byName.get(key) || {
        displayName: member.name,
        occurrences: [],
        slugs: new Set<string>(),
      };
      // Deduplicate same account
      if (!entry.occurrences.some((o) => o.accountId === plan.id)) {
        entry.occurrences.push({
          accountId: plan.id,
          companyName: plan.companyName,
          roleId: member.roleId,
          roleLabel: member.roleLabel,
          title: member.title || '',
          sourceUrl: member.sourceUrl || '',
          tier: 'primary',
        });
      }
      const slug = normalizeLinkedinSlug(member.linkedinUrl || member.sourceUrl);
      if (slug) entry.slugs.add(slug);
      byName.set(key, entry);
    }

    for (const sec of plan.secondaryStakeholders || []) {
      if (!sec?.name) continue;
      const key = normalizeNameKey(sec.name);
      if (!key) continue;
      const entry = byName.get(key) || {
        displayName: sec.name,
        occurrences: [],
        slugs: new Set<string>(),
      };
      if (!entry.occurrences.some((o) => o.accountId === plan.id)) {
        entry.occurrences.push({
          accountId: plan.id,
          companyName: plan.companyName,
          roleId: sec.roleId,
          roleLabel: `${sec.roleLabel} (Verified Group/Board)`,
          title: sec.title || '',
          sourceUrl: sec.sourceUrl || '',
          tier: 'secondary_verified',
        });
      }
      byName.set(key, entry);
    }
  }

  const overlaps: CrossAccountOverlap[] = [];
  for (const [key, data] of byName.entries()) {
    // Only flag when person appears in 2+ distinct company names
    const uniqueCompanies = new Set(data.occurrences.map((o) => normalizeText(o.companyName)));
    if (uniqueCompanies.size < 2) continue;

    const names = [...new Set(data.occurrences.map((o) => o.companyName))];
    const sharedPrefix =
      names.length >= 2 &&
      companyTokens(names[0]).some((t) => companyTokens(names[1]).includes(t));

    overlaps.push({
      stakeholderName: data.displayName,
      normalizedKey: key,
      matchReason: sharedPrefix ? 'name_and_group' : 'exact_name',
      occurrences: data.occurrences,
      riskNote: sharedPrefix
        ? `${data.displayName} appears across sibling entities (${names.join(' & ')}). Running independent outreach sequences risks double-messaging the same executive with conflicting asks.`
        : `${data.displayName} appears in multiple account plans (${names.join(', ')}). Sending separate automated cadences violates ABM coordination and damages executive trust.`,
      recommendedAction: sharedPrefix
        ? `Consolidate outreach to ${data.displayName} into ONE group-level executive thread: anchor on the primary operating subsidiary first, then mention group-wide deployment efficiency only after Champion traction.`
        : `Verify ${data.displayName}'s current active role before sending; pause duplicate touches in the secondary account plan and use the confirmed relationship as a warm bridge.`,
    });
  }

  return overlaps.sort((a, b) => b.occurrences.length - a.occurrences.length);
}

export function buildDraftObject(
  touch: Pick<SequenceTouch, 'id' | 'week' | 'channel'>,
  raw: {
    subject?: string;
    body: string;
    evidenceIds: string[];
    criticScore?: number | null;
    criticPassed?: boolean;
    criticNotes?: string[];
  },
  validEvidenceIds: Set<string>
): DraftMessage {
  const body = String(raw.body || '').trim();
  const checks = auditDraftMessage(touch, { subject: raw.subject, body, evidenceIds: raw.evidenceIds }, validEvidenceIds);
  const allCodeChecksPass = checks.every((c) => c.passed);
  return {
    subject: raw.subject?.trim() || undefined,
    body,
    wordCount: body.split(/\s+/).filter(Boolean).length,
    charCount: body.length,
    evidenceIds: raw.evidenceIds.filter((id) => validEvidenceIds.has(id)),
    criticScore: raw.criticScore ?? null,
    criticPassed: Boolean(raw.criticPassed ?? true) && allCodeChecksPass,
    criticNotes: raw.criticNotes || [],
    complianceChecks: checks,
    humanReviewRequired: true,
    autoSendAllowed: false,
  };
}
