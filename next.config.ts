import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Modo clásico: cada página se pide a la base de datos en cada visita (los números siempre en vivo)
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
