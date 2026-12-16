import * as pdfjsLib from './lib/pdf.min.mjs';
pdfjsLib.GlobalWorkerOptions.workerSrc = './lib/pdf.worker.min.mjs';
ThLookup.attach(document);
const $ = id => document.getElementById(id);
let pdf = null, zoom = 1, io = null;
const msg = t => { $('msg').textContent = t || ''; };

async function open(src, name) {
  try {
    msg('লোড হচ্ছে…'); $('drop').hidden = true; $('pages').textContent = '';
    if (pdf) { pdf.destroy(); pdf = null; }
    pdf = await pdfjsLib.getDocument({ ...src, isEvalSupported: false }).promise;
    $('name').textContent = name || ''; document.title = (name || 'PDF') + ' – ShobdoLens';
    msg(''); build();
  } catch (e) {
    $('drop').hidden = false;
    msg('PDF খোলা যায়নি: ' + (e.message || e) + (/^file:/.test(String(name)) ? ' (file:// হলে এক্সটেনশন সেটিংসে “Allow access to file URLs” চালু করুন)' : ''));
  }
}
async function build() {
  const first = await pdf.getPage(1), base = first.getViewport({ scale: 1 });
  const fit = Math.min(1.6, (Math.min(innerWidth, 900) - 32) / base.width);
  const scale = fit * zoom, box = $('pages'); box.textContent = '';
  if (io) io.disconnect();
  io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { io.unobserve(en.target); render(en.target, scale); } }), { rootMargin: '600px' });
  const vis = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) $('pi').textContent = en.target.dataset.n + ' / ' + pdf.numPages; }), { threshold: 0.4 });
  for (let i = 1; i <= pdf.numPages; i++) {
    const d = document.createElement('div'); d.className = 'pg'; d.dataset.n = i;
    d.style.width = Math.floor(base.width * scale) + 'px'; d.style.height = Math.floor(base.height * scale) + 'px';
    box.append(d); io.observe(d); vis.observe(d);
  }
  $('zl').textContent = Math.round(zoom * 100) + '%';
}
async function render(div, scale) {
  const page = await pdf.getPage(+div.dataset.n), vp = page.getViewport({ scale }), dpr = devicePixelRatio || 1;
  div.style.width = vp.width + 'px'; div.style.height = vp.height + 'px';
  const c = document.createElement('canvas'); c.width = vp.width * dpr; c.height = vp.height * dpr;
  c.style.width = vp.width + 'px'; c.style.height = vp.height + 'px'; div.append(c);
  await page.render({ canvasContext: c.getContext('2d'), viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null }).promise;
  const tl = document.createElement('div'); tl.className = 'textLayer'; tl.style.setProperty('--scale-factor', vp.scale); div.append(tl);
  await new pdfjsLib.TextLayer({ textContentSource: page.streamTextContent(), container: tl, viewport: vp }).render();
}
$('zi').onclick = () => { zoom = Math.min(3, zoom + 0.15); if (pdf) build(); };
$('zo').onclick = () => { zoom = Math.max(0.4, zoom - 0.15); if (pdf) build(); };
$('pick').onclick = () => $('file').click();
$('file').onchange = async e => { const f = e.target.files[0]; if (f) open({ data: new Uint8Array(await f.arrayBuffer()) }, f.name); };
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', async e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) open({ data: new Uint8Array(await f.arrayBuffer()) }, f.name); });

const s = location.search, i = s.indexOf('?file=');
if (i === 0) { let u = s.slice(6); try { if (/^https?%3A|^file%3A/i.test(u)) u = decodeURIComponent(u); } catch (e) {} open({ url: u }, decodeURIComponent(u.split('/').pop().split('?')[0] || 'PDF')); }
