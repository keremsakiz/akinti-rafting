// ---------------------------------------------------------------------------
// AKINTI mağaza sürümü: uygulama içi satın alma (IAP). Yalnız iOS uygulamasında çalışır.
// store/build-store.mjs bu dosyayı yayındaki oyunun (artifact/akinti.html) sonuna ekler.
//
// Yerel köprü: cordova-plugin-purchase (v13) → window.CdvPurchase. Web/claude.ai'de yoktur,
// altın paketleri düğmesi hiç görünmez.
// Kurallar (hukuki tavsiye değildir):
//  - Satışı Apple yapar; fiyat StoreKit'ten yerel para birimiyle okunur, kodda fiyat yok.
//  - Satın almadan ÖNCE ad, içerik, fiyat gösterilir ve ayrıca onay istenir (ön bilgilendirme).
//  - Para ile satılan rastgele ödül yok; her paket ne verdiğini söyler.
//  - Kalıcı ürün (Altın ×2) için "Satın alımları geri yükle" var (Apple şartı).
//  - Satın alma bilgisi cihaz dışına gitmez; kayıt localStorage 'akinti_iap'.
// ---------------------------------------------------------------------------
(function () {
  'use strict';
  var PRIVACY_URL = 'https://keremsakiz.github.io/akinti/privacy.html';
  var KEY = 'akinti_iap';
  // Ürün kimlikleri App Store Connect'teki "Product ID" ile birebir aynı olmalı.
  var PRODUCTS = [
    { id: 'akinti.altin.5000', type: 'consumable', coins: 5000, name: 'Kese Altın', desc: '5.000 altın cüzdanına eklenir.' },
    { id: 'akinti.altin.15000', type: 'consumable', coins: 15000, name: 'Sandık Altın', desc: '15.000 altın cüzdanına eklenir.' },
    { id: 'akinti.altin.40000', type: 'consumable', coins: 40000, name: 'Hazine', desc: '40.000 altın cüzdanına eklenir.' },
    { id: 'akinti.altin.x2', type: 'nonconsumable', name: 'Altın ×2 (kalıcı)', desc: 'Her turun sonunda kazandığın altın kalıcı olarak 2 katına çıkar. Tek seferlik alım; geri yüklenebilir.' },
  ];
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return n.toLocaleString('tr-TR'); };

  var st = { x2: false, tx: [] };
  try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o) { st.x2 = o.x2 === true; st.tx = Array.isArray(o.tx) ? o.tx.slice(-50) : []; } } catch (e) { /* ignore */ }
  var saveSt = function () { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
  // oyun kodu tur sonu kazancını bununla 2'ye katlar (build-store.mjs yaması)
  window.__akintiX2 = function () { return st.x2; };

  for (var a of document.querySelectorAll('.privacyLink')) a.href = PRIVACY_URL;

  var store = null, plat = null, open = false, busy = false;
  var el = $('iap'), list = $('iapList'), msg = $('iapMsg'), confirmEl = $('iapConfirm');
  var say = function (t) { msg.textContent = t; };
  var game = function () { return window.__akinti; };
  var product = function (id) { try { return store.get(id, plat); } catch (e) { return null; } };

  function addCoins(n) {
    var G = game();
    if (!G || !G.save) return false;
    G.save.data.coins += n;
    G.save.commit();
    return true;
  }

  function syncOwned() {
    var p = product('akinti.altin.x2');
    if (p && p.owned && !st.x2) { st.x2 = true; saveSt(); }
  }

  // onaylanan işlemi bir kez teslim et (aynı işlem iki kez altın vermesin)
  function deliver(tx) {
    var txid = String(tx.transactionId || '');
    if (txid && st.tx.indexOf(txid) >= 0) return true;
    var parts = [];
    for (var tp of tx.products || []) {
      var p = PRODUCTS.find(function (x) { return x.id === tp.id; });
      if (!p) continue;
      if (p.coins) { if (!addCoins(p.coins)) return false; parts.push('+' + fmt(p.coins) + ' altın'); }
      else if (!st.x2) { st.x2 = true; parts.push('Altın ×2 açıldı'); }
    }
    if (txid) st.tx = st.tx.concat([txid]).slice(-50);
    saveSt();
    busy = false;
    if (open) { confirmEl.classList.add('hidden'); render(); say(parts.length ? 'Teşekkürler! ' + parts.join(' · ') : 'Satın alma tamamlandı.'); }
    return true;
  }

  function render() {
    list.innerHTML = '';
    PRODUCTS.forEach(function (p) {
      var sp = product(p.id);
      var owned = p.type === 'nonconsumable' && (st.x2 || (sp && sp.owned));
      var price = sp && sp.pricing && sp.pricing.price;
      var row = document.createElement('button');
      row.className = 'iapItem' + (owned ? ' owned' : '');
      row.innerHTML = '<span class="iapTxt"><b></b><small></small></span><span class="iapPrice"></span>';
      row.querySelector('b').textContent = p.name;
      row.querySelector('small').textContent = p.desc;
      row.querySelector('.iapPrice').textContent = owned ? 'SENİN' : (price || '…');
      if (!owned && price && sp.canPurchase !== false) row.addEventListener('click', function () { ask(p, price); });
      else row.disabled = true;
      list.appendChild(row);
    });
  }

  // ön bilgilendirme: ad, içerik, fiyat, kim tahsil eder; sonra onay
  function ask(p, price) {
    $('iapCName').textContent = p.name;
    $('iapCDesc').textContent = p.desc;
    $('iapCPrice').textContent = price;
    $('iapCKind').textContent = p.type === 'consumable'
      ? 'Tüketilebilir dijital içerik: altın harcanınca biter, cihazda saklanır; uygulamayı silersen geri yüklenemez.'
      : 'Tek seferlik alım: aynı Apple hesabıyla "Geri yükle" düğmesinden yeniden açılabilir.';
    var yes = $('iapYes');
    yes.textContent = 'SATIN AL · ' + price;
    yes.onclick = function () { buy(p); };
    confirmEl.classList.remove('hidden');
  }

  function buy(p) {
    if (busy) return;
    var sp = product(p.id);
    var offer = sp && sp.getOffer && sp.getOffer();
    if (!offer) { say('Ürün şu an alınamıyor.'); return; }
    busy = true;
    say('Apple ödeme ekranı açılıyor…');
    Promise.resolve().then(function () { return offer.order(); }).then(function (err) {
      if (err) { busy = false; say(err.code === 6777006 ? 'Satın alma iptal edildi.' : 'Satın alma yapılamadı.'); }
    }, function () { busy = false; say('Satın alma yapılamadı.'); });
  }

  function restore() {
    if (!store) return;
    say('Satın alımlar geri yükleniyor…');
    Promise.resolve().then(function () { return store.restorePurchases(); }).catch(function () {}).then(function () {
      syncOwned(); render();
      say(st.x2 ? 'Altın ×2 geri yüklendi.' : 'Geri yüklenecek kalıcı satın alma bulunamadı.');
    });
  }

  function show() { open = true; el.classList.remove('hidden'); confirmEl.classList.add('hidden'); say(''); render(); }
  function hide() { open = false; el.classList.add('hidden'); }
  $('iapClose').addEventListener('click', hide);
  $('iapRestore').addEventListener('click', restore);
  $('iapNo').addEventListener('click', function () { confirmEl.classList.add('hidden'); });
  for (var b of document.querySelectorAll('.iapOpen')) b.addEventListener('click', function (e) { e.stopPropagation(); if (store) show(); });
  for (var b2 of document.querySelectorAll('.iapOpen')) b2.addEventListener('pointerdown', function (e) { e.stopPropagation(); });

  // oyunun kaydı hazır olduktan sonra mağazayı başlat (bekleyen işlemler açılışta teslim edilir)
  function init() {
    var C = window.CdvPurchase;
    if (!C || !C.store) return;
    if (!game() || !game().ready) { setTimeout(init, 300); return; }
    store = C.store; plat = C.Platform.APPLE_APPSTORE;
    store.register(PRODUCTS.map(function (p) {
      return { id: p.id, platform: plat, type: p.type === 'consumable' ? C.ProductType.CONSUMABLE : C.ProductType.NON_CONSUMABLE };
    }));
    store.when()
      .productUpdated(function () { if (open) render(); })
      .approved(function (tx) { if (deliver(tx)) tx.finish(); });
    store.error(function (e) { busy = false; if (open) say(e && e.message ? 'Satın alma yapılamadı: ' + e.message : 'Satın alma yapılamadı.'); });
    Promise.resolve().then(function () { return store.initialize([plat]); }).catch(function () {}).then(syncOwned);
    document.body.classList.add('iap-on');
  }
  // CdvPurchase, Cordova'nın deviceready olayından sonra gelir
  document.addEventListener('deviceready', init, false);
  init();
})();
