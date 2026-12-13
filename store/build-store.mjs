// ---------------------------------------------------------------------------
// AKINTI mağaza (App Store) derlemesi — en güncel oyundan.
//
// Kaynak: artifact/akinti.html = claude.ai'deki "AKINTI — Rafting" yapıtının birebir kopyası
// (oyun orada geliştiriliyor). Bu betik ona mağaza yamalarını uygular:
//   1. Yazı tipi gömülür (Google Fonts'a istek gitmez, KVKK madde 1)
//   2. Uygulama içi satın alma: store/iap.{html,css,js} + cüzdanlarda "+" düğmesi + Altın ×2
//   3. Isı/pil: duraklatınca sahne bir kez çizilir, menü ve oyun sonu 30 fps
//   4. Gizlilik politikası bağlantısı (Ayarlar)
// Her yama metni tam BİR kez bulmalı; oyun değişip bulamazsa derleme durur (sessiz bozulma yok).
//
// Kullanım:  node store/build-store.mjs   →  dist/store/index.html
// Yapıt güncellenince önce artifact/akinti.html'i yenile (README "Mağaza sürümü").
// ---------------------------------------------------------------------------
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { execFileSync } from 'child_process';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rd = (p) => readFileSync(join(root, p), 'utf8');
let html = rd('artifact/akinti.html');

function once(name, from, to) {
  const n = html.split(from).length - 1;
  if (n !== 1) { console.error(`HATA: yama "${name}" ${n} kez bulundu (1 olmalı). Oyun değişmiş, yamayı güncelle.`); process.exit(1); }
  html = html.replace(from, () => to);
}

// 1. yazı tipi
const RANGES = {
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
};
let fonts = '';
for (const w of [600, 700, 800]) for (const sub of ['latin-ext', 'latin']) {
  const b64 = readFileSync(join(root, `assets/fonts/baloo-2-${sub}-${w}-normal.woff2`)).toString('base64');
  fonts += `@font-face{font-family:'Baloo 2';font-style:normal;font-display:swap;font-weight:${w};src:url(data:font/woff2;base64,${b64}) format('woff2');unicode-range:${RANGES[sub]}}\n`;
}
once('font-preconnect-1', '<link rel="preconnect" href="https://fonts.googleapis.com">\n', '');
once('font-preconnect-2', '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n', '');
once('font-css', '<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&display=swap" rel="stylesheet">\n<style>\n', `<style>\n${fonts}`);

// 2. IAP
once('iap-css', '</style>\n</head>', rd('store/iap.css') + rd('store/tablet.css') + '</style>\n</head>');
const plus = '<button class="iapOpen" aria-label="Altın paketleri">+</button>';
once('iap-shop-wallet', '<b id="shopCoins">0</b></div>', `<b id="shopCoins">0</b>${plus}</div>`);
once('iap-menu-wallet', '<b id="walletCoins">0</b></div>', `<b id="walletCoins">0</b>${plus}</div>`);
once('iap-html', '<div id="pause" class="screen hidden">', rd('store/iap.html') + '<div id="pause" class="screen hidden">');
// tur sonu kazancı: Altın ×2
once('iap-x2-earn', 'r+=a,Ce.data.coins+=r', 'r+=a,window.__akintiX2&&window.__akintiX2()&&(r*=2),Ce.data.coins+=r');
once('iap-x2-label', ';se("oBonus").textContent=l?', ';window.__akintiX2&&window.__akintiX2()&&(l=l?l+", Alt\\u0131n \\xD72":"Alt\\u0131n \\xD72");se("oBonus").textContent=l?');

// 3. ısı/pil
once('paused-draw-once', 'g.mode==="paused"){Vc();return}', 'g.mode==="paused"){g.__pd||(Vc(),g.__pd=1);return}g.__pd=0;');
once('menu-30fps', 'function B3(i){requestAnimationFrame(B3);let e=', 'function B3(i){requestAnimationFrame(B3);if((g.mode==="menu"||g.mode==="over")&&i-Qh<30)return;let e=');
once('resize-redraw', 'window.addEventListener("resize",()=>{clearTimeout(u3),', 'window.addEventListener("resize",()=>{g.__pd=0,clearTimeout(u3),');

// 4. gizlilik bağlantısı (Ayarlar)
once('privacy-settings', '<button class="btn" id="setClose">TAMAM</button>', '<a class="privacyLink setPriv" target="_blank" rel="noopener">Gizlilik Politikası</a>\n  <button class="btn" id="setClose">TAMAM</button>');

// IAP betiği en sona (oyunun window.__akinti kancası hazır olunca başlar)
const iapJs = rd('store/iap.js');
once('iap-js', '</script>\n</body>', '</script>\n<script>' + iapJs + '</script>\n</body>');

// --- denetimler -----------------------------------------------------------
if (html.includes('admPanel') || html.includes('adm-panel')) { console.error('HATA: yönetici paneli pakette!'); process.exit(1); }
const OK_HOSTS = ['www.w3.org', 'keremsakiz.github.io'];
const hosts = [...new Set([...html.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map((m) => m[1].toLowerCase()))];
const bad = hosts.filter((h) => !OK_HOSTS.includes(h));
if (bad.length) { console.error('HATA: pakette dış adres var:', bad.join(', ')); process.exit(1); }
// her <script> sözdizimi denetimi
const outDir = join(root, 'dist/store');
mkdirSync(outDir, { recursive: true });
let k = 0;
for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
  const f = join(outDir, `.check${k++}.js`);
  writeFileSync(f, m[1]);
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); } catch (e) { console.error('HATA: betik sözdizimi', f, String(e.stderr)); process.exit(1); }
}
execFileSync('rm', ['-f', ...Array.from({ length: k }, (_, i) => join(outDir, `.check${i}.js`))]);
writeFileSync(join(outDir, 'index.html'), html);
console.log('built dist/store/index.html', (html.length / 1024).toFixed(0) + ' KB');
console.log('  yönetici modu yok (mağaza için uygun)');
console.log('  dış adres yok (KVKK uygun):', hosts.join(', '));
