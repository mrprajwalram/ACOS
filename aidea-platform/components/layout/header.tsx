import { UserButton, OrganizationSwitcher } from '@clerk/nextjs';

export function Header() {
  return (
    <header className="flex h-16 items-center justify-between border-b bg-surface-elevated px-6">
      <div className="flex items-center gap-4">
        <OrganizationSwitcher
          hidePersonal
          afterSelectOrganizationUrl="/dashboard"
        />
      </div>
      <div className="flex items-center gap-3">
        <UserButton afterSignOutUrl="/sign-in" />
      </div>
    </header>
  );
}
