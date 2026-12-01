#!/usr/bin/env node
// Renders the approved design-canvas boards (design/boards/*.dc.html) to plain static HTML
// so Playwright can screenshot them as visual references.
//
// Supports exactly the template features the boards use:
//   {{ a.b }} dotted lookups, {{ true }} / {{ false }} literals,
//   <sc-for list="{{x}}" as="y">, <sc-if value="{{x}}">, <dc-import name="Board" prop="v">,
//   <helmet> (moved into <head>), class Component extends DCLogic { renderVals() {...} }.
//
// Usage: node design/tools/render-boards.mjs [boardsDir] [outDir]
// Output: <outDir>/<Board>[.<theme>].html for every board, plus manifest.json.

import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const boardsDir = resolve(process.argv[2] ?? join(here, '..', 'boards'));
const outDir = resolve(process.argv[3] ?? join(here, '..', 'reference', 'html'));

class DCLogic {
  constructor(props) {
    this.props = props;
  }
}

function loadBoard(name) {
  const src = readFileSync(join(boardsDir, `${name}.dc.html`), 'utf8');
  const xdc = src.match(/<x-dc>([\s\S]*)<\/x-dc>/)?.[1] ?? '';
  const helmet = xdc.match(/<helmet>([\s\S]*?)<\/helmet>/)?.[1] ?? '';
  const body = xdc.replace(/<helmet>[\s\S]*?<\/helmet>/, '');
  const propsJson = src.match(/data-props='([^']*)'/)?.[1] ?? '{}';
  const propSpec = JSON.parse(propsJson);
  const code = src.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)?.[1] ?? '';
  const Component = new Function('DCLogic', `${code}\nreturn Component;`)(DCLogic);
  return { name, helmet, body, propSpec, Component };
}

function defaults(propSpec) {
  const out = {};
  for (const [k, v] of Object.entries(propSpec)) {
    if (!k.startsWith('$') && v && 'default' in v) out[k] = v.default;
  }
  return out;
}

function lookup(expr, scope) {
  const e = expr.trim();
  if (e === 'true') return true;
  if (e === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(e)) return Number(e);
  return e.split('.').reduce((o, k) => (o == null ? undefined : o[k]), scope);
}

function interp(text, scope) {
  return text.replace(/\{\{([^}]+)\}\}/g, (_, e) => {
    const v = lookup(e, scope);
    return v == null ? '' : String(v);
  });
}

function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([\w:-]+)="([^"]*)"/g)) out[m[1]] = m[2];
  return out;
}

function attrValue(raw, scope) {
  const m = raw.match(/^\s*\{\{([^}]+)\}\}\s*$/);
  return m ? lookup(m[1], scope) : raw;
}

// Find the matching close tag for a block element, honouring nesting.
function matchClose(str, from, tag) {
  const open = new RegExp(`<${tag}[\\s>]`, 'g');
  const close = new RegExp(`</${tag}>`, 'g');
  let depth = 1;
  let pos = from;
  while (depth > 0) {
    open.lastIndex = pos;
    close.lastIndex = pos;
    const o = open.exec(str);
    const c = close.exec(str);
    if (!c) throw new Error(`Unclosed <${tag}>`);
    if (o && o.index < c.index) {
      depth++;
      pos = o.index + 1;
    } else {
      depth--;
      pos = c.index + c[0].length;
      if (depth === 0) return { innerEnd: c.index, end: pos };
    }
  }
}

const helmets = new Set();

function render(str, scope) {
  let out = '';
  let i = 0;
  const re = /<(sc-for|sc-if|dc-import)\b[^>]*>/g;
  let m;
  while ((m = re.exec(str))) {
    out += interp(str.slice(i, m.index), scope);
    const tag = m[1];
    const a = attrs(m[0]);
    if (tag === 'dc-import') {
      const props = {};
      for (const [k, v] of Object.entries(a)) {
        if (k === 'name' || k.startsWith('hint-')) continue;
        props[k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = attrValue(v, scope);
      }
      out += renderBoard(a.name, props).body;
      const close = str.indexOf('</dc-import>', m.index);
      i = close >= 0 ? close + '</dc-import>'.length : m.index + m[0].length;
    } else {
      const { innerEnd, end } = matchClose(str, m.index + m[0].length, tag);
      const inner = str.slice(m.index + m[0].length, innerEnd);
      if (tag === 'sc-for') {
        const list = attrValue(a.list, scope) ?? [];
        for (const item of list) out += render(inner, { ...scope, [a.as]: item });
      } else if (attrValue(a.value, scope)) {
        out += render(inner, scope);
      }
      i = end;
    }
    re.lastIndex = i;
  }
  return out + interp(str.slice(i), scope);
}

function renderBoard(name, overrides = {}) {
  const b = loadBoard(name);
  const props = { ...defaults(b.propSpec), ...overrides };
  const vals = new b.Component(props).renderVals() ?? {};
  helmets.add(b.helmet);
  const body = render(b.body, { ...vals, props }).replace(/\s+hint-[\w-]+="[^"]*"/g, '');
  return { body, preview: b.propSpec.$preview ?? null };
}

function page(name, overrides) {
  helmets.clear();
  const { body, preview } = renderBoard(name, overrides);
  const head = [...helmets].join('\n');
  const html = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${name}</title>\n${head}\n</head>\n<body>\n${body}\n</body>\n</html>\n`;
  return { html, preview };
}

mkdirSync(outDir, { recursive: true });
const manifest = [];
for (const file of readdirSync(boardsDir).filter((f) => f.endsWith('.dc.html')).sort()) {
  const name = file.replace(/\.dc\.html$/, '');
  const spec = loadBoard(name).propSpec;
  const themes = spec.theme?.options ?? [null];
  for (const theme of themes) {
    const { html, preview } = page(name, theme ? { theme } : {});
    if (/\{\{|<sc-|<dc-import/.test(html)) throw new Error(`Unrendered template left in ${name}`);
    const out = `${name}${theme ? `.${theme}` : ''}.html`;
    writeFileSync(join(outDir, out), html);
    manifest.push({ board: name, theme, file: out, width: preview?.width ?? 1440, height: preview?.height ?? 900 });
  }
}
writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Rendered ${manifest.length} reference pages to ${outDir}`);
