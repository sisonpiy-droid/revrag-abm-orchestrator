import { NextResponse } from 'next/server';
import { computeTerritoryProof, listAllAccountPlans } from '@/lib/plan-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const plans = listAllAccountPlans();
  const { overlaps, proof } = computeTerritoryProof(plans);

  return NextResponse.json(
    {
      ok: true,
      liveSearchReady: Boolean(process.env.EXA_API_KEY && process.env.GEMINI_API_KEY),
      offlineCacheMode: process.env.OFFLINE_CACHE === '1',
      plans,
      overlaps,
      proof,
    },
    { headers: { 'cache-control': 'no-store' } }
  );
}
