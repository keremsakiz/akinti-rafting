# AKINTI — App Store yayın rehberi (ücretsiz + uygulama içi satın alma)

> Hukuki tavsiye değildir; teknik kontrol listesidir. Şüphede avukata danış.

## 0. Kaynak
Oyun claude.ai'deki **AKINTI — Rafting** yapıtında geliştiriliyor. `artifact/akinti.html` onun birebir kopyası.
Yapıt güncellenince önce bu dosyayı yenile, sonra derle. (`src/` klasörü eski v2.7.1'dir, mağaza için kullanılmaz.)

## 1. Mağaza derlemesi (her sürümde)
```bash
cd ios-app && npm install && npm run sync   # store/build-store.mjs → dist/store/index.html → www → cap sync
```
Derleme çıktısında iki satır görünmeli, yoksa DUR:
- `yönetici modu yok (mağaza için uygun)`
- `dış adres yok (KVKK uygun): www.w3.org, keremsakiz.github.io`

İlk kez (Mac'te): `npx cap add ios --packagemanager CocoaPods` (satın alma eklentisi Cordova eklentisi; CocoaPods ile en sorunsuz).
Sonra `ios-app/PrivacyInfo.xcprivacy` dosyasını Xcode'da `App/App` içine sürükle (Target: App).

## 2. Xcode
- Signing & Capabilities → **+ Capability → In-App Purchase**.
- Bundle ID `com.kerem.akinti` (farklıysa `capacitor.config.json`'u değiştir).
- iPhone: General → Device Orientation yalnız **Portrait** önerilir (yatay da çalışıyor ama oyun dikey tasarlandı). iPad: dört yön açık kalsın (Apple şartı).

## 2b. Game Center ve titreşim (yerel eklenti)
Oyun `AkintiGameCenter` adlı bir Capacitor eklentisini arar (sıralama, arkadaş skorları, titreşim).
Eklenti yoksa oyun çalışır ama sıralama "ÖRNEK" verilerle görünür. Mağazada örnek isimler kalmamalı:
eklentiyi Xcode projesine ekle ya da sıralamayı gizle. Game Center yeteneğini de aç (Signing & Capabilities).

## 3. App Store Connect → Uygulama içi satın almalar
Ürün kimlikleri koddakiyle (`store/iap.js` `PRODUCTS`) birebir aynı olmalı.

| Product ID | Tür | Görünen ad (TR / EN) | Açıklama |
|---|---|---|---|
| `akinti.altin.5000` | Consumable | Kese Altın / Coin Pouch | 5.000 altın |
| `akinti.altin.15000` | Consumable | Sandık Altın / Coin Chest | 15.000 altın |
| `akinti.altin.40000` | Consumable | Hazine / Treasure | 40.000 altın |
| `akinti.altin.x2` | Non-Consumable | Altın ×2 / Coins ×2 | Tur sonu altın kalıcı 2 kat |

Fiyatı sen seçersin; oyun fiyatı App Store'dan yerel para birimiyle okur, kodda fiyat yok.
Her ürüne inceleme için bir ekran görüntüsü ekle (oyundaki ALTIN PAKETLERİ ekranı).

## 4. App Store Connect → App Privacy
- "Bu uygulamadan veri topluyor musunuz?" → **Hayır** (Data Not Collected).
  Satın almayı Apple işler; oyun hiçbir veriyi cihaz dışına göndermez.
- Tracking: **Hayır**. ATT izni gerekmez.
- Privacy Policy URL: `https://keremsakiz.github.io/akinti/privacy.html`
- Support URL: `https://keremsakiz.github.io/akinti/destek.html`
- Sayfalar: `site/akinti/` → keremsakiz.github.io deposunda `akinti/` klasörüne kopyala.

## 5. Yaş derecelendirmesi
- Uygulama içi satın alma: **Var**. Para ile satılan rastgele ödül (loot box): **Yok** (nehirdeki ücretsiz hazine sandıkları satılmıyor).
- **Kids kategorisine koyma**: orada satın almadan önce ebeveyn kapısı zorunlu.

## 6. KVKK / tüketici kontrol listesi (CLAUDE.md ile aynı)
1. ✅ Dışarıya istek yok: yazı tipi gömülü, `store/build-store.mjs` dış adres bulursa derlemeyi durdurur.
2. ⏳ Gizlilik politikası TR+EN: `site/akinti/privacy.html` hazır, yayınlanması ve App Store Connect'e girilmesi bekliyor.
3. ✅ Veri toplanmıyor: analiz/reklam/hesap yok; claude.ai bulut kaydı iOS'ta çalışmaz (window.claude yok), Game Center'ı Apple işler.
4. ✅ Reklam yok.
5. ✅ Sunucu yok.
6. ✅ Pazarlama/bildirim yok.
7. ✅ IAP ön bilgilendirme: ad, içerik, yerel fiyat, "ödemeyi Apple alır", tüketilebilir/kalıcı farkı ve iade yolu satın almadan önce gösteriliyor; ayrıca onay isteniyor. "Satın alımları geri yükle" düğmesi var. Gizlilik bağlantısı paketler ekranında ve Ayarlar'da.
