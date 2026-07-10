import { auth } from '@clerk/nextjs/server';
import { SignIn } from '@clerk/nextjs';
import { redirect } from 'next/navigation';

export default async function SignInPage() {
  // Already signed in → never render SignIn (it force-redirects to /dashboard and can loop).
  const { userId, orgId } = await auth();
  if (userId) {
    redirect(orgId ? '/dashboard' : '/no-org');
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface">
      <SignIn forceRedirectUrl="/dashboard" />
    </div>
  );
}
