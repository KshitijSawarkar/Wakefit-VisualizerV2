import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Wakefit Spatial Visualizer — AI Sofa & Bed Room Staging',
  description: 'Upload your room photo, select a curated Wakefit sofa or bed, and let OpenAI spatial compositing realistically place the furniture with true perspective, ambient occlusion, and tasteful aesthetic decor enhancement.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Wakefit Studio'
  }
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
  themeColor: '#fafafa'
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col justify-between selection:bg-[#171717] selection:text-white bg-[#fafafa] text-[#4d4d4d] antialiased overscroll-none" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}

