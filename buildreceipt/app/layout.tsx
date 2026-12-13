import type { Metadata } from 'next'
import './globals.css'

function resolveSiteUrl(): string {
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`
  }
  return 'http://localhost:3000'
}

export const metadata: Metadata = {
  metadataBase: new URL(resolveSiteUrl()),
  title: {
    default: 'BuildReceipt — Proof of Work for AI Agent Sessions',
    template: '%s | BuildReceipt',
  },
  description:
    'Turn any public NewTv.Dev coding session into a shareable, redacted one-page receipt with verified stats, milestones, and PNG export.',
  openGraph: {
    title: 'BuildReceipt — Proof of Work for AI Agent Sessions',
    description:
      'Turn any public NewTv.Dev coding session into a shareable, redacted one-page receipt with verified stats, milestones, and PNG export.',
    type: 'website',
    images: [{ url: '/api/og?id=fixture-fail-fix', width: 1200, height: 630, alt: 'BuildReceipt sample card' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BuildReceipt — Proof of Work for AI Agent Sessions',
    description:
      'Turn any public NewTv.Dev coding session into a shareable, redacted one-page receipt.',
    images: ['/api/og?id=fixture-fail-fix'],
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col selection:bg-amber-200 selection:text-stone-900">
        {children}
      </body>
    </html>
  )
}
