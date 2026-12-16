// Network work lives here so page CSP/CORS never gets in the way, and the AI key never reaches a web page.
const DICT = 'https://api.dictionaryapi.dev/api/v2/entries/en/';
const GTX = 'https://translate.googleapis.com/translate_a/single';
const MYMEMORY = 'https://api.mymemory.translated.net/get';
const cache = new Map();
const remember = (k, v) => { cache.set(k, v); if (cache.size > 300) cache.delete(cache.keys().next().value); return v; };

async function getJson(url, init) {
  const r = await fetch(url, init);
  if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
  return r.json();
}

// ---------- dictionary ----------
function stems(w) {
  const out = new Set();
  const add = s => { if (s.length > 2 && s !== w) out.add(s); };
  if (w.endsWith('ies')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('es')) add(w.slice(0, -2));
  if (w.endsWith('s')) add(w.slice(0, -1));
  if (w.endsWith('ied')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('ed')) { add(w.slice(0, -2)); add(w.slice(0, -1)); const b = w.slice(0, -2); if (/(.)\1$/.test(b)) add(b.slice(0, -1)); }
  if (w.endsWith('ing')) { const b = w.slice(0, -3); add(b); add(b + 'e'); if (/(.)\1$/.test(b)) add(b.slice(0, -1)); }
  if (w.endsWith('ly')) add(w.slice(0, -2));
  return [...out].slice(0, 4);
}

function parseDict(arr) {
  const e = arr[0] || {};
  const phon = (e.phonetics || []);
  const ipa = e.phonetic || (phon.find(p => p.text) || {}).text || '';
  const audios = phon.map(p => p.audio).filter(Boolean);
  const audio = audios.find(a => /-us\.mp3/.test(a)) || audios[0] || '';
  const meanings = [];
  for (const entry of arr) for (const m of entry.meanings || []) {
    meanings.push({
      pos: m.partOfSpeech,
      defs: (m.definitions || []).slice(0, 4).map(d => ({ def: d.definition, example: d.example || '' })),
      synonyms: [...new Set([...(m.synonyms || []), ...(m.definitions || []).flatMap(d => d.synonyms || [])])].slice(0, 8)
    });
  }
  return { word: e.word, ipa, audio, meanings };
}

async function dictLookup(word) {
  for (const w of [word, ...stems(word)]) {
    try {
      const d = parseDict(await getJson(DICT + encodeURIComponent(w)));
      d.base = w; return d;
    } catch (e) { if (e.status !== 404) throw e; }
  }
  return null;
}

// ---------- translation ----------
function parseGtx(j) {
  const main = (j[0] || []).map(s => s && s[0]).filter(Boolean).join('');
  const byPos = {};
  for (const e of j[1] || []) {
    const terms = (e[2] ? e[2].map(t => t[0]) : e[1]) || [];
    if (terms.length) byPos[e[0]] = terms.slice(0, 8);
  }
  return { main, byPos };
}

async function translate(text, withDict) {
  const q = new URLSearchParams({ client: 'gtx', sl: 'en', tl: 'bn', q: text });
  q.append('dt', 't'); if (withDict) q.append('dt', 'bd');
  try {
    const t = parseGtx(await getJson(GTX + '?' + q));
    if (t.main) return t;
  } catch (e) { /* fall through to the backup service */ }
  if (text.length > 480) throw new Error('অনুবাদ সার্ভিস এখন কাজ করছে না');
  const j = await getJson(MYMEMORY + '?' + new URLSearchParams({ q: text, langpair: 'en|bn' }));
  return { main: (j.responseData && j.responseData.translatedText) || '', byPos: {} };
}

async function lookup(word) {
  const key = 'w:' + word.toLowerCase();
  if (cache.has(key)) return cache.get(key);
  const [d, t] = await Promise.allSettled([dictLookup(word.toLowerCase()), translate(word.toLowerCase(), true)]);
  const dict = d.status === 'fulfilled' ? d.value : null;
  let bn = t.status === 'fulfilled' ? t.value : null;
  if (dict && dict.base !== word.toLowerCase() && (!bn || !bn.main || bn.main.toLowerCase() === word.toLowerCase())) {
    try { bn = await translate(dict.base, true); } catch (e) {}
  }
  if (!dict && !bn) throw new Error('এই শব্দের তথ্য পাওয়া যায়নি, ইন্টারনেট সংযোগ দেখুন');
  return remember(key, { word, dict, bn });
}

async function translatePhrase(text) {
  const key = 'p:' + text;
  if (cache.has(key)) return cache.get(key);
  return remember(key, { text, bn: await translate(text, false) });
}

async function translateBatch(texts) {
  texts = texts.map(t => String(t).slice(0, 900)).slice(0, 40);
  const clean = texts.map(t => t.replace(/\s*\n\s*/g, ' ').trim());
  try {
    const q = new URLSearchParams({ client: 'gtx', sl: 'en', tl: 'bn', q: clean.join('\n') }); q.append('dt', 't');
    const j = await getJson(GTX + '?' + q);
    const parts = (j[0] || []).map(s => s && s[0]).filter(x => x != null).join('').split('\n').map(s => s.trim());
    if (parts.length === clean.length) return parts;
  } catch (e) {}
  const out = new Array(clean.length).fill('');
  let i = 0;
  await Promise.all([0, 1, 2, 3].map(async () => {
    while (i < clean.length) { const k = i++; try { out[k] = (await translate(clean[k], false)).main; } catch (e) { out[k] = ''; } }
  }));
  return out;
}

const SYSTEM = 'তুমি একজন ইংরেজি-বাংলা ভাষা সহায়ক। সব উত্তর সহজ বাংলায় দেবে, ইংরেজি শব্দ ও উদাহরণ ইংরেজিতেই রাখবে। সংক্ষিপ্ত ও পরিষ্কার লিখবে, অপ্রয়োজনীয় ভূমিকা বা মার্কডাউন ব্যবহার করবে না।';


// ---------- messages ----------
chrome.runtime.onMessage.addListener((msg, sender, send) => {
  const run = async () => {
    if (msg.type === 'lookup') return lookup(String(msg.text).slice(0, 60));
    if (msg.type === 'phrase') return translatePhrase(String(msg.text).slice(0, 1500));
    if (msg.type === 'batch') return { items: await translateBatch(msg.texts || []) };
    if (msg.type === 'openViewer') { await chrome.tabs.create({ url: viewerUrl(msg.url) }); return {}; }
    throw new Error('unknown');
  };
  run().then(r => send({ ok: true, data: r }), e => send({ ok: false, error: e.message === 'NO_KEY' ? 'NO_KEY' : (e.message || 'সমস্যা হয়েছে') }));
  return true;
});

// ---------- context menu (works inside Chrome's own PDF viewer too) ----------
const viewerUrl = file => chrome.runtime.getURL('viewer.html') + (file ? '?file=' + file : '');

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'th-translate', title: 'ShobdoLens: "%s" -এর বাংলা অর্থ', contexts: ['selection'] });
  chrome.contextMenus.create({ id: 'th-page', title: 'ShobdoLens: পুরো পেজ বাংলায় অনুবাদ', contexts: ['page'] });
  chrome.contextMenus.create({ id: 'th-pdf', title: 'ShobdoLens PDF রিডারে খুলুন', contexts: ['link'], targetUrlPatterns: ['*://*/*.pdf', '*://*/*.pdf?*'] });
  syncRedirect();
});
chrome.runtime.onStartup.addListener(syncRedirect);

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'th-page' && tab) chrome.tabs.sendMessage(tab.id, { type: 'togglePage' }).catch(() => {});
  if (info.menuItemId === 'th-translate' && info.selectionText) {
    const text = info.selectionText.trim().slice(0, 500);
    // Prefer the normal toolbar popup (no extra taskbar window); fall back to a small window.
    chrome.storage.session.set({ pendingQuery: text }).then(() => chrome.action.openPopup()).catch(() => {
      chrome.windows.create({ url: chrome.runtime.getURL('popup.html') + '?q=' + encodeURIComponent(text) + '&win=1', type: 'popup', width: 420, height: 640 });
    });
  }
  if (info.menuItemId === 'th-pdf' && info.linkUrl) chrome.tabs.create({ url: viewerUrl(info.linkUrl) });
});

// optional: open every PDF link in the reader
async function syncRedirect() {
  const { autoPdf } = await chrome.storage.local.get({ autoPdf: false });
  const rules = autoPdf ? [{
    id: 1, priority: 1,
    action: { type: 'redirect', redirect: { regexSubstitution: viewerUrl('') + '?file=\\1' } },
    condition: { regexFilter: '^(https?://[^?#]+\\.pdf)(?:[?#].*)?$', resourceTypes: ['main_frame'] }
  }] : [];
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: [1], addRules: rules });
}
chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && c.autoPdf) syncRedirect(); });
