/* Whole-page translation (English -> Bangla). Toggle from popup, right-click menu. */
(function () {
  if (window.__thPage) return; window.__thPage = true;
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'TEXTAREA', 'INPUT', 'SELECT', 'SVG', 'MATH']);
  const orig = new Map(); let active = false, bar = null, cancel = false;

  function nodes() {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        const p = n.parentElement;
        if (!p || SKIP.has(p.tagName.toUpperCase()) || p.closest('[contenteditable=""],[contenteditable="true"],[translate="no"]')) return NodeFilter.FILTER_REJECT;
        if (!/[A-Za-z]{2,}/.test(n.nodeValue) || orig.has(n)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const out = []; for (let n; (n = w.nextNode()) && out.length < 3000;) out.push(n);
    const vh = innerHeight;
    const dist = n => { const r = n.parentElement.getBoundingClientRect(); return r.bottom < 0 ? 1e6 + Math.abs(r.bottom) : Math.max(0, r.top - vh); };
    return out.map(n => [dist(n), n]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  }
  function ui(text, withBtn) {
    if (!bar) {
      const h = document.createElement('div'); h.style.cssText = 'all:initial;position:fixed;z-index:2147483647;right:16px;bottom:16px';
      const r = h.attachShadow({ mode: 'open' });
      r.innerHTML = '<style>div{font:14px "Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif;background:#2563eb;color:#fff;border-radius:99px;padding:8px 16px;box-shadow:0 6px 20px rgba(0,0,0,.3);display:flex;gap:10px;align-items:center}button{font:inherit;border:0;border-radius:99px;padding:2px 10px;cursor:pointer;background:#fff;color:#2563eb}</style><div><span></span><button></button></div>';
      document.documentElement.append(h); bar = h;
      r.querySelector('button').onclick = () => toggle();
    }
    const r = bar.shadowRoot; r.querySelector('span').textContent = text;
    const b = r.querySelector('button'); b.hidden = !withBtn; b.textContent = withBtn;
  }
  function send(texts) {
    return new Promise((res, rej) => chrome.runtime.sendMessage({ type: 'batch', texts }, r => {
      if (chrome.runtime.lastError || !r || !r.ok) rej(new Error('fail')); else res(r.data.items);
    }));
  }
  async function run() {
    active = true; cancel = false;
    ui('অনুবাদ চলছে…', 'থামুন');
    const list = nodes(), total = list.length;
    if (!total) { ui('অনুবাদের মতো ইংরেজি লেখা পাওয়া যায়নি', 'ঠিক আছে'); active = false; return; }
    const batches = []; let cur = [], len = 0;
    for (const n of list) {
      const t = n.nodeValue.trim();
      if (cur.length >= 25 || len + t.length > 3000) { batches.push(cur); cur = []; len = 0; }
      cur.push(n); len += t.length;
    }
    if (cur.length) batches.push(cur);
    let done = 0, failed = 0, bi = 0;
    const worker = async () => {
      while (!cancel && bi < batches.length) {
        const b = batches[bi++];
        try {
          const tr = await send(b.map(n => n.nodeValue.trim()));
          b.forEach((n, i) => {
            if (!tr[i] || !n.isConnected) return;
            const v = n.nodeValue; orig.set(n, v);
            n.nodeValue = v.match(/^\s*/)[0] + tr[i] + v.match(/\s*$/)[0];
          });
        } catch (e) { failed++; }
        done += b.length; ui(`অনুবাদ চলছে… ${Math.min(100, Math.round(done / total * 100))}%`, 'থামুন');
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    ui(cancel ? 'থামানো হয়েছে' : failed ? 'কিছু অংশ অনুবাদ হয়নি (সার্ভিস সমস্যা)' : 'অনুবাদ সম্পন্ন', 'মূল ভাষা দেখুন');
  }
  function restore() {
    cancel = true; orig.forEach((v, n) => { if (n.isConnected) n.nodeValue = v; }); orig.clear(); active = false;
    if (bar) { bar.remove(); bar = null; }
  }
  function toggle() {
    if (bar && bar.shadowRoot.querySelector('button').textContent === 'থামুন') { cancel = true; return; }
    if (orig.size || active) restore(); else run();
  }
  chrome.runtime.onMessage.addListener((m, s, send) => {
    if (m.type === 'togglePage') { toggle(); send({ ok: true }); }
    if (m.type === 'pageState') send({ on: orig.size > 0 || active });
  });
})();
