import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

const isPublicRoute = createRouteMatcher([
  '/',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/no-org',
  '/api/webhooks/clerk',
  '/api/health',
]);

const isAdminRoute = createRouteMatcher([
  '/admin(.*)',
  '/api/admin(.*)',
]);

export default clerkMiddleware(async (auth, req) => {
  if (isPublicRoute(req)) return NextResponse.next();

  const { userId, orgId, orgRole } = await auth();

  if (!userId) {
    const signInUrl = new URL('/sign-in', req.url);
    signInUrl.searchParams.set('redirect_url', req.url);
    return NextResponse.redirect(signInUrl);
  }

  if (!orgId) {
    return NextResponse.redirect(new URL('/no-org', req.url));
  }

  if (isAdminRoute(req) && orgRole !== 'org:platform_admin') {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  const response = NextResponse.next();
  response.headers.set('x-clerk-org-id', orgId);
  response.headers.set('x-clerk-user-id', userId);
  if (orgRole) response.headers.set('x-clerk-org-role', orgRole);

  return response;
});

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
};
