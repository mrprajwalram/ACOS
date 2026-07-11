import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { OrchestratorOutput } from '@/lib/agents/orchestrator/schema';

export function OrchestratorAdvisory({ advisory }: { advisory: OrchestratorOutput }) {
  return (
    <Card className="border-brand/30 bg-brand/5">
      <CardHeader>
        <CardTitle className="text-base">Suggested Next Step</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1 text-sm">
        <p>{advisory.reason}</p>
        {advisory.required_user_action ? (
          <p className="font-medium">{advisory.required_user_action}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
