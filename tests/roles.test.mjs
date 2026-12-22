import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { roles, rolesFile, root, resolveRole } from './lib.mjs';

test('roles.json is well formed', () => {
  assert.equal(rolesFile.schema, '0.1');
  const seen = new Set();
  for (const r of roles) {
    assert.ok(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(r.path), `bad path ${r.path}`);
    assert.ok(!seen.has(r.path), `duplicate ${r.path}`);
    seen.add(r.path);
    assert.ok(['color', 'dimension', 'duration', 'number', 'fontFamily'].includes(r.$type), `bad type ${r.path}`);
    assert.equal(typeof r.core, 'boolean', r.path);
    assert.equal(r.group, r.path.split('.')[0], r.path);
    assert.ok(r.description.length > 0, r.path);
  }
});

test('every core role is a colour', () => {
  for (const r of roles.filter((x) => x.core)) assert.equal(r.$type, 'color', r.path);
});

test('spec/0.1.md mentions every role path', () => {
  const spec = readFileSync(join(root, 'spec/0.1.md'), 'utf8');
  const missing = roles.filter((r) => !spec.includes('`' + r.path + '`')).map((r) => r.path);
  assert.deepEqual(missing, []);
});

test('spec/0.1.md names the open questions and the planned work', () => {
  const spec = readFileSync(join(root, 'spec/0.1.md'), 'utf8');
  for (const s of ['Open questions', 'Planned', 'density', 'not affiliated with or endorsed by', 'DRAFT']) {
    assert.ok(spec.includes(s), `spec does not say "${s}"`);
  }
  assert.ok(!/W3C standard/i.test(spec));
});

test('the new optional roles are in roles.json with their types', () => {
  const want = {
    'metrics.icon-button.size': 'dimension', 'metrics.title-bar.height': 'dimension',
    'metrics.border.width': 'dimension', 'metrics.focus-ring.width': 'dimension',
    'metrics.duration.fast': 'duration', 'metrics.duration.slow': 'duration',
    'font.size.label': 'dimension', 'font.size.caption': 'dimension', 'font.size.control': 'dimension',
    'font.size.prose': 'dimension', 'font.size.h3': 'dimension', 'font.size.h2': 'dimension', 'font.size.h1': 'dimension',
    'font.line-height.interface': 'dimension', 'font.line-height.body': 'number',
  };
  for (const [path, type] of Object.entries(want)) {
    const r = roles.find((x) => x.path === path);
    assert.ok(r, `${path} missing`);
    assert.equal(r.$type, type, path);
    assert.equal(r.core, false, path);
  }
});

test('vendors.json is well formed and the spec lists every known name', () => {
  const file = JSON.parse(readFileSync(join(root, 'schema/0.1/vendors.json'), 'utf8'));
  const spec = readFileSync(join(root, 'spec/0.1.md'), 'utf8');
  assert.equal(file.schema, '0.1');
  assert.ok(file.vendors.some((v) => v.name === 'x-app'));
  const seen = new Set();
  for (const v of file.vendors) {
    assert.match(v.name, /^[a-z0-9-]+$/, `bad vendor name ${v.name}`);
    assert.ok(!seen.has(v.name), `duplicate ${v.name}`);
    seen.add(v.name);
    assert.ok(v.description.length > 0, v.name);
    assert.ok(spec.includes('`' + v.name + '`'), `spec does not list ${v.name}`);
  }
});

test('fallbacks: only on optional roles, to an existing role of the same type', () => {
  const byPath = Object.fromEntries(roles.map((r) => [r.path, r]));
  for (const r of roles) {
    if (!('fallback' in r)) continue;
    assert.equal(r.core, false, `${r.path} is core and has a fallback`);
    assert.equal(typeof r.fallback, 'string', r.path);
    const target = byPath[r.fallback];
    assert.ok(target, `${r.path} falls back to ${r.fallback}, which is not a role`);
    assert.equal(target.$type, r.$type, `${r.path} and its fallback ${r.fallback} differ in type`);
  }
});

test('fallbacks: every chain ends at a core role, with no cycle', () => {
  const byPath = Object.fromEntries(roles.map((r) => [r.path, r]));
  for (const r of roles.filter((x) => 'fallback' in x)) {
    const trail = [r.path];
    let cur = byPath[r.fallback];
    while (cur && !cur.core) {
      assert.ok(!trail.includes(cur.path), `fallback cycle: ${[...trail, cur.path].join(' -> ')}`);
      trail.push(cur.path);
      assert.ok('fallback' in cur, `${r.path}: the chain stops at ${cur.path}, which is optional and has no fallback`);
      cur = byPath[cur.fallback];
    }
    assert.ok(cur && cur.core, `${r.path}: the chain does not end at a core role`);
  }
});

test('the fallback roles are in roles.json and the spec', () => {
  const want = {
    'surface.selected': 'surface.navigation-hover', 'accent.visited': 'accent.default',
    'text.on-navigation-hover': 'text.heading', 'text.on-selected': 'text.heading',
  };
  const spec = readFileSync(join(root, 'spec/0.1.md'), 'utf8');
  for (const [path, fb] of Object.entries(want)) {
    const r = roles.find((x) => x.path === path);
    assert.ok(r, `${path} missing`);
    assert.equal(r.$type, 'color');
    assert.equal(r.core, false);
    assert.equal(r.fallback, fb);
    assert.ok(spec.includes(`| \`${path}\` | color |`) && spec.includes(`| \`${fb}\` |`), `spec row for ${path}`);
  }
});

test('resolveRole follows a fallback, and returns the role itself when it is given', () => {
  const c = (hex) => ({ $type: 'color', $value: { hex } });
  const flat = { 'surface.navigation-hover': c('#111111'), 'accent.default': c('#222222'), 'text.heading': c('#444444') };
  assert.deepEqual(resolveRole(flat, 'surface.selected'), c('#111111'));
  assert.deepEqual(resolveRole(flat, 'accent.visited'), c('#222222'));
  assert.deepEqual(resolveRole(flat, 'text.on-navigation-hover'), c('#444444'));
  assert.deepEqual(resolveRole(flat, 'text.on-selected'), c('#444444'));
  flat['text.on-selected'] = c('#555555');
  assert.deepEqual(resolveRole(flat, 'text.on-selected'), c('#555555'));
  flat['accent.visited'] = c('#333333');
  assert.deepEqual(resolveRole(flat, 'accent.visited'), c('#333333'));
  assert.equal(resolveRole(flat, 'shell.default'), undefined);
});

test('every terminal role has a fallback, and each bright colour falls back to its normal colour', () => {
  const want = {
    'terminal.black': 'text.on-light', 'terminal.red': 'status.danger', 'terminal.green': 'status.success',
    'terminal.yellow': 'status.warning', 'terminal.blue': 'accent.default', 'terminal.magenta': 'accent.visited',
    'terminal.cyan': 'status.info', 'terminal.white': 'text.secondary',
  };
  const spec = readFileSync(join(root, 'spec/0.1.md'), 'utf8');
  const terminal = roles.filter((r) => r.group === 'terminal');
  assert.equal(terminal.length, 16);
  for (const r of terminal) {
    const name = r.path.slice('terminal.'.length);
    const fb = name.startsWith('bright-') ? `terminal.${name.slice('bright-'.length)}` : want[r.path];
    assert.equal(r.fallback, fb, r.path);
    assert.ok(spec.includes(`| \`${r.path}\` | color | ${r.description} | \`${fb}\` |`), `spec row for ${r.path}`);
  }
});

test('resolveRole gives all sixteen terminal colours from a sheet with none of them', () => {
  const c = (hex) => ({ $type: 'color', $value: { hex } });
  const flat = {
    'text.on-light': c('#000001'), 'text.secondary': c('#000002'), 'status.danger': c('#000003'),
    'status.success': c('#000004'), 'status.warning': c('#000005'), 'accent.default': c('#000006'), 'status.info': c('#000007'),
  };
  assert.deepEqual(resolveRole(flat, 'terminal.bright-black'), c('#000001'));
  assert.deepEqual(resolveRole(flat, 'terminal.bright-white'), c('#000002'));
  assert.deepEqual(resolveRole(flat, 'terminal.bright-magenta'), c('#000006'));
  assert.deepEqual(resolveRole(flat, 'terminal.cyan'), c('#000007'));
  flat['terminal.white'] = c('#000008');
  assert.deepEqual(resolveRole(flat, 'terminal.bright-white'), c('#000008'));
  for (const r of roles.filter((x) => x.group === 'terminal')) assert.ok(resolveRole(flat, r.path), r.path);
});
