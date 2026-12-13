import { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'
import pkg from './package.json'

const nextConfig: NextConfig = {
    env: {
        NEXT_PUBLIC_APP_VERSION: pkg.version,
    },
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'res.cloudinary.com',
            },
            {
                protocol: 'https',
                hostname: 'cdn.discordapp.com',
            },
        ],
    },
    experimental: {
        agentUpgrade: 'security',
    },
}

const withNextIntl = createNextIntlPlugin()
export default withNextIntl(nextConfig)
