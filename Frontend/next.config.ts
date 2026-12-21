import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "https://agree-briefing-point-packed.trycloudflare.com",
    "*.trycloudflare.com",
    "192.168.100.20",
  ],
};

export default nextConfig;