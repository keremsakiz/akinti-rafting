// ---------------------------------------------------------------------------
// Uygulama içi satın alma (IAP) — yalnız iOS uygulamasında çalışır.
//
// Yerel köprü: cordova-plugin-purchase (v13) Capacitor projesine kurulunca `window.CdvPurchase`
// gelir. Web / claude.ai sürümünde bu nesne yoktur: altın paketleri bölümü hiç görünmez.
//
// Yasal (KVKK / tüketici) kurallar, hukuki tavsiye değildir:
//  - Satışı Apple yapar; fiyat StoreKit'ten yerel para birimiyle okunur, kodda fiyat yazılmaz.
//  - Satın almadan ÖNCE ürünün adı, içeriği ve fiyatı açıkça gösterilir (ön bilgilendirme),
//    kullanıcı ayrıca onaylar; ardından Apple'ın kendi ödeme ekranı gelir.
//  - Rastgele ödül (ganimet kutusu) yok; her paket ne verdiğini söyler.
//  - Kalıcı ürün (Altın ×2) için "Satın alımları geri yükle" düğmesi var (Apple şartı).
//  - Hiçbir satın alma bilgisi bize/sunucuya gitmez; kayıt yalnız cihazda (localStorage).
// ---------------------------------------------------------------------------
import { save } from './shop.js';

export const PRIVACY_URL = 'https://keremsakiz.github.io/akinti/privacy.html';

// Ürün kimlikleri App Store Connect'teki "Product ID" ile birebir aynı olmalı.
export const PRODUCTS = [
  { id: 'akinti.altin.5000', type: 'consumable', coins: 5000, name: 'Kese Altın',
    desc: '5.000 altın cüzdanına eklenir.' },
  { id: 'akinti.altin.15000', type: 'consumable', coins: 15000, name: 'Sandık Altın',
    desc: '15.000 altın cüzdanına eklenir.' },
  { id: 'akinti.altin.40000', type: 'consumable', coins: 40000, name: 'Hazine',
    desc: '40.000 altın cüzdanına eklenir.' },
  { id: 'akinti.altin.x2', type: 'nonconsumable', name: 'Altın ×2 (kalıcı)',
    desc: 'Her turun sonunda kazandığın altın kalıcı olarak 2 katına çıkar. Tek seferlik alım; geri yüklenebilir.' },
];

const fmt = (n) => n.toLocaleString('tr-TR');

export class IAP {
  /** hooks: { sound(name), popup(title, sub) } */
  constructor(hooks) {
    this.h = hooks;
    this.store = null;
    this.busy = false;
    this.el = document.getElementById('iap');
    this.list = document.getElementById('iapList');
    this.msg = document.getElementById('iapMsg');
    this.confirm = document.getElementById('iapConfirm');
    document.getElementById('iapClose').addEventListener('click', () => this.hide());
    document.getElementById('iapRestore').addEventListener('click', () => this.restore());
    document.getElementById('iapNo').addEventListener('click', () => this.confirm.classList.add('hidden'));
    for (const a of document.querySelectorAll('.privacyLink')) a.href = PRIVACY_URL;
  }

  get available() { return !!this.store; }

  /** native mağaza varsa kaydı yap; yoksa sessizce çık (web sürümü) */
  async init() {
    const C = window.CdvPurchase;
    if (!C || !C.store) return false;
    const { store, ProductType, Platform } = C;
    const plat = Platform.APPLE_APPSTORE;
    store.register(PRODUCTS.map((p) => ({
      id: p.id, platform: plat,
      type: p.type === 'consumable' ? ProductType.CONSUMABLE : ProductType.NON_CONSUMABLE,
    })));
    store.when()
      .productUpdated(() => { if (this.open) this.render(); })
      .approved((tx) => { this.deliver(tx); tx.finish(); });
    store.error((e) => { this.busy = false; if (this.open) this.say(e && e.message ? 'Satın alma yapılamadı: ' + e.message : 'Satın alma yapılamadı.'); });
    this.store = store;
    this.plat = plat;
    try { await store.initialize([plat]); } catch (e) { /* mağaza açılmazsa bölüm boş görünür */ }
    // kalıcı ürün Apple'da sahipliyse cihazda da aç (yeniden kurulumda)
    this.syncOwned();
    document.body.classList.add('iap-on');
    return true;
  }

  product(id) { try { return this.store.get(id, this.plat); } catch (e) { return null; } }

  syncOwned() {
    const p = this.product('akinti.altin.x2');
    if (p && p.owned && !save.data.x2) { save.data.x2 = true; save.commit(); }
  }

  /** onaylanan işlemi bir kez teslim et (aynı işlem iki kez altın vermesin) */
  deliver(tx) {
    const D = save.data;
    const txid = String(tx.transactionId || '');
    if (txid && D.tx.includes(txid)) return;
    let got = false;
    for (const tp of tx.products || []) {
      const p = PRODUCTS.find((x) => x.id === tp.id);
      if (!p) continue;
      if (p.coins) { D.coins += p.coins; got = true; this.h.popup('ALTIN EKLENDİ!', '+' + fmt(p.coins)); }
      else if (p.id === 'akinti.altin.x2' && !D.x2) { D.x2 = true; got = true; this.h.popup('ALTIN ×2 AÇILDI!', 'Kalıcı'); }
    }
    if (txid) D.tx = [...D.tx, txid].slice(-50);
    if (got) this.h.sound('buy');
    this.busy = false;
    save.commit();
    if (this.open) { this.confirm.classList.add('hidden'); this.render(); this.say('Teşekkürler! Satın alma tamamlandı.'); }
  }

  show() {
    this.open = true;
    this.el.classList.remove('hidden');
    this.confirm.classList.add('hidden');
    this.say('');
    this.render();
  }

  hide() { this.open = false; this.el.classList.add('hidden'); }

  say(t) { this.msg.textContent = t; }

  render() {
    this.list.innerHTML = '';
    for (const p of PRODUCTS) {
      const sp = this.product(p.id);
      const owned = p.type === 'nonconsumable' && (save.data.x2 || (sp && sp.owned));
      const price = sp && sp.pricing && sp.pricing.price;
      const row = document.createElement('button');
      row.className = 'iapItem' + (owned ? ' owned' : '');
      row.innerHTML = `<span class="iapTxt"><b></b><small></small></span><span class="iapPrice"></span>`;
      row.querySelector('b').textContent = p.name;
      row.querySelector('small').textContent = p.desc;
      row.querySelector('.iapPrice').textContent = owned ? 'SENİN' : (price || '…');
      if (!owned && price && sp.canPurchase !== false) row.addEventListener('click', () => this.ask(p, price));
      else row.disabled = true;
      this.list.appendChild(row);
    }
  }

  /** ön bilgilendirme: ad, içerik, fiyat, kim tahsil eder — sonra onay */
  ask(p, price) {
    this.h.sound('click');
    this.sel = p;
    document.getElementById('iapCName').textContent = p.name;
    document.getElementById('iapCDesc').textContent = p.desc;
    document.getElementById('iapCPrice').textContent = price;
    document.getElementById('iapCKind').textContent = p.type === 'consumable'
      ? 'Tüketilebilir dijital içerik: altın harcanınca biter, cihazda saklanır; uygulamayı silersen geri yüklenemez.'
      : 'Tek seferlik alım: aynı Apple hesabıyla "Geri yükle" düğmesinden yeniden açılabilir.';
    const yes = document.getElementById('iapYes');
    yes.textContent = 'SATIN AL · ' + price;
    yes.onclick = () => this.buy(p);
    this.confirm.classList.remove('hidden');
  }

  async buy(p) {
    if (this.busy) return;
    const sp = this.product(p.id);
    const offer = sp && sp.getOffer && sp.getOffer();
    if (!offer) { this.say('Ürün şu an alınamıyor.'); return; }
    this.busy = true;
    this.say('Apple ödeme ekranı açılıyor…');
    try {
      const err = await offer.order();
      if (err) { this.busy = false; this.say(err.code === 6777006 ? 'Satın alma iptal edildi.' : 'Satın alma yapılamadı.'); }
    } catch (e) { this.busy = false; this.say('Satın alma yapılamadı.'); }
  }

  async restore() {
    if (!this.store) return;
    this.h.sound('click');
    this.say('Satın alımlar geri yükleniyor…');
    try { await this.store.restorePurchases(); } catch (e) { /* ignore */ }
    this.syncOwned();
    this.render();
    this.say(save.data.x2 ? 'Altın ×2 geri yüklendi.' : 'Geri yüklenecek kalıcı satın alma bulunamadı.');
  }
}
