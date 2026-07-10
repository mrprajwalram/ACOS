import { redirect } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { PageHeader } from '@/components/layout/page-header';
import { AdminConsole } from '@/modules/admin-governance/ui/admin-console';
import { userService } from '@/modules/admin-governance/service/user-service';

export default async function AdminUsersPage() {
  const ctx = await resolveAuthContext();
  if (ctx.role !== 'PLATFORM_ADMIN') redirect('/dashboard');

  const users = await userService.listUsers(ctx);

  return (
    <div className="space-y-6">
      <PageHeader title="User Management" subtitle="Manage roles for users in your organization" />
      <AdminConsole users={users} />
    </div>
  );
}
