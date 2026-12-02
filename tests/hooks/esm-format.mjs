// =============================================================
// tests/hooks/esm-format.mjs — hook de formato para los tests (IMP-1)
//
// Infraestructura permanente de tests. El package.json raíz declara
// "type": "commonjs" y ni src/ ni web/ tienen package.json propio, así
// que Node trataría sus .js (sintaxis ESM) como CommonJS. Este hook
// fuerza format 'module' solo para los .js de src/ y web/src/.
//
// Usa module.registerHooks (síncrono, desde Node v22.15.0; de ahí el
// "engines" del package.json). No usar module.register (deprecado
// desde v24.15.0). Sin dependencias ni flags experimentales.
//
// Se registra con: node --import ./tests/hooks/esm-format.mjs --test ...
// =============================================================

import { registerHooks } from 'node:module'

registerHooks({
  load(url, ctx, next) {
    if (url.startsWith('file:') && url.endsWith('.js') &&
        (url.includes('/src/') || url.includes('/web/src/'))) {
      return next(url, { ...ctx, format: 'module' })
    }
    return next(url, ctx)
  },
})
