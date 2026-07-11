import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { ClerkProvider } from '@clerk/nextjs';
import { Toaster } from '@/components/ui/toaster';
import { GlobalLoadingBar } from '@/components/layout/global-loading-bar';
import '@/app/globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: { default: 'AIDEA', template: '%s | AIDEA' },
  description: 'AI-Driven, Expert-Audited Product 4.0 Transformation Platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider>
      <html lang="en" className={inter.variable}>
        <body className="min-h-screen bg-surface font-sans antialiased">
          <GlobalLoadingBar />
          {children}
          <Toaster />
        </body>
      </html>
    </ClerkProvider>
  );
}
