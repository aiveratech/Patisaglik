# Performans ve Maliyet İncelemesi (PatiSağlık AI)

## 1. Tespit Edilen Ölçülebilir Bulgular
| Metrik / Alan | Mevcut Değer | Risk | Öneri |
| :--- | :--- | :--- | :--- |
| `onSnapshot()` çağrısı | 42 | Yüksek | Her gerçek zamanlı dinleyiciye `limit(N)` ekle, pasif sekmelerde `unsubscribe` et |
| `getDocs()` çağrısı | 15 | Orta | Sayfalama (`startAfter` + `limit`) kullan |
| `limit()` kullanımı | 3 | Yüksek | Koleksiyonlar büyüdükçe okuma maliyeti ve istemci bellek kullanımı doğrusal artar |
| `cleanupOldUsageData` | Tüm `users` koleksiyonu taranıyor | Yüksek | `collectionGroup('usage').where('date', '<', cutoff).limit(500)` kullan |
| `server.ts` önbellekleri | Sınırsız `Map` (`pharmacyCache`, `pharmacyRateMap`) | Orta | Maksimum kayıt sayısı (ör. 1.000) + periyodik temizlik veya Redis ekle |
| Logo görseli | `patisaglik_logo_*.png` (120 KB) | Düşük | WebP/SVG'ye dönüştürerek LCP süresini iyileştir |

## 2. Öncelikli Optimizasyon Planı
1. **Firestore Okuma Maliyetini Düşürme:**
   - `AdminPanel.tsx` içindeki `announcements` gibi sınırsız sorgulara `limit(25)` ekle.
   - Sadece okunan ve sık değişmeyen listelerde `onSnapshot` yerine `getDocs` + yenile butonu kullan.
   - `functions/src/rateLimiter.ts` içindeki `cleanupOldUsageData` fonksiyonunu `collectionGroup('usage')` sorgusuna taşı (index gerektirir).
2. **Sunucu Bellek ve Ağ Dayanıklılığı:**
   - `server.ts` içindeki `pharmacyCache` ve `pharmacyRateMap` haritalarına süresi dolan kayıtları silen periyodik `setInterval` (örn. 10 dk, `.unref()`) veya Redis tabanlı ortak önbellek ekle.
   - Cloud Run dağıtımında `max-instances` ve `concurrency` ayarlarını belirle (`--concurrency=80 --memory=512Mi`).
3. **Paket Boyutu (Bundle Size):**
   - `App.tsx` içindeki `React.lazy()` kurulumu iyi bir temel; ancak `VeterinaryDashboard.tsx` (2.655 satır) ve `AdminPanel.tsx` (1.484 satır) alt sekmelere bölündüğünde ilk açılış ve HMR süresi belirgin şekilde kısalır.
   - `vite.config.ts` içinde `recharts` için ayrı bir `vendor-charts` chunk'ı tanımla.
4. **Yük Testi Hedefleri (`tests/load/chat-load-test.js`):**
   - `/api/duty-pharmacies` (önbellekli): p95 < 500 ms
   - `/api/chat`: p95 < 4.000 ms (Gemini API gecikmesine bağlı), hata oranı < %5
   - Free plandaki eşzamanlı isteklerde kotanın 5'i aşmaması (transaction doğruluğu)
