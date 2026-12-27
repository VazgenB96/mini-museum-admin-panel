import type { Metadata } from 'next';
import { Cormorant_Garamond, Inter, Noto_Sans_Armenian } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const notoArmenian = Noto_Sans_Armenian({
  subsets: ['armenian'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-armenian',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Mini Museum Admin Panel',
  description:
    'Inventory, Museum Builder, and Sales & Income management for Mini Museum (@minimuseum_yvn).',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoArmenian.variable} ${cormorant.variable}`}
    >
      <body className="min-h-screen bg-[#F7F6F1] text-[#1F2421] font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
