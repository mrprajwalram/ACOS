'use client';

export function GenericError({ reset, message }: { reset: () => void; message: string }) {
  return (
    <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-8 text-center">
      <h1 className="text-xl font-semibold">{message}</h1>
      <p className="mt-2 text-sm text-muted-foreground">Something went wrong loading this page.</p>
      <button
        onClick={() => reset()}
        className="mt-4 rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark"
      >
        Retry
      </button>
    </div>
  );
}
