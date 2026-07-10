import { Skeleton } from '@/components/ui/skeleton';

export default function ReviewDetailLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-96 rounded-lg" />
      <Skeleton className="h-32 rounded-lg" />
    </div>
  );
}
