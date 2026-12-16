const q = document.getElementById('q'), out = document.getElementById('out');
const p = new URLSearchParams(location.search);
if (p.get('win')) document.body.classList.add('win');
const card = ThLookup.createCard({ inline: true });
out.append(card.host);
function go(t) { t = (t || '').trim(); if (t) { q.value = t; card.show(t, ''); } }
document.getElementById('f').onsubmit = e => { e.preventDefault(); go(q.value); };
document.getElementById('opt').onclick = () => chrome.runtime.openOptionsPage();
document.getElementById('reader').onclick = () => chrome.runtime.sendMessage({ type: 'openViewer', url: '' });
if (p.get('q')) go(p.get('q'));
else if (chrome.storage.session) chrome.storage.session.get('pendingQuery').then(r => { if (r.pendingQuery) { go(r.pendingQuery); chrome.storage.session.remove('pendingQuery'); } });
if (p.get('q')) {}
else if (!p.get('win')) {
  chrome.tabs.query({ active: true, currentWindow: true }).then(([t]) => {
    if (t && /\.pdf($|[?#])/i.test(t.url || '')) {
      const b = document.getElementById('pdf'); b.hidden = false;
      b.onclick = () => chrome.runtime.sendMessage({ type: 'openViewer', url: t.url });
    }
  }).catch(() => {});
}

document.getElementById('page').onclick = async () => {
  const [t] = await chrome.tabs.query({ active: true, currentWindow: true });
  try { await chrome.tabs.sendMessage(t.id, { type: 'togglePage' }); window.close(); }
  catch (e) { out.textContent = 'এই পেজে অনুবাদ চালানো যায় না (Chrome-এর নিজস্ব পেজ বা PDF ভিউয়ার)। PDF হলে “PDF রিডার”-এ খুলুন।'; }
};
