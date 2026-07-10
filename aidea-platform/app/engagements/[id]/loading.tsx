import { Skeleton } from '@/components/ui/skeleton';

export default function EngagementHubLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-6 w-72" />
      <Skeleton className="h-10 w-96" />
      <div className="grid grid-cols-3 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
