import './globals.css';
import type { Metadata } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import { ThemeProviderWrapper } from '@/components/theme-provider';
import { Header } from '@/components/header';
import { AuthProvider } from '@/components/auth-provider';
import { Footer } from '@/components/footer';
import { LanguageProvider } from '@/components/language-provider';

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
          <LanguageProvider>
            <AuthProvider>
              <div className="flex min-h-[100dvh] flex-col overflow-x-hidden">
                <Header />
                <main className="mx-auto w-full max-w-6xl flex-1 overflow-x-hidden px-4 py-8 sm:px-6 sm:py-10">
                  {children}
                </main>
                <Footer />
              </div>
            </AuthProvider>
          </LanguageProvider>
        </ThemeProviderWrapper>
      </body>
    </html>
  );
}
