import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Sofa Visualizer — Preview Sofas in Your Room with AI',
  description: 'Upload your living room photo, choose an artisan sofa design, and let OpenAI spatial compositing realistically place the sofa with true perspective, scale, and floor contact shadows.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col justify-between selection:bg-[#171717] selection:text-white">
        {children}
      </body>
    </html>
  );
}
