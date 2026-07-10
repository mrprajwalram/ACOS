import { OrganizationList } from '@clerk/nextjs';

export default function NoOrgPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface">
      <div className="flex flex-col items-center gap-6">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-foreground">
            Select or create an organisation
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            AIDEA requires an organisation context to continue.
          </p>
        </div>
        <OrganizationList
          hidePersonal
          afterCreateOrganizationUrl="/dashboard"
          afterSelectOrganizationUrl="/dashboard"
        />
      </div>
    </div>
  );
}
