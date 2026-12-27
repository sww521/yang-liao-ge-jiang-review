import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export async function resolve(specifier,context,next){
  if(specifier==='cc')return {url:new URL('./cc-stub.mjs',import.meta.url).href,shortCircuit:true};
  if(specifier==='cc/env')return {url:new URL('./cc-env-stub.mjs',import.meta.url).href,shortCircuit:true};
  if((specifier.startsWith('./')||specifier.startsWith('../'))&&!specifier.endsWith('.ts')&&!specifier.endsWith('.mjs')&&!specifier.endsWith('.js'))
    return {url:new URL(specifier+'.ts',context.parentURL).href,shortCircuit:true};
  return next(specifier,context);
}
// Node type-stripping cannot parse legacy @ccclass decorators; strip
// only that decorator line, production code otherwise byte-identical.
export async function load(url,context,next){
  if(url.endsWith('.ts')){
    const src=readFileSync(fileURLToPath(url),'utf8')
      .replace(/^\s*@ccclass\([^)]*\)\s*$/gm,'');
    return {format:'module-typescript',source:src,shortCircuit:true};
  }
  return next(url,context);
}
