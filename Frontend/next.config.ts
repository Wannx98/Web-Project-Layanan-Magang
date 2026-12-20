import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "shepherd-toxic-sunset-routine.trycloudflare.com",
    "192.168.100.20",
  ],
};

export default nextConfig;