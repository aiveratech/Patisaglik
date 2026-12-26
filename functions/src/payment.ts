import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https';
import Iyzipay from 'iyzipay';
import { admin, db, REGION } from './db';

const PLAN_CONFIG = {
  pro: { price: '149.00', name: 'PatiSağlık Pro' },
  clinic: { price: '499.00', name: 'PatiSağlık Klinik' },
} as const;

type PaidPlanType = keyof typeof PLAN_CONFIG;

function isPaidPlanType(value: unknown): value is PaidPlanType {
  return value === 'pro' || value === 'clinic';
}

const iyzipay = new Iyzipay({
  apiKey: process.env.IYZICO_API_KEY || '',
  secretKey: process.env.IYZICO_SECRET_KEY || '',
  uri:
    process.env.IYZICO_ENV === 'production'
      ? 'https://api.iyzipay.com'
      : 'https://sandbox.iyzipay.com',
});

export const createPaymentForm = onCall({ region: REGION }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) {
    throw new HttpsError('unauthenticated', 'Kullanıcı girişi yapmalısınız.');
  }

  const { planType, userName, buyerPhone, buyerIdentityNumber, buyerAddress, buyerCity } =
    (request.data ?? {}) as Record<string, unknown>;

  if (!isPaidPlanType(planType)) {
    throw new HttpsError('invalid-argument', 'Geçersiz abonelik planı seçildi.');
  }

  const plan = PLAN_CONFIG[planType];
  const email =
    (typeof request.auth?.token.email === 'string' && request.auth.token.email) ||
    (typeof request.data?.userEmail === 'string' ? request.data.userEmail : '');

  if (!email) {
    throw new HttpsError('invalid-argument', 'Ödeme için geçerli bir e-posta adresi gereklidir.');
  }

  const safeName = typeof userName === 'string' && userName.trim() ? userName.trim().slice(0, 80) : 'Pati Kullanıcısı';
  const safePhone = typeof buyerPhone === 'string' && buyerPhone.trim() ? buyerPhone.trim().slice(0, 20) : '+905000000000';
  const safeIdentity =
    typeof buyerIdentityNumber === 'string' && /^\d{11}$/.test(buyerIdentityNumber.trim())
      ? buyerIdentityNumber.trim()
      : '11111111111';
  const safeAddress = typeof buyerAddress === 'string' && buyerAddress.trim() ? buyerAddress.trim().slice(0, 200) : 'Türkiye';
  const safeCity = typeof buyerCity === 'string' && buyerCity.trim() ? buyerCity.trim().slice(0, 60) : 'Istanbul';

  const baseUrl = process.env.APP_URL || 'https://patisaglik.ai';
  const cleanBaseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;

  const checkoutFormInitializeRequest = {
    locale: Iyzipay.LOCALE.TR,
    conversationId: `conv_${uid}_${Date.now()}`,
    price: plan.price,
    paidPrice: plan.price,
    currency: Iyzipay.CURRENCY.TRY,
    basketId: `basket_${uid}_${Date.now()}`,
    paymentGroup: Iyzipay.PAYMENT_GROUP.SUBSCRIPTION,
    callbackUrl: `${cleanBaseUrl}/api/payment/callback?uid=${encodeURIComponent(uid)}&nonce=${Date.now()}`,
    enabledInstallments: [1],
    buyer: {
      id: uid,
      name: safeName,
      surname: 'Kullanıcısı',
      gsmNumber: safePhone,
      email,
      identityNumber: safeIdentity,
      registrationAddress: safeAddress,
      ip: request.rawRequest?.ip || '127.0.0.1',
      city: safeCity,
      country: 'Turkey',
      zipCode: '34000',
    },
    shippingAddress: {
      contactName: safeName,
      city: safeCity,
      country: 'Turkey',
      address: safeAddress,
      zipCode: '34732',
    },
    billingAddress: {
      contactName: safeName,
      city: safeCity,
      country: 'Turkey',
      address: safeAddress,
      zipCode: '34732',
    },
    basketItems: [
      {
        id: planType,
        name: plan.name,
        category1: 'Subscription',
        itemType: Iyzipay.BASKET_ITEM_TYPE.VIRTUAL,
        price: plan.price,
      },
    ],
  };

  return new Promise((resolve, reject) => {
    iyzipay.checkoutFormInitialize.create(
      checkoutFormInitializeRequest,
      async (err: unknown, result: Record<string, any>) => {
        if (err || result?.status !== 'success' || !result?.token) {
          console.error('Iyzipay Error:', err || result);
          reject(new HttpsError('internal', 'Ödeme sistemi başlatılamadı.'));
          return;
        }
        try {
          await db.collection('payments').doc(result.token).set({
            uid,
            planType,
            expectedPrice: plan.price,
            token: result.token,
            status: 'pending',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
          });
          resolve({
            formContent: result.checkoutFormContent,
            token: result.token,
          });
        } catch (dbErr) {
          console.error('Failed to persist payment intent:', dbErr);
          reject(new HttpsError('internal', 'Ödeme kaydı oluşturulamadı.'));
        }
      }
    );
  });
});

export const handlePaymentCallback = onRequest({ region: REGION }, async (req, res) => {
  const token = (req.body?.token || req.query?.token) as string | undefined;
  const uidParam = typeof req.query?.uid === 'string' ? req.query.uid : undefined;

  if (!token || typeof token !== 'string') {
    res.status(400).send('Token missing');
    return;
  }

  return new Promise<void>((resolve) => {
    iyzipay.checkoutForm.retrieve(
      {
        locale: Iyzipay.LOCALE.TR,
        token,
      },
      async (err: any, result: any) => {
        const baseUrl = process.env.APP_URL || 'https://patisaglik.ai';
        const cleanBaseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;

        try {
          const paymentDocRef = db.collection('payments').doc(token);
          const outcome = await db.runTransaction(async (tx) => {
            const paymentDoc = await tx.get(paymentDocRef);
            if (!paymentDoc.exists) {
              return { statusCode: 403, message: 'Invalid token' } as const;
            }
            const data = paymentDoc.data() || {};
            if (data.status !== 'pending') {
              return { statusCode: 403, message: 'Already processed token' } as const;
            }
            if (uidParam && data.uid !== uidParam) {
              return { statusCode: 403, message: 'UID mismatch' } as const;
            }
            if (!isPaidPlanType(data.planType) || !data.uid) {
              tx.update(paymentDocRef, { status: 'failed', failReason: 'Invalid plan metadata' });
              return { redirect: `${cleanBaseUrl}?payment=error&reason=invalid_plan` } as const;
            }

            if (err || result?.status !== 'success' || result?.paymentStatus !== 'SUCCESS') {
              const failReason = String(err?.message || result?.errorMessage || 'Bilinmeyen Hata');
              tx.update(paymentDocRef, {
                status: 'failed',
                failReason,
                processedAt: admin.firestore.FieldValue.serverTimestamp(),
              });
              return {
                redirect: `${cleanBaseUrl}?payment=error&reason=${encodeURIComponent(failReason)}`,
              } as const;
            }

            const expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + 30);

            const userRef = db.collection('users').doc(data.uid);
            tx.set(
              userRef,
              {
                plan: data.planType,
                planExpiresAt: admin.firestore.Timestamp.fromDate(expiresAt),
              },
              { merge: true }
            );
            tx.update(paymentDocRef, {
              status: 'success',
              processedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            return { redirect: `${cleanBaseUrl}?payment=success` } as const;
          });

          if ('statusCode' in outcome) {
            res.status(outcome.statusCode).send(outcome.message);
          } else {
            res.redirect(outcome.redirect);
          }
        } catch (txErr) {
          console.error('Payment callback transaction failed:', txErr);
          res.redirect(`${cleanBaseUrl}?payment=error&reason=internal_error`);
        }
        resolve();
      }
    );
  });
});

export const cancelSubscription = onCall({ region: REGION }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) {
    throw new HttpsError('unauthenticated', 'Kullanıcı girişi yapmalısınız.');
  }

  await db.collection('users').doc(uid).update({
    plan: 'free',
    planExpiresAt: null,
  });

  await db.collection('cancellations').add({
    uid,
    cancelledAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { success: true };
});
