import { redirect } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { can } from '@/lib/auth/permissions';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/engagement/empty-state';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AuditLogFilterSchema } from '@/modules/admin-governance/domain/schema';
import { getAuditLogs } from '@/modules/admin-governance/service/audit-log-service';

import { AuditLogFilters } from './audit-log-filters';

type PageProps = { searchParams: Promise<Record<string, string | undefined>> };

export default async function AuditLogsPage({ searchParams }: PageProps) {
  const ctx = await resolveAuthContext();
  if (!can(ctx.role, 'read', 'auditLog')) redirect('/dashboard');

  const params = await searchParams;
  const filter = AuditLogFilterSchema.parse({
    ...(params.entityType ? { entityType: params.entityType } : {}),
    ...(params.actorUserId ? { actorUserId: params.actorUserId } : {}),
  });
  const logs = await getAuditLogs(ctx.tenantId, filter, ctx);

  return (
    <div className="space-y-6">
      <PageHeader title="Audit Trail" subtitle="Every mutating action taken on this tenant's data" />
      <AuditLogFilters />
      {logs.length === 0 ? (
        <EmptyState message="No audit log entries match these filters" />
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>
                    <Badge variant="outline">{log.action}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {log.entityType} · {log.entityId}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{log.actorUserId}</TableCell>
                  <TableCell className="text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
