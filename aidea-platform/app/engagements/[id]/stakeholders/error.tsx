'use client';

import { GenericError } from '@/components/layout/generic-error';

export default function StakeholdersError({ reset }: { error: Error; reset: () => void }) {
  return <GenericError reset={reset} message="Failed to load stakeholders" />;
}
