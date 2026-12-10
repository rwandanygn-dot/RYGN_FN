import localFont from 'next/font/local'


export const inter = localFont({
  src: '../app/fonts/inter-latin.woff2',
  weight: '100 900',
  variable: '--font-inter',
  display: 'swap',
})

/** Headings (Tailwind: font-heading). */
export const montserrat = localFont({
  src: '../app/fonts/montserrat-latin.woff2',
  weight: '700 800',
  variable: '--font-montserrat',
  display: 'swap',
})
