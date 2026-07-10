'use client';

import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { UserSummary } from '@/modules/admin-governance/domain/types';

const USER_ROLES = [
  'PLATFORM_ADMIN',
  'CONSULTANT',
  'REVIEWER',
  'ENGAGEMENT_MANAGER',
  'CLIENT_ADMIN',
  'CLIENT_STAKEHOLDER',
  'VIEWER',
] as const;

export function AdminConsole({ users }: { users: UserSummary[] }) {
  const [displayedUsers, setDisplayedUsers] = useState(users);
  const [error, setError] = useState<string | null>(null);

  async function updateRole(userId: string, role: (typeof USER_ROLES)[number]) {
    const previousUsers = displayedUsers;
    setError(null);
    setDisplayedUsers((current) =>
      current.map((user) => (user.id === userId ? { ...user, role } : user)),
    );

    try {
      const response = await fetch('/api/admin/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role }),
      });
      if (!response.ok) {
        throw new Error('Role update failed');
      }
    } catch {
      setDisplayedUsers(previousUsers);
      setError('Unable to update the role. The previous role was restored.');
    }
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-64">Role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayedUsers.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  <Badge variant={user.status === 'ACTIVE' ? 'default' : 'secondary'}>
                    {user.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Select
                    value={user.role}
                    onValueChange={(role) =>
                      void updateRole(user.id, role as (typeof USER_ROLES)[number])
                    }
                  >
                    <SelectTrigger aria-label={`Role for ${user.name}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {USER_ROLES.map((role) => (
                        <SelectItem key={role} value={role}>
                          {role.replaceAll('_', ' ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
