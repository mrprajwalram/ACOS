'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, Briefcase,
  BookOpen, Users, ScrollText, ShieldCheck,
} from 'lucide-react';

const navItems = [
  { label: 'Dashboard',   href: '/dashboard',   icon: LayoutDashboard },
  { label: 'Engagements', href: '/engagements',  icon: Briefcase },
  { label: 'Reviews',     href: '/reviews',      icon: ShieldCheck },
];

const adminItems = [
  { label: 'Content',     href: '/admin/content', icon: BookOpen },
  { label: 'Users',       href: '/admin/users',   icon: Users },
  { label: 'Audit Logs',  href: '/admin/audit-logs', icon: ScrollText },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-60 flex-col border-r bg-surface-elevated">
      <div className="flex h-16 items-center border-b px-6">
        <span className="text-xl font-bold text-brand">AIDEA</span>
        <span className="ml-2 text-xs text-muted-foreground">by Happiest Minds</span>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
              pathname.startsWith(item.href)
                ? 'bg-brand/10 text-brand'
                : 'text-muted-foreground hover:bg-surface-sunken hover:text-foreground',
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="border-t px-3 py-4">
        <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Admin
        </p>
        {adminItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
              pathname.startsWith(item.href)
                ? 'bg-brand/10 text-brand'
                : 'text-muted-foreground hover:bg-surface-sunken hover:text-foreground',
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        ))}
      </div>
    </aside>
  );
}
