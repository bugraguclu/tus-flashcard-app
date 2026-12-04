import Module from 'node:module';

/**
 * Screens load pictures with `require('…/x.webp')`, which Metro turns into an asset id. Under
 * vitest the require reaches Node, which would read the picture as JavaScript; give it a stand-in.
 */
const extensions = (Module as unknown as { _extensions: Record<string, (module: { exports: unknown }, filename: string) => void> })._extensions;
for (const extension of ['.png', '.jpg', '.jpeg', '.webp', '.gif']) {
    extensions[extension] = (module, filename) => { module.exports = { uri: filename }; };
}
