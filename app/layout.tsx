import type { Metadata } from 'next'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'
import { Providers } from './providers'
import { inter, montserrat } from '@/lib/fonts'
import { HideClosedAnnouncement } from '@/components/home/hide-closed-announcement'

export const metadata: Metadata = {
  title: 'RYGN - Rwandan Youth Generation in Nuclear',
  description: 'Empowering youth to build a clean, safe and sustainable tomorrow through nuclear science and technology',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`bg-white ${inter.variable} ${montserrat.variable}`} data-scroll-behavior="smooth">
      <head>
        <HideClosedAnnouncement />
      </head>
      <body className="font-sans antialiased bg-white">
        <Providers>{children}</Providers>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
