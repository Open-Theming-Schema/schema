import test from 'node:test';
import assert from 'node:assert/strict';
import { read, exampleFiles, resolveSheet, checkVendor } from './lib.mjs';
import { join } from 'node:path';
import { root } from './lib.mjs';

const halon = () => read(join(root, 'examples/halon/halon.otheme.json'));
const px = (value) => ({ $type: 'dimension', $value: { value, unit: 'px' } });

test('the Halon example has vendor.x-app.top-bar.height, 49px, in both schemes', () => {
  for (const scheme of ['light', 'dark']) {
    const flat = resolveSheet(halon(), scheme);
    assert.deepEqual(flat['vendor.x-app.top-bar.height'], { $type: 'dimension', $value: { value: 49, unit: 'px' } });
  }
  assert.deepEqual(checkVendor(halon()), []);
});

test('a sheet with an unknown vendor sub-group is accepted', () => {
  const s = halon();
  s.sets.base.sources.push({ vendor: { 'some-other-app': { thing: { size: px(7) } } } });
  assert.deepEqual(checkVendor(s), []);
  assert.equal(resolveSheet(s, 'light')['vendor.some-other-app.thing.size'].$value.value, 7);
});

test('a sheet without a vendor group is accepted', () => {
  for (const file of exampleFiles()) {
    const s = read(file);
    s.sets.base.sources = s.sets.base.sources.map(({ vendor, ...rest }) => rest);
    assert.ok(!JSON.stringify(s).includes('"vendor"'));
    assert.deepEqual(checkVendor(s), [], file);
    resolveSheet(s, 'light');
    resolveSheet(s, 'dark');
  }
});

test('a vendor token may alias a schema role', () => {
  const s = halon();
  s.sets.base.sources.push({ vendor: { 'x-app': { gap: { $type: 'dimension', $value: '{metrics.space.4}' } } } });
  assert.deepEqual(checkVendor(s), []);
  assert.equal(resolveSheet(s, 'light')['vendor.x-app.gap'].$value.value, 8);
});

test('a schema role that aliases a vendor token is rejected', () => {
  const s = halon();
  s.sets.base.sources.push({ metrics: { row: { height: { $type: 'dimension', $value: '{vendor.x-app.top-bar.height}' } } } });
  assert.deepEqual(checkVendor(s), ['metrics.row.height aliases the vendor token vendor.x-app.top-bar.height']);
});

test('the shape of the vendor group is checked: sub-groups are groups with plain names', () => {
  const bad = halon();
  bad.sets.base.sources.push({ vendor: { 'x.app': { a: px(1) } } });
  assert.match(checkVendor(bad)[0], /contains a dot/);
  const token = halon();
  token.sets.base.sources.push({ vendor: { 'x-app': px(1) } });
  assert.match(checkVendor(token)[0], /is not a group/);
  const whole = halon();
  whole.sets.base.sources.push({ vendor: px(1) });
  assert.match(checkVendor(whole)[0], /vendor is not a group/);
});
