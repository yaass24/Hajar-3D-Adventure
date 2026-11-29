const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// 3D assets bundled with the game: glTF binaries, HDR sky maps and GPU-compressed textures.
for (const ext of ['glb', 'gltf', 'bin', 'hdr', 'ktx2']) {
  if (!config.resolver.assetExts.includes(ext)) config.resolver.assetExts.push(ext);
}

module.exports = config;
