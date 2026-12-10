// The browser calls the API at NEXT_PUBLIC_API_URL. Next.js writes the value into the JavaScript
// at build time, so it must be set *before* building (Vercel: Settings → Environment Variables).
const apiUrl = process.env.NEXT_PUBLIC_API_URL
if (process.env.VERCEL && !apiUrl) {
  throw new Error(
    `NEXT_PUBLIC_API_URL is not set for this Vercel build (environment: ${process.env.VERCEL_ENV}). ` +
      'Without it the site would call http://localhost:4000. Add it in Vercel → Settings → Environment Variables, then redeploy.',
  )
}
console.log(`API URL for this build: ${apiUrl ?? 'http://localhost:4000/api/v1 (default)'}`)

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
    qualities: [100, 75],
  },
}

export default nextConfig
