import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'RevRag ABM Orchestrator — BFSI Buying-Committee Go-to-Market Studio',
  description:
    'Turn one target BFSI account into a verified buying-committee map, pre-emptive compliance play, one-page visual swimlane timeline, and human-reviewed multi-channel sequence.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=JetBrains+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-parchment text-ink font-sans antialiased selection:bg-forest-soft selection:text-forest">
        {children}
      </body>
    </html>
  );
}
