/* ==========================================================================
   Akeera Analytics — tracker
   --------------------------------------------------------------------------
   Har page me sirf ek line daalni hai, </body> se thoda pehle:

       <script src="analytics.js" defer></script>

   Niche do line badalni hai: ENDPOINT aur KEY.
   ENDPOINT = Apps Script ka Web app URL
   KEY      = wahi SECRET jo aapne .gs file me likha hai

   Ye koi IP, naam ya number nahi bhejta — browser deta hi nahi.
   ========================================================================== */
(function () {
  'use strict';

  var ENDPOINT = 'https://script.googleusercontent.com/a/macros/akeeraautomations.com/echo?user_content_key=AYwcFuoUUS9tVdHaVynHCGhcR1R3TyfwOpNxFRfRNTgRHHS-c_V8MwtXdtoT9HyHPIa-mQ_oUBUQyuTpou-Dhi_BGeEEKpmt4aCBIQ9kuVTyhFtITVCQziBgf9Z3zsCxYfvLbIq2iy9FdxvjjUyeo2jW4MFd3Awy7LiXEi1umN_T4eA1ACv-ybfKGm1dBz1u8jinlb5oLemzAFSVSC2Gy9mGxrmuHM_K9CNpdK-iJDz3GeInpOvfsilNFgtxyp5zmhs1nMPYSm1vgX89IvxMAWl3upFPgIEnJRXYZB5zyHu55NI2gutjNdfM7C-KSGhpOQ&lib=Mzy0VrABGLyeSz4MRs9tzA-EQYrSa__M5';
  var KEY      = 'meranamesandeephai1008202619971996';

  /* --- respect karo: DNT on hai ya user ne opt out kiya hai --- */
  try {
    if (navigator.doNotTrack === '1' || window.doNotTrack === '1') return;
    if (localStorage.getItem('ak_optout') === '1') return;
  } catch (e) { /* storage band hai to chalne do */ }

  if (ENDPOINT.indexOf('http') !== 0) return;          // setup adhoora
  if (location.protocol === 'file:') return;           // local file pe mat chalo

  /* ---------------- ids ---------------- */
  function rid() {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
  function store(kind, key, val) {
    try {
      var s = kind === 'local' ? localStorage : sessionStorage;
      if (val !== undefined) { s.setItem(key, val); return val; }
      return s.getItem(key);
    } catch (e) { return null; }
  }

  var vid    = store('local', 'ak_vid');
  var isNew  = !vid;
  if (!vid) vid = store('local', 'ak_vid', rid());

  var sid = store('session', 'ak_sid');
  if (!sid) sid = store('session', 'ak_sid', rid());

  /* ---------------- source ---------------- */
  var qs = new URLSearchParams(location.search);
  var utmSource   = qs.get('utm_source');
  var utmCampaign = qs.get('utm_campaign') || qs.get('utm_medium') || '';
  var ref = document.referrer || '';
  var refHost = '';
  try { if (ref) refHost = new URL(ref).hostname.replace(/^www\./, ''); } catch (e) {}

  var source = 'Direct', stype = 'direct';

  if (utmSource) {
    source = utmSource; stype = 'campaign';
  } else if (refHost && refHost !== location.hostname.replace(/^www\./, '')) {
    source = refHost;
    if (/google\.|bing\.|duckduckgo|yahoo\./.test(refHost))              stype = 'search';
    else if (/facebook|instagram|linkedin|twitter|x\.com|t\.co|whatsapp|wa\.me|youtube|telegram/.test(refHost)) stype = 'social';
    else if (/mail\.google|outlook|mail\./.test(refHost))                stype = 'email';
    else                                                                  stype = 'referral';
  }

  /* ---------------- device ---------------- */
  var ua = navigator.userAgent || '';
  var device = /Tablet|iPad/i.test(ua) ? 'Tablet'
             : /Mobi|Android|iPhone/i.test(ua) ? 'Mobile' : 'Desktop';

  function pick(pairs, dflt) {
    for (var i = 0; i < pairs.length; i++) if (pairs[i][1].test(ua)) return pairs[i][0];
    return dflt;
  }
  var browser = pick([
    ['Edge', /Edg\//], ['Opera', /OPR\//], ['Samsung', /SamsungBrowser/],
    ['Chrome', /Chrome|CriOS/], ['Safari', /Safari/], ['Firefox', /Firefox|FxiOS/]
  ], 'Other');
  var os = pick([
    ['Android', /Android/], ['iOS', /iPhone|iPad|iPod/], ['Windows', /Windows/],
    ['macOS', /Mac OS X/], ['Linux', /Linux/]
  ], 'Other');

  var country = '';
  try {
    var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    country = tz;                                  // e.g. "Asia/Calcutta"
  } catch (e) {}

  /* ---------------- time + scroll ---------------- */
  var started = Date.now();
  var active  = 0;
  var lastTick = Date.now();
  var maxScroll = 0;
  var sent = false;

  function tick() {
    var now = Date.now();
    if (!document.hidden) active += now - lastTick;
    lastTick = now;
  }
  setInterval(tick, 1000);

  function onScroll() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (h <= 0) { maxScroll = 100; return; }
    var pct = Math.round((window.scrollY / h) * 100);
    if (pct > maxScroll) maxScroll = Math.min(100, pct);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- bhejo ---------------- */
  function send() {
    if (sent) return;
    sent = true;
    tick();

    var body = JSON.stringify({
      k: KEY,
      vid: vid, sid: sid, nv: isNew,
      p: location.pathname + location.search.slice(0, 120),
      t: (document.title || '').slice(0, 200),
      sec: Math.round(active / 1000),
      scr: maxScroll,
      src: source, stype: stype, camp: utmCampaign,
      dev: device, br: browser, os: os,
      scn: window.screen ? (screen.width + 'x' + screen.height) : '',
      cty: country,
      lang: (navigator.language || '').slice(0, 12)
    });

    var ok = false;
    try {
      ok = !!(navigator.sendBeacon &&
              navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain;charset=UTF-8' })));
    } catch (e) {}

    if (!ok) {
      try {
        fetch(ENDPOINT, {
          method: 'POST', mode: 'no-cors', keepalive: true,
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: body
        });
      } catch (e) {}
    }
  }

  /* page band hote hi, ya tab chhodte hi bhej do */
  window.addEventListener('pagehide', send);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) send();
  });

  /* 30 second ruk gaya to abhi bhej do — band karne ka intezaar nahi */
  setTimeout(send, 30000);

  /* opt out karne ke liye: console me akOptOut() chalao */
  window.akOptOut = function () {
    try { localStorage.setItem('ak_optout', '1'); } catch (e) {}
    return 'Tracking band. Is browser me ab data nahi jayega.';
  };
})();
