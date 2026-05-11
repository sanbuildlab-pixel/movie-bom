import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'an2-img.amz.wtchn.net',
      },
      {
        protocol: 'http',
        hostname: 'file.koreafilm.or.kr',
      },
      {
        protocol: 'https',
        hostname: 'file.koreafilm.or.kr',
      },
      {
        protocol: 'http',
        hostname: 'www.kmdb.or.kr',
      },
      {
        protocol: 'https',
        hostname: 'www.kmdb.or.kr',
      },
    ],
  },
};

export default nextConfig;
