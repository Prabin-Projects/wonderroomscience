// When episodes appear on the site. `released` is a US date (YYYY-MM-DD). An episode goes live at 3:00 PM in New York
// on that date, or at its own `time` ("HH:MM", New York, 24-hour). Summer time is handled by the browser's time zone data.
(function () {
  const ZONE = 'America/New_York', USUAL = '15:00';
  const clock = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  // how far New York's clock is from UTC at a moment (ms)
  const offset = (ms) => { const p = {}; for (const x of clock.formatToParts(ms)) p[x.type] = +x.value; return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000; };
  const releaseTime = (e) => {
    const [y, m, d] = e.released.split('-').map(Number), [h, min] = (e.time || USUAL).split(':').map(Number), wall = Date.UTC(y, m - 1, d, h, min);
    return wall - offset(wall - offset(wall));
  };
  const planned = () => window.EPISODES.filter((e) => e.youtube && e.released);
  const isLive = (e) => !!(e && e.youtube && e.released) && Date.now() >= releaseTime(e);
  const live = () => planned().filter(isLive).sort((a, b) => releaseTime(b) - releaseTime(a));             // newest first
  const next = () => planned().filter((e) => !isLive(e)).sort((a, b) => releaseTime(a) - releaseTime(b))[0] || null;
  const date = (e, o) => new Date(releaseTime(e)).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: ZONE, ...o });
  // "Saturday, December 26 at 3:00 PM ET", and the same moment on the visitor's own clock (empty if it reads the same)
  const when = (e, zone) => { const t = new Date(releaseTime(e)), o = zone ? { timeZone: zone } : {}; return t.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', ...o }) + ' at ' + t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', ...o }); };
  const whenET = (e) => when(e, ZONE) + ' ET';
  const whenHere = (e) => (when(e) === when(e, ZONE) ? '' : when(e));
  const countdown = (e) => {
    const min = Math.max(1, Math.ceil((releaseTime(e) - Date.now()) / 60000)), d = Math.floor(min / 1440), h = Math.floor(min / 60) % 24, m = min % 60, n = (x, w) => x + ' ' + w + (x === 1 ? '' : 's');
    return d ? n(d, 'day') + (h ? ' ' + n(h, 'hour') : '') : h ? n(h, 'hour') + (m ? ' ' + n(m, 'minute') : '') : n(m, 'minute');
  };
  // call fn as soon as another episode goes live, even if the page has been open or asleep for days
  const onRelease = (fn) => {
    let count = live().length, timer;
    const check = () => { clearTimeout(timer); const now = live().length; if (now !== count) { count = now; fn(); } const e = next(); if (e) timer = setTimeout(check, Math.min(Math.max(releaseTime(e) - Date.now(), 0) + 500, 6 * 3600 * 1000)); };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    check();
  };
  window.Schedule = { releaseTime, isLive, live, next, date, whenET, whenHere, countdown, onRelease };
})();
