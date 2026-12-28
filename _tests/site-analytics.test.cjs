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
    visibilityState: 'visible', cookie:'', createElement: () => ({setAttribute(){},addEventListener(){}}), head: {appendChild() {}}, body:{appendChild(){}}, querySelector(){return null;},
    addEventListener: listen
  };
  vm.runInNewContext(script, {
    navigator, window, document, URL, location: new URL('https://kedmahamelberg.com/research/index?utm_source=newsletter&email=private'),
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
  assert.equal(initial[2].page_referrer, 'https://example.org');
  assert.equal(initial[2].campaign_source, 'newsletter');
  assert.equal(restored[2].campaign_source, undefined);
  assert.equal(restored[2].page_referrer, '');
  choice = 'deny';
  listeners.get('pageshow')({persisted: true});
  assert.equal(views(), 2);
  assert.equal(window['ga-disable-G-TEST'], true);
});

test('new visitors choose explicitly; declining never loads Google', () => {
  const nodes=[],listeners=new Map(),storage=new Map();
  const document={currentScript:{dataset:{measurementId:'G-TEST'}},title:'Home',referrer:'',visibilityState:'visible',cookie:'',head:{appendChild(n){nodes.push(n)}},body:{appendChild(n){nodes.push(n)}},querySelector(){return null},createElement(){return {setAttribute(){},addEventListener(){},querySelector(){return {focus(){}}}}},addEventListener(n,f){listeners.set(n,f)}};
  const window={addEventListener(){}};
  vm.runInNewContext(script,{window,document,navigator:{onLine:true},Date,URL,location:new URL('https://kedmahamelberg.com/'),localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}});
  const panel=nodes.find(n=>n.className==='kh-analytics-banner');
  assert.equal(panel.hidden,false);
  assert.equal(window.dataLayer.find(c=>c[0]==='consent')[2].analytics_storage,'denied');
  assert.equal(nodes.some(n=>n.src),false);
  window.KHAnalytics.choose('deny');
  assert.equal(panel.hidden,true);assert.equal(nodes.some(n=>n.src),false);
  window.KHAnalytics.choose('allow');
  assert.equal(nodes.filter(n=>n.src?.includes('googletagmanager')).length,1);
  assert.equal(window.dataLayer.filter(c=>c[1]==='page_view').length,1);
});
