// Node E2 only: Creator-style extensionless relative imports -> .ts files.
// R2.1.6: 'cc' resolves to the minimal test mock (tests/cc-mock.mjs) so
// the real ProbeMain method bodies execute in Node. Logic wiring only,
// never Creator/Bullet evidence.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { stripTypeScriptTypes } from 'node:module';
export async function resolve(specifier, context, next) {
  if (specifier === 'cc')
    return { url: new URL('./cc-mock.mjs', import.meta.url).href,
      shortCircuit: true };
  if ((specifier.startsWith('./') || specifier.startsWith('../'))
      && !/\.(ts|mjs|js|json)$/.test(specifier)) {
    const url = new URL(specifier + '.ts', context.parentURL);
    if (existsSync(fileURLToPath(url))) return { url: url.href, shortCircuit: true };
  }
  return next(specifier, context);
}
// R2.1.6: Node type-stripping cannot parse the legacy @ccclass decorator.
// The loader removes exactly that one Creator-registration line from
// ProbeMain.ts and strips types; every method body executes verbatim.
// Static check pins both the decorator in source and this exact strip.
export async function load(url, context, next) {
  if (url.endsWith('/assets/scripts/ProbeMain.ts')) {
    const src = readFileSync(fileURLToPath(url), 'utf8');
    const stripped = src.replace(/^@ccclass\('ProbeMain'\)$/m, '');
    if (stripped === src) throw new Error('ccclass decorator line not found');
    return { format: 'module', shortCircuit: true,
      source: stripTypeScriptTypes(stripped) };
  }
  return next(url, context);
}
