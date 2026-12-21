// eslint-disable-next-line @typescript-eslint/no-require-imports -- Metro's configuration uses CommonJS.
const {getDefaultConfig}=require('expo/metro-config');
const config=getDefaultConfig(__dirname);
config.resolver.assetExts.push('bin');
module.exports=config;
