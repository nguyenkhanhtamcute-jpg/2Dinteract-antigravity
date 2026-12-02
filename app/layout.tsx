import './globals.css';
import type { Metadata } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import { ThemeProviderWrapper } from '@/components/theme-provider';
import { Header } from '@/components/header';
import { AuthProvider } from '@/components/auth-provider';

// Be Vietnam Pro: clean geometric sans with proper Vietnamese diacritics,
// which matter because several UI labels are in Vietnamese.
const sans = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: '2Dinteract: English speaking practice',
  description:
    'Practice English speaking with prompts, live transcription, instant scoring and 2D semantic visualization.',
  openGraph: {
    images: [
      {
        url: 'https://bolt.new/static/og_default.png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    images: [
      {
        url: 'https://bolt.new/static/og_default.png',
      },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={sans.variable} suppressHydrationWarning>
      <body className="overflow-x-hidden font-sans">
        <ThemeProviderWrapper>
          <AuthProvider>
            <div className="flex min-h-[100dvh] flex-col overflow-x-hidden">
              <Header />
              <main className="mx-auto w-full max-w-6xl flex-1 overflow-x-hidden px-4 py-8 sm:px-6 sm:py-10">
                {children}
              </main>
              <footer className="border-t border-border/70">
                <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <p>2Dinteract. Speaking practice for Grade 11 English.</p>
                  <p>Works best in Chrome or Edge.</p>
                </div>
              </footer>
            </div>
          </AuthProvider>
        </ThemeProviderWrapper>
      </body>
    </html>
  );
}
