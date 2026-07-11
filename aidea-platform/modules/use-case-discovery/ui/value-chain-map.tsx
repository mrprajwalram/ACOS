import type { ValueChainStage } from '../domain/types';

export function ValueChainMap({ stages }: { stages: ValueChainStage[] }) {
  if (stages.length === 0) return null;

  return (
    <div className="rounded-lg border p-4">
      <h3 className="mb-3 font-semibold">Value Chain</h3>
      <div className="flex flex-wrap items-stretch gap-2">
        {stages.map((stage) => (
          <div key={stage.id} className="min-w-[180px] flex-1 rounded-md border bg-muted/30 p-3">
            <p className="text-sm font-medium">{stage.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">{stage.description}</p>
            {stage.functions.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1">
                {stage.functions.map((fn) => (
                  <span key={fn} className="rounded bg-background px-1.5 py-0.5 text-xs text-muted-foreground">
                    {fn}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
