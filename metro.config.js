const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Ensure Supabase packages are resolved correctly
config.resolver.sourceExts.push('mjs', 'cjs');

// Configure resolver to handle Supabase ESM modules
config.resolver.unstable_enablePackageExports = true;

module.exports = config;
