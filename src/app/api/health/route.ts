import { NextResponse } from 'next/server';
import { computeTerritoryProof, listAllAccountPlans } from '@/lib/plan-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const plans = listAllAccountPlans();
  const { overlaps, proof } = computeTerritoryProof(plans);
  return NextResponse.json(
    {
      ok: true,
      app: 'revrag-abm-orchestrator',
      version: '1.0.0',
      providers: {
        exaConfigured: Boolean(process.env.EXA_API_KEY),
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
        geminiModel: process.env.GEMINI_MODEL || 'gemini-3.6-flash',
        offlineCacheMode: process.env.OFFLINE_CACHE === '1',
      },
      accountsStored: plans.length,
      crossAccountOverlaps: overlaps.length,
      proof,
    },
    { headers: { 'cache-control': 'no-store' } }
  );
}
