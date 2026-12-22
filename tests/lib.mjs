// Shared helpers for the tests: find the examples, read the roles, and resolve a sheet.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const rolesFile = JSON.parse(readFileSync(join(root, 'schema/0.1/roles.json'), 'utf8'));
export const roles = rolesFile.roles;

export function exampleFiles() {
  const dir = join(root, 'examples');
  const out = [];
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    for (const f of readdirSync(join(dir, d.name))) {
      if (f.endsWith('.otheme.json')) out.push(join(dir, d.name, f));
    }
  }
  return out;
}
export const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
export const has = (file) => existsSync(file);

export const isToken = (x) => x !== null && typeof x === 'object' && !Array.isArray(x) && '$value' in x;
const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

// Merge b over a. Groups merge; a token (or anything else) is replaced whole.
export function merge(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (isObject(v) && isObject(out[k]) && !isToken(v) && !isToken(out[k])) out[k] = merge(out[k], v);
    else out[k] = v;
  }
  return out;
}

// The sources of the sets and modifiers named in resolutionOrder, for one scheme.
export function sourcesFor(sheet, scheme) {
  const list = [];
  for (const item of sheet.resolutionOrder) {
    const m = /^#\/(sets|modifiers)\/([^/]+)$/.exec(item.$ref ?? '');
    if (!m) throw new Error(`unsupported resolutionOrder item ${JSON.stringify(item)}`);
    if (m[1] === 'sets') list.push(...sheet.sets[m[2]].sources);
    else {
      const mod = sheet.modifiers[m[2]];
      const ctx = m[2] === 'scheme' ? scheme : mod.default;
      if (!(ctx in mod.contexts)) throw new Error(`no context ${ctx} in modifier ${m[2]}`);
      list.push(...mod.contexts[ctx]);
    }
  }
  return list;
}

// Flatten a merged tree to { 'a.b.c': { $type, $value } }, with $type inherited from the nearest group.
export function flatten(tree, type, prefix, out) {
  for (const [k, v] of Object.entries(tree)) {
    if (k.startsWith('$') || !isObject(v)) continue;
    const path = prefix ? `${prefix}.${k}` : k;
    if (isToken(v)) out[path] = { $type: v.$type ?? type, $value: v.$value };
    else flatten(v, v.$type ?? type, path, out);
  }
  return out;
}

// Resolve every {a.b} alias in a flat map. An alias to an optional role that the sheet leaves out resolves to
// that role's fallback (spec section 3.3). Throws on a missing target, a type mismatch or a cycle, fallbacks
// included.
export function resolveAliases(flat) {
  const done = {};
  const walk = (path, trail) => {
    if (path in done) return done[path];
    if (trail.includes(path)) throw new Error(`alias cycle: ${[...trail, path].join(' -> ')}`);
    const tok = flat[path];
    const m = typeof tok.$value === 'string' && /^\{([^{}]+)\}$/.exec(tok.$value);
    let res;
    if (m) {
      const target = reach(m[1], [...trail, path]);
      if (target.$type !== tok.$type) throw new Error(`${path} (${tok.$type}) aliases ${m[1]} (${target.$type})`);
      res = { $type: tok.$type, $value: target.$value };
    } else res = tok;
    done[path] = res;
    return res;
  };
  // The sheet's token at a path, or, for an optional role the sheet leaves out, the first token along its fallbacks.
  const reach = (path, trail) => {
    for (let p = path, steps = trail; ; ) {
      if (p in flat) return walk(p, steps);
      if (steps.includes(p)) throw new Error(`alias cycle: ${[...steps, p].join(' -> ')}`);
      const next = roles.find((r) => r.path === p)?.fallback;
      if (!next) throw new Error(`alias target does not exist: ${p}`);
      steps = [...steps, p];
      p = next;
    }
  };
  for (const p of Object.keys(flat)) walk(p, []);
  return done;
}

export function resolveSheet(sheet, scheme) {
  let tree = {};
  for (const src of sourcesFor(sheet, scheme)) tree = merge(tree, src);
  return resolveAliases(flatten(tree, undefined, '', {}));
}

// Walk any JSON value and call fn(value, path) for every node.
export function walk(x, fn, path = '') {
  fn(x, path);
  if (Array.isArray(x)) x.forEach((e, i) => walk(e, fn, `${path}[${i}]`));
  else if (isObject(x)) for (const [k, v] of Object.entries(x)) walk(v, fn, `${path}.${k}`);
}

// Check the rules of the vendor group (spec section 2.5) and return a list of problems.
// The contents of a vendor sub-group are not checked. A schema role must not alias a vendor token.
export function checkVendor(sheet) {
  const problems = [];
  const parts = [...sheet.sets.base.sources, ...Object.values(sheet.modifiers.scheme.contexts).flat()];
  for (const part of parts) {
    if (!('vendor' in part)) continue;
    const v = part.vendor;
    if (!isObject(v) || isToken(v)) { problems.push('vendor is not a group'); continue; }
    for (const [name, sub] of Object.entries(v)) {
      if (name.startsWith('$')) continue;
      if (name.includes('.')) problems.push(`vendor sub-group name ${name} contains a dot`);
      if (!isObject(sub) || isToken(sub)) problems.push(`vendor.${name} is not a group`);
    }
  }
  const rolePaths = new Set(rolesFile.roles.map((r) => r.path));
  for (const scheme of ['light', 'dark']) {
    let tree = {};
    for (const src of sourcesFor(sheet, scheme)) tree = merge(tree, src);
    const flat = flatten(tree, undefined, '', {});
    for (const [path, tok] of Object.entries(flat)) {
      const m = typeof tok.$value === 'string' && /^\{([^{}]+)\}$/.exec(tok.$value);
      if (rolePaths.has(path) && m && (m[1] === 'vendor' || m[1].startsWith('vendor.'))) {
        problems.push(`${path} aliases the vendor token ${m[1]}`);
      }
    }
  }
  return [...new Set(problems)];
}

// Resolve one role of a resolved sheet (the map from resolveSheet). If the sheet leaves an optional role out,
// follow its fallback (spec section 3.3). Returns undefined when the role is absent and has no fallback.
export function resolveRole(flat, path) {
  const seen = [];
  let p = path;
  while (p !== undefined) {
    if (seen.includes(p)) throw new Error(`fallback cycle: ${[...seen, p].join(' -> ')}`);
    seen.push(p);
    if (p in flat) return flat[p];
    const role = roles.find((r) => r.path === p);
    if (!role) throw new Error(`unknown role ${p}`);
    p = role.fallback;
  }
  return undefined;
}
