'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, Check } from 'lucide-react';
import { setDemoRoleAction } from './set-demo-role-action';
import type { UserRole } from '@/lib/auth/permissions';
import { DEMO_PERSONAS } from '@/lib/auth/demo-config';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';

interface Props {
  currentRole: UserRole;
}

export function DemoRoleSwitcher({ currentRole }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  async function handleSelect(role: UserRole) {
    if (role === currentRole) return;
    await setDemoRoleAction(role);
    startTransition(() => {
      router.refresh();
    });
  }

  const current = DEMO_PERSONAS.find((p) => p.role === currentRole) ?? DEMO_PERSONAS[0]!;

  return (
    <div className="flex items-center gap-2">
      <Badge
        variant="outline"
        className="hidden border-amber-400/60 bg-amber-50 text-amber-700 text-xs sm:flex dark:bg-amber-950 dark:text-amber-300"
      >
        DEMO
      </Badge>
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={isPending}
          className="flex h-8 items-center gap-2 rounded-md border border-amber-400/60 bg-amber-50 px-3 text-xs font-medium text-amber-800 transition-opacity hover:bg-amber-100 disabled:opacity-50 dark:bg-amber-950 dark:text-amber-200"
        >
          <span>{current.label}</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-60" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80">
          {DEMO_PERSONAS.map((persona) => (
            <DropdownMenuItem
              key={persona.role}
              onSelect={() => handleSelect(persona.role)}
              className="flex cursor-pointer items-start gap-3 px-3 py-3"
            >
              <div className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
                {persona.role === currentRole && <Check className="h-3.5 w-3.5 text-brand" />}
              </div>
              <div>
                <p className="font-semibold text-sm leading-tight">{persona.label}</p>
                <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{persona.description}</p>
              </div>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
