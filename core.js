/* Shared by web pages (content.js), the popup and the PDF reader.
   Exposes window.ThLookup = { createCard, attach } */
(function (g) {
  if (g.ThLookup) return;
  const WORD = /^[A-Za-z][A-Za-z'’-]{0,40}$/;
  const POS_BN = { noun: 'বিশেষ্য', verb: 'ক্রিয়া', adjective: 'বিশেষণ', adverb: 'ক্রিয়া বিশেষণ', pronoun: 'সর্বনাম', preposition: 'পদান্বয়ী', conjunction: 'সংযোজক', interjection: 'আবেগসূচক', exclamation: 'আবেগসূচক', article: 'নির্দেশক', determiner: 'নির্ধারক', abbreviation: 'সংক্ষেপ', phrase: 'বাক্যাংশ' };
  let S = { trigger: 'dblclick', showExamples: true, ignore: '' };
  const loadSettings = () => chrome.storage.local.get(S).then(v => { S = Object.assign(S, v); }).catch(() => {});
  loadSettings();
  chrome.storage.onChanged.addListener((c, a) => { if (a === 'local') loadSettings(); });

  const CSS = `
:host{all:initial}
*{box-sizing:border-box}
.card{--bg:#fff;--ink:#16182b;--mut:#62688a;--line:#e3e6f2;--acc:#2563eb;--chip:#eef2ff;--bn:#0b5d3b;--bnbg:#e8f8f0;
  width:min(380px,calc(100vw - 16px));max-height:min(520px,calc(100vh - 16px));overflow:auto;background:var(--bg);color:var(--ink);
  border:1px solid var(--line);border-radius:16px;box-shadow:0 18px 50px rgba(15,20,50,.28);
  font:14px/1.55 "Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif;padding:14px 16px;text-align:left}
@media(prefers-color-scheme:dark){.card{--bg:#151829;--ink:#eef0fb;--mut:#a1a7c4;--line:#2a2e4a;--acc:#8ab4ff;--chip:#222744;--bn:#7ee2b0;--bnbg:#16332a}}
.row{display:flex;align-items:center;gap:8px}
.w{font:700 22px/1.2 Inter,system-ui,sans-serif;word-break:break-word}
.ipa{color:var(--mut);font:14px Inter,system-ui,sans-serif}
.sp{flex:1}
button{font:inherit;color:inherit;border:0;background:transparent;cursor:pointer;border-radius:8px}
.ib{width:32px;height:32px;font-size:16px;line-height:1}.ib:hover{background:var(--chip)}
.bn{background:var(--bnbg);color:var(--bn);border-radius:12px;padding:10px 12px;margin:10px 0 6px;font-size:18px;font-weight:600;line-height:1.45}
h4{margin:12px 0 4px;font-size:12px;letter-spacing:.4px;color:var(--mut);font-weight:600;text-transform:uppercase}
.pos{display:inline-block;background:var(--chip);color:var(--acc);border-radius:6px;padding:0 8px;font-size:12px;font-weight:600;margin-right:6px}
.bnpos{margin:3px 0}
.card>.row:first-child{cursor:move;touch-action:none;user-select:none}
.card>.row:first-child button{cursor:pointer}
.pron{margin:8px 0 0;font-size:15px}
.pron2{margin:6px 0 0;color:var(--mut);font-size:13px}
.def{margin:6px 0 0}.ex{color:var(--mut);font-style:italic;margin:1px 0 0 12px;font-family:Inter,system-ui,sans-serif;font-size:13px}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.chip{background:var(--chip);color:var(--acc);padding:1px 10px;border-radius:99px;font-size:13px;font-family:Inter,system-ui,sans-serif}.chip:hover{filter:brightness(.95);text-decoration:underline}
.more{color:var(--acc);margin-top:8px;font-size:13px;padding:2px 0}
.ai{margin-top:12px;border-top:1px solid var(--line);padding-top:10px}
.aib{background:var(--acc);color:#fff;padding:6px 14px;font-weight:600}.aib:disabled{opacity:.5}
.aitext{white-space:pre-wrap;margin-top:8px}
.err{color:#c62839}.mutedtxt{color:var(--mut)}
.spin{width:18px;height:18px;border:2px solid var(--line);border-top-color:var(--acc);border-radius:50%;animation:r .8s linear infinite;display:inline-block;vertical-align:-4px;margin-right:8px}
@keyframes r{to{transform:rotate(360deg)}}
.bub{position:fixed;width:30px;height:30px;border-radius:50%;background:#2563eb;color:#fff;font:700 15px "Hind Siliguri",system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.3)}
.bub:hover{filter:brightness(1.1)}
@media(prefers-reduced-motion:reduce){.spin{animation:none}}
`;

  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(txt, cls, title, fn) { const b = el('button', cls, txt); b.type = 'button'; if (title) { b.title = title; b.setAttribute('aria-label', title); } b.onclick = fn; return b; }
  function send(msg) {
    return new Promise((res, rej) => {
      try {
        chrome.runtime.sendMessage(msg, r => {
          if (chrome.runtime.lastError) return rej(new Error('এক্সটেনশনটি রিলোড হয়েছে, পাতাটি রিফ্রেশ করুন'));
          r && r.ok ? res(r.data) : rej(new Error((r && r.error) || 'সমস্যা হয়েছে'));
        });
      } catch (e) { rej(new Error('এক্সটেনশনটি রিলোড হয়েছে, পাতাটি রিফ্রেশ করুন')); }
    });
  }


  // ---- IPA -> approximate Bangla letters / English respelling ----
  const V = { 'iː':['ঈ','ী'],'ɪ':['ই','ি'],'i':['ই','ি'],'e':['এ','ে'],'ɛ':['এ','ে'],'æ':['অ্যা','্যা'],'ɑː':['আ','া'],'ɑ':['আ','া'],'ɒ':['অ',''],'ɔː':['অ','ো'],'ɔ':['অ','ো'],'ʊ':['উ','ু'],'u':['উ','ু'],'uː':['ঊ','ূ'],'ʌ':['আ','া'],'ə':['আ','া'],'ɜː':['আর','ার'],'ɜ':['আর','ার'],'ɚ':['আর','ার'],'ɝ':['আর','ার'],'aɪ':['আই','াই'],'aʊ':['আউ','াউ'],'eɪ':['এই','েই'],'oʊ':['ও','ো'],'əʊ':['ও','ো'],'o':['ও','ো'],'ɔɪ':['অয়','য়'],'ɪə':['ইয়া','িয়া'],'eə':['এয়া','েয়া'],'ʊə':['উয়া','ুয়া'],'a':['আ','া'] };
  const C = { 'tʃ':'চ','dʒ':'জ','p':'প','b':'ব','t':'ট','d':'ড','k':'ক','g':'গ','ɡ':'গ','f':'ফ','v':'ভ','θ':'থ','ð':'দ','s':'স','z':'জ','ʃ':'শ','ʒ':'জ','h':'হ','m':'ম','n':'ন','ŋ':'ং','l':'ল','ɫ':'ল','r':'র','ɹ':'র','ɾ':'ট','j':'ইয়','w':'ও','ʔ':'' };
  const L = { 'iː':'ee','ɪ':'i','i':'ee','e':'e','ɛ':'e','æ':'a','ɑː':'ah','ɑ':'ah','ɒ':'o','ɔː':'aw','ɔ':'aw','ʊ':'u','u':'oo','uː':'oo','ʌ':'u','ə':'uh','ɜː':'er','ɜ':'er','ɚ':'er','ɝ':'er','aɪ':'eye','aʊ':'ow','eɪ':'ay','oʊ':'oh','əʊ':'oh','o':'oh','ɔɪ':'oy','ɪə':'eer','eə':'air','ʊə':'oor','a':'ah','tʃ':'ch','dʒ':'j','θ':'th','ð':'dh','ʃ':'sh','ʒ':'zh','ŋ':'ng','ɡ':'g','ɹ':'r','ɾ':'t','j':'y','ɫ':'l','ʔ':'' };
  const KEYS = Object.keys(Object.assign({}, V, C, L)).sort((a, b) => b.length - a.length);
  function tok(ipa) {
    const s = ipa.replace(/[\/\[\]().]/g, ''), out = []; let i = 0;
    while (i < s.length) {
      if (s[i] === 'ˈ' || s[i] === 'ˌ') { out.push({ stress: s[i] }); i++; continue; }
      const k = KEYS.find(k => s.startsWith(k, i));
      if (k) { out.push({ k }); i += k.length; if (s[i] === 'ː' && !k.endsWith('ː')) i++; } else i++;
    }
    return out;
  }
  function ipaBn(ipa) {
    let r = '', prevC = false, started = false;
    for (const t of tok(ipa)) {
      if (t.stress) continue;
      if (V[t.k]) { r += prevC ? V[t.k][1] : V[t.k][0]; prevC = false; }
      else if (C[t.k] != null) {
        if (t.k === 'ŋ') { r += 'ং'; prevC = false; started = true; continue; }
        if (prevC && t.k === 'j') { r += '্য'; continue; }
        if (prevC && t.k === 'w') { r += '্ব'; continue; }
        if (prevC) r += '্';
        r += C[t.k]; prevC = !!C[t.k]; started = true;
      }
    }
    return r;
  }
  function ipaEn(ipa) {
    let r = '', up = false;
    for (const t of tok(ipa)) {
      if (t.stress) { up = t.stress === 'ˈ'; if (r) r += '-'; continue; }
      let x = L[t.k] != null ? L[t.k] : (C[t.k] != null ? t.k : '');
      r += up ? x.toUpperCase() : x;
    }
    return r.replace(/-+$/, '');
  }

  let tts = null;
  function speak(text, audioUrl) {
    const fallback = () => {
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 0.9; speechSynthesis.speak(u);
      } catch (e) {}
    };
    if (!audioUrl) return fallback();
    try {
      if (tts) tts.pause();
      tts = new Audio(audioUrl);
      tts.play().catch(fallback);
    } catch (e) { fallback(); }
  }

  // ---------------------------------------------------------------- card
  function createCard(opts) {
    opts = opts || {};
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style'); style.textContent = CSS;
    const card = el('div', 'card');
    card.setAttribute('role', 'dialog');
    root.append(style, card);
    let token = 0, moved = false;
    if (!opts.inline) card.addEventListener('pointerdown', e => {
      const first = card.firstElementChild, t = e.composedPath()[0];
      if (!first || !first.classList.contains('row') || !first.contains(t) || (t.closest && t.closest('button'))) return;
      const r = card.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      card.setPointerCapture(e.pointerId); moved = true; e.preventDefault();
      const mv = ev => { card.style.left = Math.max(0, Math.min(innerWidth - 60, ev.clientX - dx)) + 'px'; card.style.top = Math.max(0, Math.min(innerHeight - 40, ev.clientY - dy)) + 'px'; };
      const up = () => { card.removeEventListener('pointermove', mv); card.removeEventListener('pointerup', up); };
      card.addEventListener('pointermove', mv); card.addEventListener('pointerup', up);
    });

    function head(wordText, ipa, audio, speakText, saveInfo) {
      const r = el('div', 'row');
      r.append(el('span', 'w', wordText));
      if (ipa) r.append(el('span', 'ipa', ipa));
      r.append(btn('🔊', 'ib', 'উচ্চারণ শুনুন', () => speak(speakText, audio)));
      r.append(el('span', 'sp'));
      if (saveInfo) {
        const save = btn('☆', 'ib', 'শব্দ সংরক্ষণ করুন', async () => {
          const { vocab } = await chrome.storage.local.get({ vocab: {} });
          const k = saveInfo.word.toLowerCase();
          if (vocab[k]) { delete vocab[k]; save.textContent = '☆'; }
          else { vocab[k] = { word: saveInfo.word, bn: saveInfo.bn, ipa: ipa || '', ts: Date.now(), sentence: saveInfo.sentence || '', url: opts.inline ? '' : location.href }; save.textContent = '★'; }
          await chrome.storage.local.set({ vocab });
        });
        chrome.storage.local.get({ vocab: {} }).then(v => { if (v.vocab[saveInfo.word.toLowerCase()]) save.textContent = '★'; });
        r.append(save);
      }
      if (!opts.inline) r.append(btn('✕', 'ib', 'বন্ধ করুন', () => api.hide()));
      return r;
    }

    function renderWord(data, sentence) {
      const d = data.dict, bn = data.bn || { main: '', byPos: {} };
      card.textContent = '';
      const shown = (d && d.base && d.base.toLowerCase() !== data.word.toLowerCase()) ? `${data.word} → ${d.base}` : data.word;
      card.append(head(shown, d && d.ipa, d && d.audio, d ? d.base : data.word, { word: d ? d.base : data.word, bn: bn.main, sentence }));
      if (d && d.ipa) {
        const pr = el('div', 'pron');
        pr.append(el('span', 'pos', 'উচ্চারণ'), document.createTextNode(ipaBn(d.ipa) + '  ·  ' + ipaEn(d.ipa)));
        card.append(pr);
      }
      if (bn.main) card.append(el('div', 'bn', bn.main));
      const posKeys = Object.keys(bn.byPos || {});
      if (posKeys.length) {
        card.append(el('h4', null, 'বাংলা অর্থ'));
        for (const p of posKeys) {
          const row = el('div', 'bnpos');
          row.append(el('span', 'pos', POS_BN[p] || p), document.createTextNode(bn.byPos[p].join(', ')));
          card.append(row);
        }
      }
      if (d && d.meanings.length) {
        card.append(el('h4', null, 'English definition'));
        const box = el('div');
        d.meanings.forEach((m, mi) => {
          const hidden = mi >= 2;
          const group = el('div'); if (hidden) group.hidden = true;
          m.defs.forEach((df, i) => {
            const p = el('div', 'def');
            if (i === 0) p.append(el('span', 'pos', m.pos));
            p.append(document.createTextNode(df.def));
            group.append(p);
            if (S.showExamples && df.example) group.append(el('div', 'ex', '“' + df.example + '”'));
          });
          if (m.synonyms.length) {
            const chips = el('div', 'chips');
            m.synonyms.forEach(s => chips.append(btn(s, 'chip', null, () => api.show(s, sentence))));
            group.append(chips);
          }
          box.append(group);
        });
        card.append(box);
        if (d.meanings.length > 2) {
          const more = btn('আরও অর্থ দেখুন ▾', 'more', null, () => { box.querySelectorAll('[hidden]').forEach(x => x.hidden = false); more.remove(); });
          card.append(more);
        }
      } else if (!d) {
        card.append(el('div', 'mutedtxt', 'ইংরেজি সংজ্ঞা পাওয়া যায়নি, শুধু অনুবাদ দেখানো হচ্ছে।'));
      }
      
    }

    function renderPhrase(data) {
      card.textContent = '';
      card.append(head('অনুবাদ', '', '', data.text, null));
      card.append(el('div', 'bn', (data.bn && data.bn.main) || 'অনুবাদ পাওয়া যায়নি'));
      const q = el('div', 'ex', data.text.length > 200 ? data.text.slice(0, 200) + '…' : data.text);
      card.append(q);
      const ws = data.text.match(/[A-Za-z][A-Za-z'’-]*/g) || [];
      if (ws.length && ws.length <= 8) {
        const pr = el('div', 'pron2', 'উচ্চারণ লোড হচ্ছে…'); card.append(pr);
        Promise.allSettled(ws.map(w => send({ type: 'lookup', text: w }))).then(rs => {
          const bnp = [], enp = [];
          rs.forEach((r, i) => { const ipa = r.status === 'fulfilled' && r.value.dict && r.value.dict.ipa; bnp.push(ipa ? ipaBn(ipa) : ws[i]); enp.push(ipa ? ipaEn(ipa) : ws[i]); });
          pr.textContent = 'উচ্চারণ: ' + bnp.join(' ') + '  ·  ' + enp.join(' ');
        });
      }
    }

    function loading() {
      card.textContent = '';
      const r = el('div', 'row'); r.append(el('span', 'spin'), document.createTextNode('খুঁজছি…'));
      if (!opts.inline) { r.append(el('span', 'sp'), btn('✕', 'ib', 'বন্ধ করুন', () => api.hide())); }
      card.append(r);
    }
    function fail(e) {
      card.textContent = '';
      const r = el('div', 'row'); r.append(el('span', 'err', e.message), el('span', 'sp'));
      if (!opts.inline) r.append(btn('✕', 'ib', 'বন্ধ করুন', () => api.hide()));
      card.append(r);
    }

    const api = {
      host, card,
      async show(text, sentence) {
        const my = ++token;
        loading();
        try {
          const one = WORD.test(text);
          const data = await send(one ? { type: 'lookup', text } : { type: 'phrase', text });
          if (my !== token) return;
          one ? renderWord(data, sentence) : renderPhrase(data);
        } catch (e) { if (my === token) fail(e); }
      },
      hide() { token++; host.remove(); },
      place(rect) {
        if (moved) return;
        host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;left:0;top:0';
        card.style.position = 'fixed';
        document.documentElement.append(host);
        const w = Math.min(380, innerWidth - 16), gap = 10;
        let left = Math.max(8, Math.min(rect.left + rect.width / 2 - w / 2, innerWidth - w - 8));
        card.style.left = left + 'px';
        const below = rect.bottom + gap, h = Math.min(card.offsetHeight || 260, 520);
        card.style.top = (below + h < innerHeight ? below : Math.max(8, rect.top - gap - h)) + 'px';
      }
    };
    return api;
  }

  // ---------------------------------------------------------------- selection
  function attach(doc) {
    doc = doc || document;
    let card = null, bubble = null, lastDown = 0;
    const ignored = () => S.ignore.split(/[\s,]+/).filter(Boolean).some(d => location.hostname === d || location.hostname.endsWith('.' + d));
    const inEditable = n => { const e = n && (n.nodeType === 1 ? n : n.parentElement); return !!(e && e.closest('input,textarea,select,[contenteditable=""],[contenteditable="true"]')); };

    function clearUI() { if (card) { card.hide(); card = null; } if (bubble) { bubble.remove(); bubble = null; } }
    function sentenceOf(sel, word) {
      let n = sel.anchorNode; n = n && (n.nodeType === 1 ? n : n.parentElement);
      for (let i = 0; n && i < 4 && n.textContent.length < 120; i++) n = n.parentElement;
      const txt = ((n && n.textContent) || '').replace(/\s+/g, ' ');
      const i = txt.indexOf(word); if (i < 0) return '';
      const start = Math.max(txt.lastIndexOf('. ', i), txt.lastIndexOf('? ', i), txt.lastIndexOf('! ', i)) + 1;
      let end = txt.slice(i).search(/[.?!](\s|$)/); end = end < 0 ? txt.length : i + end + 1;
      return txt.slice(start, end).trim().slice(0, 400);
    }
    function read() {
      const sel = g.getSelection && g.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
      const text = sel.toString().trim().replace(/\s+/g, ' ');
      if (!text || text.length > 600 || !/[A-Za-z]/.test(text)) return null;
      if (inEditable(sel.anchorNode)) return null;
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      if (!rect.width && !rect.height) return null;
      return { text, rect, sel };
    }
    function open(info) {
      clearUI();
      card = createCard();
      card.place(info.rect);
      card.show(info.text, WORD.test(info.text) ? sentenceOf(info.sel, info.text) : '');
      requestAnimationFrame(() => card && card.place(info.rect));
      setTimeout(() => card && card.place(info.rect), 600);
    }
    function offerBubble(info) {
      clearUI();
      const h = document.createElement('div'); h.style.cssText = 'all:initial';
      const r = h.attachShadow({ mode: 'open' });
      const st = document.createElement('style'); st.textContent = CSS;
      let drag = false;
      const b = btn('অ', 'bub', 'বাংলা অনুবাদ (টেনে সরানো যায়)', () => { if (!drag) open(info); });
      b.style.touchAction = 'none'; b.style.cursor = 'grab';
      b.addEventListener('pointerdown', e => {
        const sx = e.clientX, sy = e.clientY, ol = parseFloat(b.style.left), ot = parseFloat(b.style.top); drag = false;
        b.setPointerCapture(e.pointerId);
        const mv = ev => { if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 4) drag = true; if (drag) { b.style.left = ol + ev.clientX - sx + 'px'; b.style.top = ot + ev.clientY - sy + 'px'; } };
        const up = () => { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); setTimeout(() => drag = false, 0); };
        b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up);
      });
      b.style.left = Math.min(innerWidth - 40, info.rect.right + 6) + 'px';
      b.style.top = Math.max(4, info.rect.top - 34) + 'px';
      r.append(st, b); h.style.cssText = 'all:initial;position:fixed;z-index:2147483647;left:0;top:0';
      document.documentElement.append(h); bubble = h;
    }
    function onSelect(e, viaDouble) {
      if (ignored()) return;
      setTimeout(() => {
        const info = read(); if (!info) return;
        const single = WORD.test(info.text);
        if (single) {
          const go = S.trigger === 'select' || (S.trigger === 'dblclick' && viaDouble) || (S.trigger === 'alt' && e.altKey);
          if (go) open(info);
        } else if (info.text.split(' ').length >= 2) {
          if (S.trigger === 'alt' && !e.altKey) return;
          offerBubble(info);
        }
      }, 12);
    }
    const inside = e => e.composedPath().some(n => n && n.nodeType === 1 && (n === (card && card.host) || n === bubble));
    doc.addEventListener('mouseup', e => { if (!inside(e)) onSelect(e, false); }, true);
    doc.addEventListener('dblclick', e => { if (!inside(e)) onSelect(e, true); }, true);
    doc.addEventListener('mousedown', e => { if (!inside(e)) clearUI(); }, true);
    doc.addEventListener('keydown', e => { if (e.key === 'Escape') clearUI(); }, true);
    doc.addEventListener('scroll', e => { if (card || bubble) clearUI(); }, true);
  }

  g.ThLookup = { createCard, attach, ipaBn, ipaEn };
})(window);
