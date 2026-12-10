import { AbmOrchestratorApp } from '@/components/AbmOrchestratorApp';
import { listAllAccountPlans } from '@/lib/plan-store';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const initialPlans = listAllAccountPlans();
  const liveSearchReady = Boolean(process.env.EXA_API_KEY && process.env.GEMINI_API_KEY);

  return (
    <AbmOrchestratorApp
      initialPlans={initialPlans}
      liveSearchReady={liveSearchReady}
    />
  );
}
