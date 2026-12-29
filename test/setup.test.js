import test from 'node:test';
import assert from 'node:assert/strict';
import {spy, useFakeTimers} from 'sinon';
import MapboxDraw from '../index.js';
import createMap from './utils/create_map.js';
import makeMouseEvent from './utils/make_mouse_event.js';
import mouseClick from './utils/mouse_click.js';

test('waitForMapLoad: false allows drawing while unrelated tiles load', () => {
  const map = createMap();
  map.loaded = () => false;
  const addSource = spy(map, 'addSource');
  const draw = new MapboxDraw({waitForMapLoad: false});
  map.addControl(draw);

  assert.equal(addSource.callCount, 2);
  draw.changeMode('draw_point');
  mouseClick(map, makeMouseEvent(10, 20));
  assert.deepEqual(draw.getAll().features[0].geometry.coordinates, [10, 20]);

  map.fire('load');
  assert.equal(addSource.callCount, 2, 'load does not reconnect Draw');
  draw.onRemove();
  assert.deepEqual(map.sources, {});
});

test('Draw waits for load by default', () => {
  const map = createMap();
  map.loaded = () => false;
  const draw = new MapboxDraw();
  map.addControl(draw);
  assert.deepEqual(map.sources, {});

  map.fire('load');
  assert.ok(map.sources[MapboxDraw.constants.sources.HOT]);
  draw.onRemove();
});

test('Draw still connects if the load event has already fired', (t) => {
  const clock = useFakeTimers({toFake: ['setInterval', 'clearInterval']});
  t.after(() => clock.restore());
  const map = createMap();
  const draw = new MapboxDraw();
  map.loaded = () => false;
  map.addControl(draw);
  assert.deepEqual(map.sources, {});

  map.loaded = () => true;
  clock.tick(32);
  assert.ok(map.sources[MapboxDraw.constants.sources.HOT]);
  assert.equal(clock.countTimers(), 0);
  draw.onRemove();
});

test('removing Draw cancels a pending connection', (t) => {
  const clock = useFakeTimers({toFake: ['setInterval', 'clearInterval']});
  t.after(() => clock.restore());
  const map = createMap();
  map.loaded = () => false;
  const draw = new MapboxDraw();
  map.addControl(draw);
  draw.onRemove();

  map.loaded = () => true;
  map.fire('load');
  clock.tick(32);
  assert.deepEqual(map.sources, {});
  assert.equal(clock.countTimers(), 0);
});
