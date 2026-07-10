import { auth } from '@clerk/nextjs/server';
import { SignUp } from '@clerk/nextjs';
import { redirect } from 'next/navigation';

export default async function SignUpPage() {
  const { userId, orgId } = await auth();
  if (userId) {
    redirect(orgId ? '/dashboard' : '/no-org');
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface">
      <SignUp forceRedirectUrl="/dashboard" />
    </div>
  );
}
