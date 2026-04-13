import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: '/admin', destination: '/admin/dashboard', permanent: true },
      { source: '/client', destination: '/client/dashboard', permanent: true },
      { source: '/dashboard', destination: '/client/dashboard', permanent: true },
      { source: '/licenses', destination: '/admin/licenses', permanent: true },
      { source: '/users', destination: '/admin/users', permanent: true },
      { source: '/products', destination: '/admin/products', permanent: true },
      { source: '/brands', destination: '/admin/brands', permanent: true },
      { source: '/subscriptions', destination: '/admin/subscriptions', permanent: true },
      { source: '/files', destination: '/admin/files', permanent: true },
      { source: '/bots', destination: '/admin/bots', permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.discordapp.com",
        port: "",
        pathname: "/avatars/**",
      },
      {
        protocol: "https",
        hostname: "cdn.discordapp.com",
        port: "",
        pathname: "/embed/avatars/**",
      },
    ],
  },
};

export default nextConfig;
