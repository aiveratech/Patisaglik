# QA & Test Raporu (PatiSağlık AI)

## 1. Test Piramidi ve Kurulum
| Katman | Araç | Konum | Amaç |
| :--- | :--- | :--- | :--- |
| Birim Testleri | Vitest | `src/**/__tests__/*.test.ts` | Yardımcı fonksiyonlar, JSON ayrıştırma, kota hesapları |
| Güvenlik Kuralı Testleri | `@firebase/rules-unit-testing` | `tests/firestore-rules.test.ts` | Yetki aşımı, kota sıfırlama, randevu ve triyaj izolasyonu |
| Yük Testi | k6 | `tests/load/chat-load-test.js` | `/api/chat` ve `/api/duty-pharmacies` gecikme & 429 kontrolü |
| Statik Analiz | TypeScript | `npm run lint` (`tsc --noEmit`) | Derleme ve tip hatalarını yakalama |

Kurulum için (yerel geliştirme ortamında):
```bash
npm install -D vitest @firebase/rules-unit-testing firebase-tools
```
Önerilen `package.json` scriptleri:
- `"test": "vitest run"`
- `"test:rules": "firebase emulators:exec --only firestore \"npx vitest run tests/firestore-rules.test.ts\""`

## 2. Regresyon Kontrol Listesi (Yayın Öncesi)
- [ ] Google ile giriş/çıkış ve rol seçimi (`pet_sahibi`, `veteriner`, `pet_shop`, `kuafor`, `eczane`)
- [ ] `free` plan kullanıcısının 6. `/api/chat` isteğinde HTTP `429` alması
- [ ] Görselli AI mesajlarında JPEG/PNG/WEBP/GIF dışı dosya ve >10 MB payload reddi
- [ ] Ödeme formunda `pro` (149 TL) ve `clinic` (499 TL) dışındaki `planType` değerlerinin `invalid-argument` döndürmesi
- [ ] Aynı Iyzico callback token'ının ikinci kez gönderildiğinde `403` ile reddedilmesi
- [ ] Randevu durumu `confirmed` olduğunda push + e-posta bildiriminin `ai-studio-38207750-1d0b-43ef-8214-addacdf75533` DB tetikleyicisiyle çalışması
- [ ] Nöbetçi eczane sorgusunun ikinci çağrıda önbellekten hızlı dönmesi ve aşırı istekte `429` vermesi
- [ ] Pet sahibinin kendi randevusunu yalnızca `cancelled` yapabilmesi (`confirmed` yapamaması)

## 3. Tespit Edilen / Kapatılan Hatalar
| ID | Önem | Özet | Durum |
| :--- | :--- | :--- | :--- |
| QA-001 | Kritik | Cloud Functions varsayılan `(default)` DB kullanıyordu | Düzeltildi (`functions/src/db.ts`) |
| QA-002 | Kritik | `/api/chat` sunucu tarafında kota/limit ve prompt koruması yoktu | Düzeltildi (`server.ts`, `firestore.rules`) |
| QA-003 | Kritik | `payment.ts` içinde `planType` doğrulaması ve transaction eksikti | Düzeltildi (`functions/src/payment.ts`) |
| QA-004 | Kritik | `clinic_triage`, `appointments`, `consultations` kural boşlukları | Düzeltildi (`firestore.rules`) |
| QA-005 | Orta | `notifications.ts` HTML şablonunda escape eksikti | Düzeltildi (`functions/src/notifications.ts`) |
| QA-006 | Açık | `tsconfig.json` `strict: true` kapalı, 99 adet `any` kullanımı var | Sonraki faz |
| QA-007 | Açık | 42 `onSnapshot` / 15 `getDocs` çağrısının yalnızca 3'ünde `limit()` var | Sonraki faz |
