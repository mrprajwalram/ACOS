import { UserButton, OrganizationSwitcher } from '@clerk/nextjs';
import { isDemoMode, getDemoRole } from '@/lib/auth/demo';
import { DemoRoleSwitcher } from '@/components/demo/demo-role-switcher';

export async function Header() {
  const demo = isDemoMode();
  const demoRole = demo ? await getDemoRole() : null;

  return (
    <header className="flex h-16 items-center justify-between border-b bg-surface-elevated px-6">
      <div className="flex items-center gap-4">
        {!demo && (
          <OrganizationSwitcher
            hidePersonal
            afterSelectOrganizationUrl="/dashboard"
          />
        )}
      </div>
      <div className="flex items-center gap-3">
        {demo && demoRole && <DemoRoleSwitcher currentRole={demoRole} />}
        <UserButton afterSignOutUrl="/sign-in" />
      </div>
    </header>
  );
}
