'use client';

import { GenericError } from '@/components/layout/generic-error';

export default function ReviewsError({ reset }: { error: Error; reset: () => void }) {
  return <GenericError reset={reset} message="Failed to load the review inbox" />;
}
