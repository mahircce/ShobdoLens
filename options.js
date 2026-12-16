const $ = id => document.getElementById(id);
const D = { trigger: 'dblclick', showExamples: true, autoPdf: false, ignore: '' };
const text = ['trigger', 'ignore'], bools = ['showExamples', 'autoPdf'];
chrome.storage.local.get(D).then(v => { text.forEach(k => $(k).value = v[k]); bools.forEach(k => $(k).checked = v[k]); });
$('save').onclick = async () => {
  const o = {}; text.forEach(k => o[k] = $(k).value.trim()); bools.forEach(k => o[k] = $(k).checked);
  await chrome.storage.local.set(o); $('st').textContent = 'সংরক্ষিত হয়েছে ✓'; setTimeout(() => $('st').textContent = '', 2000);
};
async function vocab() {
  const { vocab = {} } = await chrome.storage.local.get({ vocab: {} });
  const list = Object.values(vocab).sort((a, b) => b.ts - a.ts);
  $('vc').textContent = list.length;
  const t = $('vt'); t.textContent = '';
  list.forEach(w => {
    const tr = t.insertRow();
    tr.insertCell().textContent = w.word; tr.insertCell().textContent = w.bn || ''; tr.insertCell().textContent = w.ipa || '';
    const b = document.createElement('button'); b.className = 'g'; b.textContent = 'মুছুন'; b.style.margin = 0;
    b.onclick = async () => { delete vocab[w.word.toLowerCase()]; await chrome.storage.local.set({ vocab }); vocab(); };
    tr.insertCell().append(b);
  });
  window.vocab_ = vocab;
}
window.vocab_ = vocab; vocab();
$('csv').onclick = async () => {
  const { vocab = {} } = await chrome.storage.local.get({ vocab: {} });
  const q = s => '"' + String(s || '').replace(/"/g, '""') + '"';
  const rows = ['word,bangla,ipa,sentence'].concat(Object.values(vocab).map(w => [w.word, w.bn, w.ipa, w.sentence].map(q).join(',')));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + rows.join('\n')], { type: 'text/csv' })); a.download = 'vocab.csv'; a.click();
};
