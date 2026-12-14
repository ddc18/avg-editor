/** @type {import('next').NextConfig} */

import path from 'path';

const { NEXT_PUBLIC_API_URL, NEXT_PUBLIC_MODE, VERSION } = process.env;
console.log('-----当前环境：', NEXT_PUBLIC_MODE);
console.log('-----apiUrl：', NEXT_PUBLIC_API_URL)
console.log('-----版本号：', VERSION);
const nextConfig = {
  env: {
    NEXT_PUBLIC_API_URL: NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_APP_VERSION: VERSION || `${new Date().getTime()}`,
  },
  output: 'export',
  distDir: 'editor',
  // basePath: '/editor',
  images: { unoptimized: true },
  sassOptions: {
    includePaths: [path.join(process.cwd(), 'styles')],
    prependData: `@import '@/app/styles/common.scss';`,
  },
  webpack(config, { isServer }) {
    // 仅在生产环境中移除 console
    if (!isServer && NEXT_PUBLIC_MODE === 'prod') {
      config.module.rules.push({
        test: /\.(js|jsx|ts|tsx)$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: ['next/babel'],
            plugins: [['transform-remove-console', { exclude: ['error', 'warn'] }]], // 移除 console 的插件
          },
        },
      });
    }
    return config;
  },
};

export default nextConfig;