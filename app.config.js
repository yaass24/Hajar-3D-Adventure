// Lets the web build choose its base path: GitHub Pages serves the game under /Hajar-3D-Adventure,
// Cloudflare Pages serves it at the root (EXPO_BASE_URL='').
module.exports = ({ config }) => {
  const base = process.env.EXPO_BASE_URL;
  if (base === undefined) return config;
  return { ...config, experiments: { ...config.experiments, baseUrl: base || undefined } };
};
