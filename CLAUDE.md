# AKINTI — Claude notları

## ⚠️ EN GÜNCEL KAYNAK
Oyun claude.ai'deki **AKINTI — Rafting** yapıtında (https://claude.ai/artifact/BojJYV9UjvX9wimpDyjAps) geliştiriliyor.
`artifact/akinti.html` onun kopyası. İşe başlamadan önce yapıtı indirip bu dosyayla karşılaştır; yeni ise güncelle.
`src/` = eski v2.7.1, yeni iş için KULLANMA (Kerem 2026-12-13: "en güncel dosyayı bul").

## ⚠️ YAYIN ÖNCESİ KONTROL (App Store / Play Store) — ATLAMA
1. Mağaza derlemesi: `node store/build-store.mjs` → `dist/store/index.html`.
2. Çıktıda `yönetici modu yok (mağaza için uygun)` ve `dış adres yok (KVKK uygun)` yazmalı; `HATA` çıkarsa dur.
3. `grep -c admPanel dist/store/index.html` sonucu `0` olmalı.
4. Ancak bundan sonra `cd ios-app && npm run sync` (rehber: `ios-app/YAYIN.md`).

Kerem'in isteği (2026-11-22): "App Store'da yayınlanacak, yayın öncesi yönetici sekmesini kaldırmayı unutma."
Yönetici modu = `src/admin.js` + `main.js` içindeki `__ADMIN__` blokları; sadece `--admin` ile derlenir.

## ⚠️ KVKK / GİZLİLİK — YAYIN ÖNCESİ KONTROL (ATLAMA)
Kerem (2026-11-23): "Kesinlikle ceza yemek istemeyiz." Her mağaza sürümünden önce hepsi ✅ olmalı (hukuki tavsiye değil, teknik kontrol):
1. **Dışarıya istek yok:** `grep -E "https?://"` yayın paketinde yalnız `w3.org`/`apple.com` gibi ad alanları çıkmalı. Google Fonts/CDN yok; yazı tipleri dosyaya gömülü.
2. **Gizlilik politikası yayında:** TR + EN, herkese açık URL (örnek: `keremsakiz.github.io/telefoncu/privacy.html`), App Store Connect'e girilmiş. Yeni oyun için Telefoncu'nun sayfasını kopyala; içerik koda uymalı.
3. **Veri toplanmıyor beyanı doğru:** analiz, reklam, crash raporu, cihaz kimliği, hesap yok. Bunlardan biri eklenirse: aydınlatma metni + açık rıza ekranı + App Privacy etiketleri + `PrivacyInfo.xcprivacy` güncellenir.
4. **Reklam (AdMob vb.) eklenirse:** ATT izin ekranı (`NSUserTrackingUsageDescription`), rıza ekranı, gizlilik politikası ve App Privacy güncellemesi ZORUNLU. (AdMob agree.exe'de denendi, ileride tekrar denenecek.)
5. **Sunucu/bulut kaydı eklenirse (Supabase vb.):** RLS açık, gizli anahtar istemcide yok, `get_advisors` temiz; gizlilik metnine ne saklandığı yazılır.
6. **Pazarlama yok:** e-posta/bildirim izinsiz gönderilmez. Bildirim eklenirse izin istenir.
7. **Satış:** Ücretli/IAP satışı Apple yapar (ön bilgilendirme Apple'da). Mağaza açıklaması ve fiyat doğru olmalı; oyun içi satın alma eklenirse fiyat ve içerik satın almadan önce açıkça gösterilir.
- **AKINTI durumu (2026-12-13):** ✅ Fontlar gömülü (`assets/fonts`, `build.mjs` dış adres bulursa durur). ✅ IAP ön bilgilendirme + geri yükle (`store/iap.js`). ⏳ Gizlilik/destek sayfası hazır (`site/akinti/`), keremsakiz.github.io'da yayınlanmalı. Ayrıntı: `ios-app/YAYIN.md`.

## Çalışma şekli
- Kerem'e Türkçe, kısa yanıt; önce en kısa yol.
- Test sürümü (claude.ai artifact) `node build.mjs --admin` ile, mağaza sürümü `node build.mjs` ile.
- Kaynak tek dosyaya paketlenir: `src/` → esbuild → `src/template.html` → `dist/index.html`.
- Model: ücretsiz + IAP (altın paketleri, kalıcı Altın ×2). Ürün kimlikleri `store/iap.js` `PRODUCTS`; App Store Connect'tekiyle aynı olmalı. Fiyat koda yazılmaz, StoreKit'ten gelir.
- Performans: yapıtta piksel bütçesi var (1,6 Mpx); mağaza yaması duraklatınca çizimi durdurur, menüyü 30 fps yapar, iPad arayüzünü büyütür (`store/tablet.css`).
