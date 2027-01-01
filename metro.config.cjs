const { getDefaultConfig } = require("expo/metro-config");
const config = getDefaultConfig(__dirname);
// Bound concurrent transforms on the local Intel development machine.
config.maxWorkers = 2;
module.exports = config;
