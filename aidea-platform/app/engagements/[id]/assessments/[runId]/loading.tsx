import { Skeleton } from '@/components/ui/skeleton';

export default function AssessmentRunnerLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-80 rounded-lg" />
    </div>
  );
}
