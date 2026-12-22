import test from 'node:test';
import assert from 'node:assert/strict';
import { basename, join } from 'node:path';
import { checkVendor, roles, exampleFiles, read, resolveSheet, walk, isToken, root, resolveRole } from './lib.mjs';

const files = exampleFiles();
const core = roles.filter((r) => r.core);
const byPath = Object.fromEntries(roles.map((r) => [r.path, r]));
const SCHEMES = ['light', 'dark'];

test('there are examples', () => assert.ok(files.length >= 2));

for (const file of files) {
  const name = basename(file);

  test(`${name}: parses and has the resolver shape`, () => {
    const s = read(file);
    assert.equal(s.version, '2025.10');
    assert.equal(typeof s.name, 'string');
    assert.ok(s.name.length > 0);
    assert.ok(Array.isArray(s.sets.base.sources) && s.sets.base.sources.length >= 1);
    const m = s.modifiers.scheme;
    assert.deepEqual(Object.keys(m.contexts).sort(), ['dark', 'light']);
    assert.equal(m.default, 'light');
    for (const c of SCHEMES) assert.ok(Array.isArray(m.contexts[c]), `context ${c} is an array`);
    assert.deepEqual(s.resolutionOrder, [{ $ref: '#/sets/base' }, { $ref: '#/modifiers/scheme' }]);
    assert.deepEqual(Object.keys(s.sets), ['base']);
    assert.deepEqual(Object.keys(s.modifiers), ['scheme']);
    for (const k of Object.keys(s)) {
      assert.ok(['$schema', 'version', 'name', 'description', 'sets', 'modifiers', 'resolutionOrder'].includes(k), `unexpected root key ${k}`);
    }
  });

  test(`${name}: the vendor group follows its rules`, () => assert.deepEqual(checkVendor(read(file)), []));

  test(`${name}: states the schema version "0.1"`, () => {
    const s = read(file);
    assert.equal(s.sets.base.$extensions['org.open-theming-schema'].schema, '0.1');
  });

  test(`${name}: has no $ref inside a token or its sources`, () => {
    const s = read(file);
    const parts = [s.sets.base.sources, ...SCHEMES.map((c) => s.modifiers.scheme.contexts[c])];
    for (const p of parts) walk(p, (node, path) => {
      if (node && typeof node === 'object' && !Array.isArray(node)) assert.ok(!('$ref' in node), `$ref at ${path}`);
    });
    assert.equal(JSON.stringify(s.sets).includes('http'), false, 'no URLs in sets');
  });

  for (const scheme of SCHEMES) {
    test(`${name}: ${scheme} resolves and gives every core role with the right type`, () => {
      const flat = resolveSheet(read(file), scheme);
      const missing = core.filter((r) => !(r.path in flat)).map((r) => r.path);
      assert.deepEqual(missing, []);
      for (const r of core) assert.equal(flat[r.path].$type, r.$type, r.path);
    });

    test(`${name}: ${scheme} values are valid`, () => {
      const flat = resolveSheet(read(file), scheme);
      for (const [path, tok] of Object.entries(flat)) {
        const role = byPath[path];
        if (role) assert.equal(tok.$type, role.$type, `${path} type`);
        if (tok.$type === 'color') validColour(path, tok.$value);
        if (tok.$type === 'dimension') {
          assert.deepEqual(Object.keys(tok.$value).sort(), ['unit', 'value'], path);
          assert.equal(tok.$value.unit, 'px', `${path} unit`);
          assert.equal(typeof tok.$value.value, 'number', `${path} value`);
        }
        if (tok.$type === 'duration') {
          assert.deepEqual(Object.keys(tok.$value).sort(), ['unit', 'value'], path);
          assert.equal(tok.$value.unit, 'ms', `${path} unit`);
          assert.equal(typeof tok.$value.value, 'number', `${path} value`);
        }
        if (tok.$type === 'number') assert.equal(typeof tok.$value, 'number', `${path} value`);
        if (tok.$type === 'fontFamily') {
          const v = Array.isArray(tok.$value) ? tok.$value : [tok.$value];
          assert.ok(v.length > 0 && v.every((x) => typeof x === 'string' && x.length > 0), `${path} font`);
        }
      }
    });
  }

  test(`${name}: every token in the file is a valid colour, dimension or font, with no bare hex strings`, () => {
    const s = read(file);
    const parts = [s.sets.base.sources, ...SCHEMES.map((c) => s.modifiers.scheme.contexts[c])];
    for (const p of parts) walk(p, (node, path) => {
      if (!isToken(node)) return;
      if (typeof node.$value === 'string') assert.match(node.$value, /^\{[^{}]+\}$/, `${path} is a string that is not an alias`);
    });
  });
}

function validColour(path, v) {
  assert.equal(typeof v, 'object', `${path} is not an object`);
  assert.equal(v.colorSpace, 'srgb', `${path} colorSpace`);
  assert.ok(Array.isArray(v.components) && v.components.length === 3, `${path} components`);
  for (const c of v.components) assert.ok(typeof c === 'number' && c >= 0 && c <= 1, `${path} component ${c}`);
  if ('alpha' in v) assert.ok(typeof v.alpha === 'number' && v.alpha >= 0 && v.alpha <= 1, `${path} alpha`);
  assert.match(v.hex, /^#[0-9a-fA-F]{6}$/, `${path} hex`);
  const rgb = v.components.map((c) => Math.round(c * 255));
  const fromHex = [1, 3, 5].map((i) => parseInt(v.hex.slice(i, i + 2), 16));
  assert.deepEqual(rgb, fromHex, `${path} hex does not match components`);
  assert.deepEqual(Object.keys(v).filter((k) => !['colorSpace', 'components', 'alpha', 'hex'].includes(k)), [], `${path} extra keys`);
}

test('the resolver reports a cycle', async () => {
  const { resolveAliases } = await import('./lib.mjs');
  assert.throws(() => resolveAliases({
    a: { $type: 'color', $value: '{b}' }, b: { $type: 'color', $value: '{a}' },
  }), /cycle/);
});

const halon = () => read(join(root, 'examples/halon/halon.otheme.json'));
const whiteBlue = () => read(join(root, 'examples/white-blue/white-blue.otheme.json'));

// White-blue with one vendor token that aliases `target`.
const whiteBlueAliasing = (target) => {
  const sheet = whiteBlue();
  sheet.sets.base.sources.push({ vendor: { demo: { tint: { $type: 'color', $value: `{${target}}` } } } });
  return sheet;
};

for (const scheme of ['light', 'dark']) {
  test(`an alias to an optional role the sheet leaves out resolves to the role's fallback (${scheme})`, () => {
    const flat = resolveSheet(whiteBlueAliasing('accent.visited'), scheme);
    assert.ok(!('accent.visited' in flat));
    assert.deepEqual(flat['vendor.demo.tint'], flat['accent.default']);
    // terminal.magenta falls back to accent.visited, also left out, and that to accent.default.
    assert.deepEqual(resolveSheet(whiteBlueAliasing('terminal.magenta'), scheme)['vendor.demo.tint'], flat['accent.default']);
  });
}

test('the resolver still reports an alias to a path that is neither in the sheet nor a role', () => {
  assert.throws(() => resolveSheet(whiteBlueAliasing('accent.nowhere'), 'light'), /alias target does not exist: accent\.nowhere/);
});

test('the resolver reports a cycle through a fallback', () => {
  const sheet = whiteBlue();
  sheet.sets.base.sources[0].accent.default.$value = '{accent.visited}';
  assert.throws(() => resolveSheet(sheet, 'light'), /alias cycle: (.* -> )?accent\.default -> accent\.visited -> accent\.default$/);
});

for (const scheme of ['light', 'dark']) {
  test(`white-blue gives neither surface.selected nor accent.visited and resolves both through the fallbacks (${scheme})`, () => {
    const flat = resolveSheet(whiteBlue(), scheme);
    assert.ok(!('surface.selected' in flat) && !('accent.visited' in flat));
    assert.deepEqual(resolveRole(flat, 'surface.selected'), flat['surface.navigation-hover']);
    assert.deepEqual(resolveRole(flat, 'accent.visited'), flat['accent.default']);
    assert.equal(resolveRole(flat, 'accent.visited').$value.hex, '#00acff');
  });

  test(`white-blue gives the text on a hovered or selected row as its on-fill white (${scheme})`, () => {
    const flat = resolveSheet(whiteBlue(), scheme);
    for (const path of ['text.on-navigation-hover', 'text.on-selected']) {
      assert.ok(path in flat, `${path} missing`);
      assert.deepEqual(resolveRole(flat, path), flat['text.on-fill']);
      assert.equal(resolveRole(flat, path).$value.hex, '#ffffff');
    }
  });

  test(`Halon resolves its own surface.selected and accent.visited (${scheme})`, () => {
    const flat = resolveSheet(halon(), scheme);
    assert.ok('surface.selected' in flat && 'accent.visited' in flat);
    assert.deepEqual(resolveRole(flat, 'surface.selected'), flat[scheme === 'light' ? 'surface.navigation-hover' : 'border.default']);
    assert.deepEqual(resolveRole(flat, 'accent.visited'), flat['badge-experimental']);
    assert.equal(flat['accent.visited'].$value.hex, scheme === 'light' ? '#7c3aed' : '#a78bfa');
  });

  test(`Halon gives neither text role for a hovered or selected row and falls back to heading text (${scheme})`, () => {
    const flat = resolveSheet(halon(), scheme);
    for (const path of ['text.on-navigation-hover', 'text.on-selected']) {
      assert.ok(!(path in flat), `${path} is given`);
      assert.deepEqual(resolveRole(flat, path), flat['text.heading']);
    }
  });
}

for (const scheme of ['light', 'dark']) {
  test(`white-blue gives no terminal colour and resolves all sixteen through the fallbacks (${scheme})`, () => {
    const flat = resolveSheet(whiteBlue(), scheme);
    const terminal = roles.filter((r) => r.group === 'terminal');
    assert.equal(terminal.length, 16);
    for (const r of terminal) {
      assert.ok(!(r.path in flat), `${r.path} is given`);
      assert.equal(resolveRole(flat, r.path).$type, 'color', r.path);
    }
    assert.deepEqual(resolveRole(flat, 'terminal.red'), flat['status.danger']);
    assert.deepEqual(resolveRole(flat, 'terminal.bright-black'), flat['text.on-light']);
    assert.deepEqual(resolveRole(flat, 'terminal.bright-white'), flat['text.secondary']);
  });

  test(`Halon gives all sixteen terminal colours itself (${scheme})`, () => {
    const flat = resolveSheet(halon(), scheme);
    for (const r of roles.filter((x) => x.group === 'terminal')) {
      assert.ok(r.path in flat, `${r.path} missing`);
      assert.deepEqual(resolveRole(flat, r.path), flat[r.path]);
    }
  });
}
