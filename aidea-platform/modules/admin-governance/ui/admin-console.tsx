'use client';

import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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

const USER_STATUSES = ['ACTIVE', 'INACTIVE', 'SUSPENDED'] as const;

export function AdminConsole({ users }: { users: UserSummary[] }) {
  const [displayedUsers, setDisplayedUsers] = useState(users);
  const [error, setError] = useState<string | null>(null);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<(typeof USER_ROLES)[number]>('VIEWER');
  const [inviting, setInviting] = useState(false);
  const [inviteSent, setInviteSent] = useState(false);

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

  async function updateStatus(userId: string, status: (typeof USER_STATUSES)[number]) {
    const previousUsers = displayedUsers;
    setError(null);
    setDisplayedUsers((current) =>
      current.map((user) => (user.id === userId ? { ...user, status } : user)),
    );

    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        throw new Error('Status update failed');
      }
    } catch {
      setDisplayedUsers(previousUsers);
      setError('Unable to update the status. The previous status was restored.');
    }
  }

  async function handleInvite() {
    setInviting(true);
    setError(null);
    setInviteSent(false);
    try {
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      if (!response.ok) {
        const json = await response.json();
        throw new Error(json.error?.message ?? 'Failed to send invite');
      }
      setInviteEmail('');
      setInviteSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send invite');
    } finally {
      setInviting(false);
    }
  }

  return (
    <div className="space-y-6">
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex items-end gap-2 rounded-md border p-4">
        <div className="flex-1 space-y-1">
          <Label>Invite user by email</Label>
          <Input
            type="email"
            value={inviteEmail}
            onChange={(e) => {
              setInviteEmail(e.target.value);
              setInviteSent(false);
            }}
            placeholder="name@company.com"
          />
        </div>
        <div className="w-56 space-y-1">
          <Label>Role</Label>
          <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as (typeof USER_ROLES)[number])}>
            <SelectTrigger>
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
        </div>
        <Button onClick={() => void handleInvite()} disabled={inviting || !inviteEmail}>
          {inviting ? 'Sending…' : 'Send Invite'}
        </Button>
        {inviteSent ? <p className="text-sm text-muted-foreground">Invite sent.</p> : null}
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead className="w-48">Status</TableHead>
              <TableHead className="w-64">Role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayedUsers.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  <Select
                    value={user.status}
                    onValueChange={(status) =>
                      void updateStatus(user.id, status as (typeof USER_STATUSES)[number])
                    }
                  >
                    <SelectTrigger aria-label={`Status for ${user.name}`}>
                      <SelectValue>
                        <Badge variant={user.status === 'ACTIVE' ? 'default' : 'secondary'}>
                          {user.status}
                        </Badge>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {USER_STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>
                          {status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
