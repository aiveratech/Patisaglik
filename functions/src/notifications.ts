import { onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { Resend } from 'resend';
import { admin, db, DB_ID, REGION } from './db';

const resend = new Resend(process.env.RESEND_API_KEY || '');
const EMAIL_FROM = process.env.EMAIL_FROM || 'PatiSaglik <onboarding@resend.dev>';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const processScheduledNotifications = onSchedule(
  { region: REGION, schedule: 'every 1 hours' },
  async () => {
    const now = admin.firestore.Timestamp.now();

    const snapshot = await db
      .collection('scheduled_notifications')
      .where('status', '==', 'pending')
      .where('scheduledFor', '<=', now)
      .get();

    for (const doc of snapshot.docs) {
      const data = doc.data();
      const ownerId = data.ownerId;
      if (!ownerId) {
        await doc.ref.update({ status: 'cancelled', reason: 'missing_owner' });
        continue;
      }

      const prefsDoc = await db
        .collection('users')
        .doc(ownerId)
        .collection('notificationPrefs')
        .doc('settings')
        .get();

      if (prefsDoc.exists) {
        const prefs = prefsDoc.data();
        const fcmToken = prefs?.fcmToken;

        try {
          if (data.type === 'vaccination_reminder') {
            if (fcmToken && prefs?.pushNotifications && prefs?.vaccinationReminders) {
              await admin.messaging().send({
                token: fcmToken,
                notification: {
                  title: 'Aşı Hatırlatması 💉',
                  body: `${data.petName} isimli dostunuzun ${data.vaccineName} aşısı yaklaşıyor!`,
                },
              });
            }
          } else if (data.type === 'appointment_reminder') {
            if (fcmToken && prefs?.pushNotifications && prefs?.appointmentReminders) {
              await admin.messaging().send({
                token: fcmToken,
                notification: {
                  title: 'Randevu Hatırlatması 🏥',
                  body: `${data.petName} isimli petinizin ${data.clinicName} kliniğindeki randevusu 1 saat içinde.`,
                },
              });
            }
          }

          await doc.ref.update({
            status: 'sent',
            sentAt: admin.firestore.FieldValue.serverTimestamp(),
          });
        } catch (err) {
          console.error('Failed to send push notification', err);
          await doc.ref.update({ status: 'failed', error: String(err) });
        }
      } else {
        await doc.ref.update({ status: 'cancelled', reason: 'no_prefs' });
      }
    }
  }
);

export const onAppointmentStatusChange = onDocumentUpdated(
  { region: REGION, database: DB_ID, document: 'appointments/{apptId}' },
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();

    if (before?.status !== after?.status) {
      const ownerId = after?.petOwnerId;
      if (!ownerId) return;

      const prefsDoc = await db
        .collection('users')
        .doc(ownerId)
        .collection('notificationPrefs')
        .doc('settings')
        .get();

      if (prefsDoc.exists) {
        const prefs = prefsDoc.data();
        const fcmToken = prefs?.fcmToken;
        const safeClinicName = escapeHtml(after?.clinicName || 'Klinik');

        try {
          if (after?.status === 'confirmed') {
            if (fcmToken && prefs?.pushNotifications && prefs?.appointmentReminders) {
              await admin.messaging().send({
                token: fcmToken,
                notification: {
                  title: 'Randevunuz Onaylandı ✅',
                  body: `${after.clinicName || 'Klinik'} kliniğindeki randevunuz onaylandı.`,
                },
              });
            }
            if (prefs?.emailNotifications && prefs?.appointmentReminders && after.ownerEmail) {
              await resend.emails.send({
                from: EMAIL_FROM,
                to: after.ownerEmail,
                subject: 'Randevunuz Onaylandı',
                html: `<p>Merhaba, <b>${safeClinicName}</b> kliniğindeki randevunuz başarıyla onaylanmıştır.</p>`,
              });
            }
          } else if (after?.status === 'rejected') {
            if (fcmToken && prefs?.pushNotifications && prefs?.appointmentReminders) {
              await admin.messaging().send({
                token: fcmToken,
                notification: {
                  title: 'Randevunuz Reddedildi ❌',
                  body: `${after.clinicName || 'Klinik'} kliniğindeki randevunuz reddedildi. Diğer klinikleri inceleyebilirsiniz.`,
                },
              });
            }
          }
        } catch (err) {
          console.error('Notification failed', err);
        }
      }
    }
  }
);
