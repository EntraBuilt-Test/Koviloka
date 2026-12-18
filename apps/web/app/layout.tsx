import type { Metadata } from 'next';
import { Bricolage_Grotesque, Instrument_Serif, JetBrains_Mono, Mukta_Malar, Noto_Serif_Tamil } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/lib/api';
import { PreferencesProvider, THEME_BOOT_SCRIPT } from '@/lib/preferences';
import { BackButton, Footer, Header } from '@/components/chrome';
import { ScrollProgress } from '@/components/motion';
import { PlayerProvider } from '@/lib/player';

const display = Bricolage_Grotesque({ subsets: ['latin'], weight: ['500', '700', '800'], variable: '--font-display' });
const sans = Mukta_Malar({ subsets: ['latin', 'tamil'], weight: ['400', '500', '700'], variable: '--font-sans' });
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['italic', 'normal'], variable: '--font-serif' });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono' });
const tamil = Noto_Serif_Tamil({ subsets: ['tamil', 'latin'], weight: ['500', '700'], variable: '--font-tamil' });

export const metadata: Metadata = {
  title: 'Koviloka – Your prayer, carried to the sanctum',
  description: 'Book Archanai at verified partner temples in Tamil Nadu from anywhere in the world.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${tamil.variable} ${serif.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body>
        <PreferencesProvider>
          <AuthProvider>
            <PlayerProvider>
            <ScrollProgress />
            <Header />
            <BackButton />
            <main>{children}</main>
            <Footer />
            </PlayerProvider>
          </AuthProvider>
        </PreferencesProvider>
      </body>
    </html>
  );
}
