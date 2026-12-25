/* eslint-disable @typescript-eslint/no-require-imports -- Expo loads config plugins with require(). */
const { withAndroidManifest } = require('expo/config-plugins');

/**
 * Google Play takes the camera permission to mean that a camera is needed, and hides the app from devices without one.
 * Every serial can be typed, so it is not. `tools:replace` keeps a library from turning it into a need again.
 */
const FEATURES = ['android.hardware.camera', 'android.hardware.camera.autofocus'];

function optionalCamera({ manifest }) {
  const others = (manifest['uses-feature'] ?? []).filter(
    ({ $ }) => !FEATURES.includes($['android:name']),
  );
  const ours = FEATURES.map((name) => ({
    $: { 'android:name': name, 'android:required': 'false', 'tools:replace': 'android:required' },
  }));
  return {
    manifest: {
      ...manifest,
      $: { ...manifest.$, 'xmlns:tools': 'http://schemas.android.com/tools' },
      'uses-feature': [...others, ...ours],
    },
  };
}

module.exports = (config) =>
  withAndroidManifest(config, (c) => ({ ...c, modResults: optionalCamera(c.modResults) }));
module.exports.optionalCamera = optionalCamera;
