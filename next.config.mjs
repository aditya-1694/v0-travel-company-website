/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return {
      beforeFiles: [{ source: "/", destination: "/index.html" }],
    }
  },
  async redirects() {
    return [
      { source: "/services/corporate-travel", destination: "/corporate-travel.html", permanent: true },
      { source: "/services/medical-evacuation", destination: "/medical-evacuation.html", permanent: true },
      { source: "/services/mice-events", destination: "/mice-events.html", permanent: true },
      { source: "/tour-packages", destination: "/leisure-travel.html", permanent: true },
      { source: "/privacy-policy", destination: "/privacy-policy.html", permanent: true },
    ]
  },
}

export default nextConfig
