import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'fs';

const minify = !process.argv.includes('--dev');
// YÖNETİCİ MODU: only with --admin. Store builds (App Store / Play Store) = plain `node build.mjs`.
const admin = process.argv.includes('--admin');
const res = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  minify,
  target: ['es2019'],
  write: false,
  legalComments: 'none',
  loader: { '.glb': 'binary' },
  define: { __ADMIN__: String(admin) },
  logLevel: 'warning',
});
const js = res.outputFiles[0].text.replace(/<\/script>/g, '<\\/script>');
// Yazı tipi (Baloo 2, OFL) dosyaya gömülür: Google Fonts'a / internete istek gitmez (KVKK madde 1).
const RANGES = {
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
};
let fonts = '';
for (const w of [600, 700, 800]) for (const sub of ['latin-ext', 'latin']) {
  const b64 = readFileSync(`assets/fonts/baloo-2-${sub}-${w}-normal.woff2`).toString('base64');
  fonts += `@font-face{font-family:'Baloo 2';font-style:normal;font-display:swap;font-weight:${w};src:url(data:font/woff2;base64,${b64}) format('woff2');unicode-range:${RANGES[sub]}}\n`;
}
const tpl = readFileSync('src/template.html', 'utf8').replace('/*__FONTS__*/', fonts);
const marker = '/*__BUNDLE__*/';
const i = tpl.indexOf(marker);
const html = tpl.slice(0, i) + js + tpl.slice(i + marker.length);
writeFileSync('dist/index.html', html);
console.log('built dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
if (admin) console.log('\n  !!! YÖNETİCİ MODU AÇIK: bu derleme MAĞAZAYA GÖNDERİLMEZ. Yayın için: node build.mjs\n');
else if (html.includes('admPanel')) { console.error('HATA: yönetici kodu derlemede kaldı!'); process.exit(1); }
else console.log('  yönetici modu yok (mağaza için uygun)');

// KVKK madde 1: pakette dışarıya giden adres olmamalı. İzinli: XML ad alanları (istek değil) ve
// kullanıcının kendisi dokunduğunda açılan gizlilik sayfası bağlantısı.
const OK_HOSTS = ['www.w3.org', 'keremsakiz.github.io'];
const hosts = [...new Set([...html.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map((m) => m[1].toLowerCase()))];
const bad = hosts.filter((h) => !OK_HOSTS.includes(h));
if (bad.length) { console.error('HATA: pakette dış adres var:', bad.join(', ')); process.exit(1); }
console.log('  dış adres yok (KVKK uygun):', hosts.join(', ') || '-');
