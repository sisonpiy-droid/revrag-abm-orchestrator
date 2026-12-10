import type { BfsiVertical, CommitteeRoleId } from './types';

export interface RoleDefinition {
  id: CommitteeRoleId;
  label: string;
  shortLabel: string;
  meddicMapping: string;
  targetTitles: string[];
  searchQueries: (company: string) => string[];
  defaultReferralPath: (company: string) => string;
  publicRegistryHint: (company: string, regulator: string) => string;
  linkedinBoolean: (company: string) => string;
  championIntroPath: string;
}

export const REVRAG_PUBLIC_CONTEXT = {
  company: 'RevRag AI',
  website: 'https://www.revrag.ai',
  hq: 'HSR Layout, Bengaluru, India & Dover, DE, USA',
  positioning:
    'AI Relationship Managers built exclusively for BFSI: screen-aware In-App Co-Pilot SDK (Web, iOS, Android) plus omnichannel Voice & WhatsApp agents (22+ languages, shared memory).',
  products: [
    'In-App Co-Pilot Agent (Web/iOS/Android SDK, reads live screen state, fills fields, guides KYC/onboarding/checkout in real time)',
    'AI Calling & Voice Agents (proactive drop-off recovery, EMI reminders, renewals, pre-sales qualification, 22+ Indian & global languages)',
    'WhatsApp Omnichannel Agents (continues in-app and voice context with one shared customer memory)',
    'Observability & Actionable Analytics (detects rage taps, hesitation, drop-off points, call analytics)',
  ],
  useCases: [
    'Onboarding & KYC drop-off recovery',
    'Abandoned loan / card / policy application recovery',
    'Pre-sales qualification & activation',
    'Collections, EMI reminders & policy renewals',
    'Customer support & servicing deflection',
  ],
  namedCaseStudies: [
    {
      verticals: ['wealth_broking', 'banking'] as BfsiVertical[],
      customer: 'Motilal Oswal (Teji Mandi app)',
      metric: '+12% plan conversions and ~2x query connectivity (vendor claim on revrag.ai)',
      source: 'https://www.revrag.ai/resources/case-studies',
      tag: 'CLAIM' as const,
    },
    {
      verticals: ['lending_nbfc', 'credit_cards'] as BfsiVertical[],
      customer: 'InPrime (RBI-registered NBFC)',
      metric: 'Scaled from 1 to 12+ AI calling agents for EMI reminders, pre-sales and collections while keeping call-centre headcount at 6 (vendor claim on revrag.ai)',
      source: 'https://www.revrag.ai/ai-agents/omnichannel-agents',
      tag: 'CLAIM' as const,
    },
    {
      verticals: ['lending_nbfc', 'fintech_payments', 'insurance'] as BfsiVertical[],
      customer: 'Ring by Kissht',
      metric: '60% of borrowers move forward after speaking with the in-app agent; 16.5% deep engagement (vendor claim on revrag.ai)',
      source: 'https://www.revrag.ai/resources/case-studies',
      tag: 'CLAIM' as const,
    },
  ],
  securityClaims: [
    { claim: 'SOC 2 Type II certified controls', source: 'https://www.revrag.ai' },
    { claim: 'ISO/IEC 27001:2022 information security management', source: 'https://www.revrag.ai' },
    { claim: 'DPDPA-compliant India data residency option & VPC deployment option', source: 'https://www.revrag.ai/ai-agents/omnichannel-agents' },
    { claim: 'TRAI-compliant outbound calling & Official WhatsApp Business API', source: 'https://www.revrag.ai/ai-agents/omnichannel-agents' },
    { claim: 'PII masking observers, AES-256 encryption at rest, TLS 1.2/1.3 in transit, RBAC + MFA, annual VAPT', source: 'https://www.revrag.ai' },
  ],
  momentum: [
    'Top 5 finalist at L&T Finance Pitch Point, RAISE 26 (revrag.ai)',
    '$2.5M seed backed by Accion Ventures (press coverage)',
    'Forward-deployed engineering team builds alongside BFSI product and ops teams',
  ],
  defaultSeedContext:
    'RevRag AI builds AI Relationship Managers exclusively for BFSI (lending, banking, cards, insurance, wealth): an In-App Co-Pilot SDK (Web/iOS/Android) that prevents onboarding/KYC drop-offs inside the app, plus Voice & WhatsApp agents (22+ languages, shared memory) for drop-off recovery, collections, and renewals. Security posture published on revrag.ai includes SOC 2 Type II, ISO 27001:2022, PII masking, India data residency, TRAI-compliant calling, and VPC deployment.',
};

export const VERTICAL_CONFIG: Record<
  BfsiVertical,
  {
    label: string;
    regulator: string;
    typicalDropoffHook: string;
    blockerTitle: string;
    whyTheyBlock: string;
    regulatorFramework: string;
    defaultUseCase: string;
  }
> = {
  lending_nbfc: {
    label: 'Lending / NBFC',
    regulator: 'RBI',
    typicalDropoffHook:
      'Loan application, Video-KYC, bank-statement/AA consent, and eMandate drop-offs plus early-bucket EMI reminder call volume',
    blockerTitle: 'RBI Digital Lending Guidelines, TRAI Outbound Calling Consent & PII Leakage in Voice/SDK',
    whyTheyBlock:
      'BFSI CISO and Chief Compliance Officers routinely stall AI vendor pilots for 3-6 months over three questions: whether borrower PAN/Aadhaar/income data leaves India or trains external LLMs, whether AI outbound calls respect RBI Fair Practices Code (calling hours 8 AM-7 PM, zero harassment) and TRAI DND rules, and whether an in-app SDK can inject unapproved UI or leak session tokens.',
    regulatorFramework: 'RBI Digital Lending Directions, RBI Fair Practices Code, DPDP Act (India), TRAI TCCCPR',
    defaultUseCase: 'KYC/onboarding drop-off recovery + EMI reminder & early-bucket AI calling',
  },
  banking: {
    label: 'Retail & Digital Banking',
    regulator: 'RBI',
    typicalDropoffHook:
      'Savings/FD/credit-line digital onboarding drop-offs, dormant account activation, and high-volume contact-centre servicing calls',
    blockerTitle: 'RBI IT Outsourcing Directions, Core-Banking Isolation & Zero-Retention PII Boundaries',
    whyTheyBlock:
      'Bank Risk/InfoSec committees reject SaaS AI vendors that require core-banking write access or send customer PII to multi-tenant cloud LLMs. Without a VPC deployment option, strict PII masking at the SDK observer layer, and full audit logging, InfoSec blocks procurement before pilot scoping starts.',
    regulatorFramework: 'RBI Master Direction on Outsourcing of IT Services, RBI Cyber Security Framework, DPDP Act',
    defaultUseCase: 'Digital account opening co-pilot + servicing deflection & dormant user re-engagement',
  },
  insurance: {
    label: 'Insurance (General / Life / Health)',
    regulator: 'IRDAI',
    typicalDropoffHook:
      'Policy quote-to-purchase abandonment, health/motor renewal lapses, and multi-language claims status inquiries',
    blockerTitle: 'IRDAI Policyholder Protection, Mis-Selling Guardrails & Mandatory Call Audit Trails',
    whyTheyBlock:
      'Insurance compliance teams worry an AI voice or in-app agent could make unapproved coverage promises (mis-selling), mishandle sensitive health/medical disclosures, or fail IRDAI mandatory call-recording and consent retention audits.',
    regulatorFramework: 'IRDAI Protection of Policyholders Interests Regulations, IRDAI Information & Cyber Security Guidelines, DPDP Act',
    defaultUseCase: 'Renewal lapse recovery over Voice/WhatsApp + in-app quote & claims guidance',
  },
  wealth_broking: {
    label: 'Wealth & Broking',
    regulator: 'SEBI',
    typicalDropoffHook:
      'Demat/KYC onboarding stalls, first-order activation drop-offs, and presales query backlog across regional languages',
    blockerTitle: 'SEBI Advisory vs Execution Boundaries, Unverified Financial Advice Risk & Communication Archival',
    whyTheyBlock:
      'SEBI-regulated brokers and wealth platforms face strict penalties if an AI assistant crosses from factual product guidance into unauthorized investment advice or fails to archive client communications for inspection.',
    regulatorFramework: 'SEBI Cyber Security & Cyber Resilience Framework (CSCRF), SEBI Research/Advisory Guidelines, DPDP Act',
    defaultUseCase: 'Demat/KYC completion co-pilot + first-investment activation & query resolution',
  },
  credit_cards: {
    label: 'Credit Cards & Co-Brand Issuers',
    regulator: 'RBI',
    typicalDropoffHook:
      'Card application Video-KYC abandonment, low 30-day card activation, and first-spend drop-off',
    blockerTitle: 'PCI-DSS Cardholder Data Scope, RBI Credit Card Master Direction & Consent Governance',
    whyTheyBlock:
      'Card-issuer InfoSec teams must guarantee any in-app SDK never captures card numbers, CVV, OTP, or PINs (avoiding PCI-DSS scope creep) and that outbound activation calls comply with RBI unsolicited-credit and TRAI consent rules.',
    regulatorFramework: 'RBI Master Direction on Credit and Debit Card Issuance, PCI-DSS Scope Isolation, TRAI DND, DPDP Act',
    defaultUseCase: 'Card onboarding completion + 30-day activation & first-spend recovery',
  },
  fintech_payments: {
    label: 'Consumer Fintech & Payments',
    regulator: 'RBI + NPCI',
    typicalDropoffHook:
      'UPI/mandate activation friction, cross-sell drop-off from payments into lending/wealth, and support ticket spikes',
    blockerTitle: 'RBI Payment Data Localization, SDK Latency/Crash Risk & Automated Consent Logging',
    whyTheyBlock:
      'High-scale consumer fintech Risk and Engineering leads block third-party SDKs that risk payment-data localization breaches, add mobile bundle bloat, or capture sensitive UPI PIN/OTP screens.',
    regulatorFramework: 'RBI Storage of Payment System Data Directive, NPCI Security Guidelines, DPDP Act',
    defaultUseCase: 'Cross-sell funnel guidance inside app + automated drop-off follow-up',
  },
};

export const COMMITTEE_ROLES: RoleDefinition[] = [
  {
    id: 'champion',
    label: 'Champion',
    shortLabel: 'Champion',
    meddicMapping: 'Champion (Daily Owner — Contact Centre / Ops / Growth / Collections)',
    targetTitles: [
      'Head of Customer Experience',
      'Head of Contact Centre',
      'Chief Operating Officer',
      'Head of Collections',
      'Chief Business Officer',
      'Head of Customer Service',
      'VP Operations',
      'Head of Product',
      'Head of Growth',
    ],
    searchQueries: (company) => [
      `"${company}" ("Head of Customer" OR "Head of Operations" OR "Head of Contact" OR "Chief Operating Officer" OR "Head of Collections" OR "Customer Experience") leadership OR interview OR appointed`,
      `"${company}" ("Head of Product" OR "Chief Business Officer" OR "VP Operations" OR "Customer Service") site:linkedin.com OR press OR interview`,
    ],
    defaultReferralPath: (company) =>
      `Ask an existing RevRag BFSI customer (e.g., ops/collections peers at InPrime, Ring by Kissht, or Motilal Oswal) for a direct intro to ${company}'s Contact Centre, Collections, or Digital Onboarding lead.`,
    publicRegistryHint: (company) =>
      `Scan ${company}'s active job postings for "Contact Centre", "Collections", or "Digital Onboarding" managers — hiring managers often share the post on LinkedIn.`,
    linkedinBoolean: (company) =>
      `"${company}" ("Head of Customer Experience" OR "Head of Contact Centre" OR "Head of Operations" OR "Head of Collections" OR "VP Customer Service")`,
    championIntroPath: 'Direct first-touch anchor — warm via problem-focused onboarding/call-centre friction note.',
  },
  {
    id: 'economic_buyer',
    label: 'Economic Buyer',
    shortLabel: 'Economic Buyer',
    meddicMapping: 'Economic Buyer (Budget Owner — MD / CEO / Chief Digital Officer / CFO)',
    targetTitles: [
      'Managing Director',
      'Chief Executive Officer',
      'Chief Digital Officer',
      'Head of Digital',
      'Chief Financial Officer',
      'Executive Director',
      'Deputy Managing Director',
      'President Digital',
    ],
    searchQueries: (company) => [
      `"${company}" ("Managing Director" OR "CEO" OR "Chief Digital Officer" OR "Head of Digital" OR "CFO") leadership OR board OR annual report`,
      `"${company}" ("Chief Digital" OR "Managing Director" OR "CEO") digital transformation OR AI OR app interview`,
    ],
    defaultReferralPath: (company) =>
      `Request an executive warm introduction via RevRag's BFSI advisors or Accion Ventures / investor network directly to ${company}'s MD, CFO, or Chief Digital Officer.`,
    publicRegistryHint: (company, regulator) =>
      `Check ${company}'s latest Annual Report (Key Managerial Personnel section), BSE/NSE corporate governance filings, or ${regulator} registered entity disclosures for named MD/CEO/CFO.`,
    linkedinBoolean: (company) =>
      `"${company}" ("Managing Director" OR "CEO" OR "Chief Digital Officer" OR "Head of Digital" OR "CFO")`,
    championIntroPath: 'Approach in Week 2 with ROI framing once the Champion sequence is underway (never claim Champion replied unless confirmed).',
  },
  {
    id: 'technical_evaluator',
    label: 'Technical Evaluator',
    shortLabel: 'Tech Evaluator',
    meddicMapping: 'Technical Evaluator (SDK / Architecture / Telephony — CTO / CIO / Head of IT)',
    targetTitles: [
      'Chief Technology Officer',
      'Chief Information Officer',
      'Head of Technology',
      'Head of IT',
      'VP Engineering',
      'Chief Architect',
      'SVP Technology',
      'Head of Engineering',
    ],
    searchQueries: (company) => [
      `"${company}" ("CTO" OR "Chief Technology Officer" OR "CIO" OR "Chief Information Officer" OR "Head of Technology" OR "VP Engineering")`,
      `"${company}" ("Chief Technology Officer" OR "CIO" OR "Head of IT") AI OR cloud OR architecture OR interview`,
    ],
    defaultReferralPath: (company) =>
      `Ask RevRag's forward-deployed engineering team or AWS/GCP BFSI partner solutions architects for a technical peer intro to ${company}'s CTO/CIO or mobile engineering lead.`,
    publicRegistryHint: (company) =>
      `Check ${company}'s engineering blog, FinTech/BFSI tech conference speaker lists (Global Fintech Fest, AWS Summit India), and LinkedIn engineering posts.`,
    linkedinBoolean: (company) =>
      `"${company}" ("CTO" OR "Chief Technology Officer" OR "CIO" OR "Chief Information Officer" OR "VP Engineering" OR "Enterprise Architect")`,
    championIntroPath: 'Ask the Champion who owns mobile SDK reviews and telephony integration; share the non-sales architecture overview first.',
  },
  {
    id: 'risk_compliance',
    label: 'Risk / Compliance',
    shortLabel: 'Risk & Compliance',
    meddicMapping: 'Compliance Gatekeeper / Blocker (CRO / CISO / Chief Compliance Officer / Legal)',
    targetTitles: [
      'Chief Risk Officer',
      'Chief Information Security Officer',
      'CISO',
      'Chief Compliance Officer',
      'Head of Compliance',
      'Company Secretary',
      'General Counsel',
      'Data Protection Officer',
      'Head of Information Security',
    ],
    searchQueries: (company) => [
      `"${company}" ("Chief Risk Officer" OR "Chief Compliance Officer" OR "CISO" OR "Chief Information Security Officer" OR "Company Secretary and Compliance Officer")`,
      `"${company}" ("Chief Risk Officer" OR "Compliance Officer" OR "CISO" OR "Data Protection") annual report OR filing OR appointed`,
    ],
    defaultReferralPath: (company) =>
      `Ask an existing RevRag BFSI customer's InfoSec/Compliance lead who already took RevRag's SDK through infosec review to act as a peer reference for ${company}'s CISO/CRO.`,
    publicRegistryHint: (company, regulator) =>
      `Inspect ${company}'s BSE/NSE statutory filings (named Compliance Officer is mandatory for listed entities), privacy policy (named Grievance/Data Protection Officer), and ${regulator} disclosures.`,
    linkedinBoolean: (company) =>
      `"${company}" ("Chief Risk Officer" OR "CISO" OR "Chief Information Security Officer" OR "Chief Compliance Officer" OR "Data Protection Officer")`,
    championIntroPath: 'Engage pre-emptively in Week 3 with the regulator-tailored Compliance One-Pager BEFORE any commercial/contract conversation starts.',
  },
];

export function detectBfsiVertical(companyName: string, hintText = ''): BfsiVertical {
  const hay = `${companyName} ${hintText}`.toLowerCase();
  if (/(ergo|icici lombard|hdfc life|max life|bajaj allianz|acko|digit insurance|star health|policybazaar|sbi life|tata aia|insur)/.test(hay)) {
    return 'insurance';
  }
  if (/(motilal|zerodha|groww|angel one|upstox|icici direct|kotak securities|iifl securities|sharekhan|wealth|brok|mutual fund|amc)/.test(hay)) {
    return 'wealth_broking';
  }
  if (/(sbi card|credit card|onecard|slice card|amex|american express)/.test(hay)) {
    return 'credit_cards';
  }
  if (/(phonepe|paytm|razorpay|cred|bharatpe|mobikwik|pine labs|payments)/.test(hay)) {
    return 'fintech_payments';
  }
  if (/(hdfc bank|icici bank|axis bank|kotak mahindra bank|sbi |state bank|idfc first|indusind|rbl bank|yes bank|au small finance|federal bank|bank)/.test(hay)) {
    return 'banking';
  }
  return 'lending_nbfc';
}

export function selectCaseStudyForVertical(vertical: BfsiVertical) {
  return (
    REVRAG_PUBLIC_CONTEXT.namedCaseStudies.find((c) => c.verticals.includes(vertical)) ||
    REVRAG_PUBLIC_CONTEXT.namedCaseStudies[1]
  );
}
