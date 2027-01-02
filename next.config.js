/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    poweredByHeader: false,
    compress: true,
    webpack: (config) => {
        // The HTML minifier brings its own CSS minifier, which only runs on a server. lib/minify-css.ts does that job here.
        config.resolve.alias['clean-css'] = false;
        // The texts in content/ are Markdown files. This hands them to the code as plain text.
        config.module.rules.push({ test: /\.md$/, type: 'asset/source' });
        return config;
    },
    async redirects() {
        return [
            { source: '/blog', destination: '/guides', permanent: true },
            { source: '/tools', destination: '/', permanent: true },
            // Short enough to type on a phone.
            { source: '/realpaste', destination: '/tools/realpaste', permanent: false },
            { source: '/tools/cloud-lab', destination: '/', permanent: true },
            { source: '/tools/push-notifications', destination: '/', permanent: true },
            { source: '/tools/push-notifications/:path*', destination: '/', permanent: true },
        ];
    },
    async headers() {
        return [
            {
                source: '/:path*',
                headers: [
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                    { key: 'Permissions-Policy', value: 'camera=(self), geolocation=(), payment=(), usb=()' },
                ],
            },
            { source: '/realpaste/u2netp-half.onnx', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
            { source: '/excalidraw/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
            { source: '/videos/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
        ];
    },
    async rewrites() {
        return [
            {
                source: '/api/:path*',
                destination: process.env.NODE_ENV === 'development'
                    ? 'http://localhost:4000/api/:path*'
                    : 'https://141.148.206.42/api/:path*',
            },
        ];
    }
};

module.exports = nextConfig;
