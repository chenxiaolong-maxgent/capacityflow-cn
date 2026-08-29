import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: '排期眼 CapacityFlow｜四周项目产能计算器',
  description: '接单前，先看未来四周还有多少余量。免费计算超载周、剩余产能和安全开工窗口。',
  metadataBase: new URL('https://chenxiaolong-maxgent.github.io/capacityflow-cn/'),
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    title: '排期眼 CapacityFlow｜接单前，先看未来四周还有多少余量',
    description: '把已有排期和新机会放进同一张负载地图，立即看到超载周、剩余产能和安全开工窗口。',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: '排期眼 CapacityFlow 四周项目产能计算器' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '排期眼 CapacityFlow｜四周项目产能计算器',
    description: '免费计算超载周、剩余产能和安全开工窗口。',
    images: ['/og.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
