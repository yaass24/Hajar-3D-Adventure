// Release builds shrink and rename classes with R8. expo-gl's native GLView is created by reflection
// through its constructor, which R8 removed: the Android release app crashed with
// "IllegalStateException: Didn't find a correct constructor" as soon as a 3D scene mounted
// (found by the native proof of concept, .github/workflows/native-poc.yml). Keep expo-gl's classes.
const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const RULES = `
# HAJAR: expo-gl views are constructed by reflection (see plugins/withGlProguard.js)
-keep class expo.modules.gl.** { *; }
-keepclassmembers class * extends android.view.View { public <init>(android.content.Context, expo.modules.kotlin.AppContext); }
`;

module.exports = function withGlProguard(config) {
  return withDangerousMod(config, ['android', async cfg => {
    const file = path.join(cfg.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
    const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    if (!current.includes('HAJAR: expo-gl')) fs.writeFileSync(file, current + RULES);
    return cfg;
  }]);
};
