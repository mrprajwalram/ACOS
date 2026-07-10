'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function AuditLogFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [entityType, setEntityType] = useState(searchParams.get('entityType') ?? '');
  const [actorUserId, setActorUserId] = useState(searchParams.get('actorUserId') ?? '');

  function applyFilters() {
    const params = new URLSearchParams();
    if (entityType) params.set('entityType', entityType);
    if (actorUserId) params.set('actorUserId', actorUserId);
    router.push(`/admin/audit-logs?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="space-y-1">
        <label className="text-xs text-muted-foreground">Entity type</label>
        <Input
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
          placeholder="e.g. engagement"
          className="w-48"
        />
      </div>
      <div className="space-y-1">
        <label className="text-xs text-muted-foreground">Actor user ID</label>
        <Input
          value={actorUserId}
          onChange={(e) => setActorUserId(e.target.value)}
          placeholder="user id"
          className="w-48"
        />
      </div>
      <Button onClick={applyFilters}>Filter</Button>
    </div>
  );
}
