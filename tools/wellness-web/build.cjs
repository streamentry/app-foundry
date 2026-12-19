/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS Node script, run directly with node. */
const es = require('esbuild'),
  fs = require('fs'),
  path = require('path');
const qa = __dirname,
  out = path.join(qa, 'out');
fs.mkdirSync(out, { recursive: true });
for (const name of ['EyeRest', 'StandFlow', 'NeckEase', 'ChairFlow']) {
  const src = path.resolve(qa, '../../apps', name.toLowerCase());
  const js = es.buildSync({
    stdin: {
      contents:
        "import React from 'react';import {createRoot} from 'react-dom/client';import App from './App';createRoot(document.getElementById('app')).render(<App/>)",
      resolveDir: src,
      loader: 'tsx',
    },
    bundle: true,
    write: false,
    minify: true,
    define: { global: 'globalThis', 'process.env.NODE_ENV': '"production"', __DEV__: 'false' },
    alias: {
      react: path.join(qa, 'node_modules/react'),
      'react-dom': path.join(qa, 'node_modules/react-dom'),
      'react-native': path.join(qa, 'node_modules/react-native-web'),
      'react-native-safe-area-context': path.join(qa, 'safe.ts'),
      '@foundry/telemetry': path.join(qa, 'telemetry.ts'),
    },
    resolveExtensions: ['.web.ts', '.tsx', '.ts', '.js', '.json'],
    legalComments: 'inline',
  }).outputFiles[0].text;
  const html =
    '<!doctype html><html lang=en><meta charset=utf-8><meta name="viewport" content="width=device-width, initial-scale=1,viewport-fit=cover"><title>' +
    name +
    '</title><style>*{box-sizing:border-box}body{margin:0}#app{height:100dvh;display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}</style><div id=app></div>';
  fs.writeFileSync(
    out + '/' + name + '.html',
    html + '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script></html>',
  );
  if (['EyeRest', 'StandFlow'].includes(name)) {
    const folder = path.join(out, name);
    fs.mkdirSync(folder, { recursive: true });
    const put = (file, content) => fs.writeFileSync(path.join(folder, file), content);
    put(
      'manifest.json',
      JSON.stringify(
        {
          name,
          manifest_version: 3,
          version: '0.1.0',
          permissions: ['alarms', 'notifications'],
          background: { service_worker: 'worker.js' },
          icons: { 128: 'icon.png' },
          action: { default_title: name },
        },
        null,
        2,
      ),
    );
    put('app.js', js);
    put('index.html', html + '<script src="app.js"></script></html>');
    put('icon.png', Buffer.from(require('./icons.json')[name], 'base64'));
    fs.copyFileSync(path.join(qa, 'worker.js'), path.join(folder, 'worker.js'));
  }
}
