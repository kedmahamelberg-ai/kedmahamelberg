(() => {
  'use strict';
  if (window.KHAnalytics) return;
  const id = document.currentScript?.dataset.measurementId || '';
  if (!/^G-[A-Z0-9]+$/.test(id) || !/^https?:$/.test(location.protocol)) return;
  const key = 'kh-analytics-consent-v1';
  let choice = null, loaded = false;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.choice === 'allow' || saved?.choice === 'deny') choice = saved.choice;
  } catch {}
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
    analytics_storage: choice === 'allow' ? 'granted' : 'denied', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied'
  });
  const cleanUrl = value => {
    try { const url = new URL(value); return /^https?:$/.test(url.protocol) ? url.origin : ''; }
    catch { return ''; }
  };
  let restoredArrival = false;
  function campaignFields() {
    const fields = {};
    if (restoredArrival || !location.search) return fields;
    const query = new URL(location.origin + '/' + location.search).searchParams;
    for (const [key, field] of [['utm_source', 'campaign_source'], ['utm_medium', 'campaign_medium'],
                                ['utm_campaign', 'campaign_name'], ['utm_content', 'campaign_content']]) {
      const value = query.get(key);
      if (value && /^[a-z0-9][a-z0-9_.-]{0,79}$/i.test(value)) fields[field] = value;
    }
    return fields;
  }
  const pageLocation = location.origin + location.pathname.replace(/\/index(?:\.html)?$/, '/');
  function event(name, properties = {}, referrer = document.referrer) {
    if (choice !== 'allow' || !loaded) return;
    window.gtag('event', name, {
      ...properties, ...campaignFields(), page_location: pageLocation,
      page_title: document.title, page_referrer: cleanUrl(referrer)
    });
  }
  function load(referrer = document.referrer) {
    if (choice !== 'allow' || loaded || navigator.onLine === false || document.visibilityState === 'hidden') return;
    loaded = true;
    window['ga-disable-' + id] = false;
    window.gtag('consent', 'update', {analytics_storage: 'granted'});
    window.gtag('js', new Date());
    window.gtag('config', id, {
      send_page_view: false, allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: pageLocation,
      page_referrer: ''
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(script);
    event('page_view', {}, referrer);
  }
  function clearCookies() {
    const names = document.cookie.split(';').map(c => c.trim().split('=')[0])
      .filter(n => /^_ga(?:_|$)|^_gid$|^_gat/.test(n));
    for (const name of names) {
      document.cookie = name + '=;Max-Age=0;path=/;SameSite=Lax';
      const domain = location.hostname.split('.');
      while (domain.length > 1) {
        document.cookie = name + '=;Max-Age=0;path=/;domain=.' + domain.join('.') + ';SameSite=Lax';
        domain.shift();
      }
    }
  }
  function choose(value) {
    choice = value === 'allow' ? 'allow' : 'deny';
    try { localStorage.setItem(key, JSON.stringify({choice, at: Date.now()})); } catch {}
    panel.hidden = true;
    window.gtag('consent', 'update', {analytics_storage: choice === 'allow' ? 'granted' : 'denied'});
    if (choice === 'allow') load();
    else {
      window['ga-disable-' + id] = true;
      clearCookies();
      if (loaded) location.reload();
    }
  }
  const panel = document.createElement('section');
  panel.className = 'kh-analytics-banner';
  panel.setAttribute('aria-label', 'Analytics cookie choice');
  panel.hidden = choice !== null;
  panel.innerHTML = '<p><strong>Another cookie request? We understand.</strong><br>Would it be too much to ask for your help improving this independent website? Analytics cookies show which pages readers find useful. Your choice is optional and you can change it anytime. <a href="/privacy/">Privacy details</a></p><div><button type="button" data-kh-choice="allow">Allow analytics cookies</button><button type="button" data-kh-choice="deny">Continue without cookies</button></div>';
  document.body.appendChild(panel);
  const settings = document.createElement('button');
  settings.type = 'button'; settings.className = 'kh-analytics-settings'; settings.textContent = 'Analytics cookies';
  settings.addEventListener('click', () => { panel.hidden = false; panel.querySelector('button').focus(); });
  (document.querySelector('footer') || document.body).appendChild(settings);
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-kh-choice]');
    if (button) { choose(button.dataset.khChoice); return; }
    const link = e.target.closest('a[href]');
    if (!link || choice !== 'allow') return;
    const raw = link.getAttribute('href');
    if (raw.startsWith('mailto:')) {
      event('contact_click');
      if (link.dataset.analytics === 'workshop-enquiry') event('workshop_enquiry_click');
      return;
    }
    try {
      const url = new URL(raw, location.href);
      if (!/^https?:$/.test(url.protocol)) return;
      if (/\.(pdf|docx?)$/i.test(url.pathname)) {
        event('file_download', {file_name: url.pathname.split('/').pop(), link_domain: url.hostname});
      } else if (url.hostname !== location.hostname) {
        event('outbound_click', {link_domain: url.hostname, link_path: url.pathname});
      }
    } catch {}
  });
  let restoredViewPending = false;
  function recordVisibleView() {
    if (navigator.onLine === false || document.visibilityState === 'hidden') return;
    if (loaded && !restoredViewPending) return;
    const referrer = restoredViewPending ? '' : document.referrer;
    restoredViewPending = false;
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved?.choice === 'allow' || saved?.choice === 'deny') choice = saved.choice;
    } catch {}
    window['ga-disable-' + id] = choice !== 'allow';
    if (choice !== 'allow') return;
    if (loaded) event('page_view', {}, '');
    else load(referrer);
  }
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    restoredArrival = true;
    restoredViewPending = true;
    recordVisibleView();
  });
  document.addEventListener('visibilitychange', recordVisibleView);
  window.addEventListener('online', recordVisibleView);
  window.KHAnalytics = {choose};
  recordVisibleView();
})();
