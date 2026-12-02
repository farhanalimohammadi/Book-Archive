import type { NextConfig } from "next";
import path from "path";
import remarkGfm from "remark-gfm";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
      "*.mdx": {
        loaders: [path.resolve(__dirname, "./scripts/mdx-gfm-loader.cjs")],
        as: "*.js",
      },
    },
    resolveAlias: {
      '@/content': path.resolve(__dirname, './content'),
    },
  },
  webpack(config) {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@/content': path.resolve(__dirname, './content'),
    };
    config.module.rules.push({
      test: /\.mdx?$/,
      use: [
        {
          loader: "@mdx-js/loader",
          options: {
            providerImportSource: "@mdx-js/react",
            remarkPlugins: [remarkGfm],
          },
        },
      ],
    });
    return config;
  },
};

export default nextConfig;