const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Configure resolver for Solana packages and Node.js polyfills
config.resolver = {
  ...config.resolver,
  extraNodeModules: {
    ...config.resolver?.extraNodeModules,
    crypto: require.resolve('buffer'),
    stream: require.resolve('buffer'),
    buffer: require.resolve('buffer'),
    process: require.resolve('process/browser'),
  },
  sourceExts: [...(config.resolver?.sourceExts || []), 'mjs', 'cjs'],
  unstable_enablePackageExports: true,
};

module.exports = config;







