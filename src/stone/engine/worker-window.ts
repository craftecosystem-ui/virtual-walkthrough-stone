/**
 * For helpers that use three.js: imported before anything else. The bundler answers three's question whether there is a window with yes, as in
 * a page, and three then writes its version on it; in a helper that would stop the file before its first line, and nobody would be told.
 */
const me = self as unknown as { window?: unknown }
me.window ??= self
export {}
