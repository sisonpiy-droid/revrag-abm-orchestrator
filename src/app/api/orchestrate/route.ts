import { orchestrateAccountPlan } from '@/lib/orchestrator';
import { saveAccountPlan } from '@/lib/plan-store';
import type { OrchestrateRequest, StreamEvent } from '@/lib/types';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  let body: OrchestrateRequest;
  try {
    body = (await req.json()) as OrchestrateRequest;
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const companyName = String(body?.companyName || '').trim();
  if (!companyName || companyName.length < 2) {
    return Response.json({ error: 'Please provide a target BFSI company name.' }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (ev: StreamEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(ev)}\n`));
        } catch {
          // client disconnected
        }
      };

      try {
        const plan = await orchestrateAccountPlan(
          {
            companyName,
            websiteUrl: body.websiteUrl,
            vertical: body.vertical || 'auto',
            revragFocus: body.revragFocus,
            customProductContext: body.customProductContext,
          },
          send
        );
        saveAccountPlan(plan);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        send({ type: 'error', message: msg });
      } finally {
        try {
          controller.close();
        } catch {
          // ignore
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      'content-type': 'application/x-ndjson; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}
