const { withAppBuildGradle } = require('expo/config-plugins');

/**
 * Shortens the Android CMake/Ninja staging path and object paths on Windows
 * to avoid the 260-character MAX_PATH error in React Native codegen builds.
 */
module.exports = function withShortCmakePath(config) {
  return withAppBuildGradle(config, (mod) => {
    if (process.platform !== 'win32') {
      return mod;
    }

    const stagingSnippet = `    externalNativeBuild {\n        cmake {\n            buildStagingDirectory = file("D:/c")\n        }\n    }`;
    if (!mod.modResults.contents.includes('buildStagingDirectory')) {
      mod.modResults.contents = mod.modResults.contents.replace(
        /android\s*\{/,
        `android {\n${stagingSnippet}`
      );
    }

    const objMaxSnippet = `        externalNativeBuild {\n            cmake {\n                arguments "-DCMAKE_OBJECT_PATH_MAX=100"\n            }\n        }`;
    if (!mod.modResults.contents.includes('CMAKE_OBJECT_PATH_MAX')) {
      mod.modResults.contents = mod.modResults.contents.replace(
        /defaultConfig\s*\{/,
        `defaultConfig {\n${objMaxSnippet}`
      );
    }

    return mod;
  });
};
