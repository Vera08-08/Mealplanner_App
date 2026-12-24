// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);

// The backend in server/ is a separate Node project; keep the app bundler out of it.
const serverDir = path.resolve(__dirname, "server").replace(/[/\\]/g, "[/\\\\]");
config.resolver.blockList = [
  ...[].concat(config.resolver.blockList ?? []),
  new RegExp(`^${serverDir}[/\\\\].*`),
];

module.exports = config;
