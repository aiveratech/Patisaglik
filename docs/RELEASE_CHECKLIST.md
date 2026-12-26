# DevOps & Yayın Öncesi Kontrol Listesi (PatiSağlık AI)

## 1. Ortam Değişkenleri Matrisi
| Değişken | Konum | Zorunlu mu? | Açıklama |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Cloud Run / Server | Evet | Gemini AI istemci anahtarı |
| `FIRESTORE_DATABASE_ID` | Server + Functions | Evet | Named DB: `ai-studio-38207750-1d0b-43ef-8214-addacdf75533` |
| `PORT` | Server | Hayır (varsayılan `3000`) | Cloud Run otomatik enjekte eder |
| `NOSY_API_KEY` | Server | Hayır | Nöbetçi eczane API anahtarı |
| `PAYMENT_CALLBACK_FUNCTION_URL` | Server | Ödeme için Evet | `handlePaymentCallback` Cloud Function URL'i |
| `IYZICO_API_KEY` / `IYZICO_SECRET_KEY` | `functions/.env` | Ödeme için Evet | Iyzico API anahtarları |
| `IYZICO_ENV` | `functions/.env` | Evet | `sandbox` veya `production` |
| `RESEND_API_KEY` / `EMAIL_FROM` | `functions/.env` | E-posta için Evet | Doğrulanmış alan adı göndericisi kullanın |
| `APP_URL` | `functions/.env` + Server | Evet | Ödeme yönlendirme ve callback taban URL'i |

## 2. Sürüm ve Yayın Adımları
1. `package.json` içindeki `version` değerini SemVer kurallarına göre güncelleyin (ör. `1.0.0`) ve git tag oluşturun (`git tag -a v1.0.0 -m "Release 1.0.0"`).
2. `npm run lint` ve `npm run build` komutlarını çalıştırın.
3. `cd functions && npm run build` ile Cloud Functions derlemesini doğrulayın.
4. Firestore kural testlerini çalıştırın (`tests/firestore-rules.test.ts`).
5. Önce `staging` ortamında `deploy.yml` ile yayınlayın, ardından `docs/QA_REPORT.md` regresyon listesini kontrol edin.
6. `production` dağıtımında Docker görüntüsünü (`Dockerfile`) Cloud Run'a gönderin ve sağlık kontrolünü (`/`) doğrulayın.

## 3. Geri Alma (Rollback) Planı
- **Cloud Run / Web:** Önceki kararlı container revision'a trafiği %100 yönlendirin.
- **Cloud Functions:** Önceki git tag'den `firebase deploy --only functions` çalıştırın.
- **Firestore Rules:** Firebase Console > Firestore > Rules geçmişinden önceki sürüme tek tıkla dönün.
- **Veri Tutarlılığı:** `payments` koleksiyonunda `status: 'pending'` kalan işlemleri Iyzico paneliyle mutabakat yaparak kontrol edin.
