const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

const script = fs.readFileSync(require.resolve('../assets/js/site-analytics.js'), 'utf8');

test('restoring a visible page records once and respects a changed opt-out', () => {
  const listeners = new Map();
  let choice = 'allow';
  const listen = (name, handler) => listeners.set(name, handler);
  const navigator = {onLine:false};
  const window = {addEventListener: listen};
  const document = {
    currentScript: {dataset: {measurementId: 'G-TEST'}}, title: 'Research', referrer: 'https://example.org/source?q=private',
    visibilityState: 'visible', createElement: () => ({}), head: {appendChild() {}},
    addEventListener: listen
  };
  vm.runInNewContext(script, {
    navigator, window, document, URL, location: new URL('https://kedmahamelberg.com/research/index'),
    localStorage: {getItem: () => JSON.stringify({choice})}
  });
  const views = () => window.dataLayer.filter(call => call[1] === 'page_view').length;
  assert.equal(views(), 0);
  navigator.onLine = true;
  listeners.get('online')();
  listeners.get('online')();
  listeners.get('pageshow')({persisted: false});
  assert.equal(views(), 1);
  document.visibilityState = 'hidden';
  listeners.get('pageshow')({persisted: true});
  assert.equal(views(), 1);
  document.visibilityState = 'visible';
  listeners.get('visibilitychange')();
  listeners.get('visibilitychange')();
  assert.equal(views(), 2);
  const [initial, restored] = window.dataLayer.filter(call => call[1] === 'page_view');
  assert.equal(initial[2].page_location, 'https://kedmahamelberg.com/research/');
  assert.equal(restored[2].page_location, initial[2].page_location);
  assert.equal(initial[2].page_referrer, 'https://example.org/source');
  assert.equal(restored[2].page_referrer, '');
  choice = 'deny';
  listeners.get('pageshow')({persisted: true});
  assert.equal(views(), 2);
  assert.equal(window['ga-disable-G-TEST'], true);
});
