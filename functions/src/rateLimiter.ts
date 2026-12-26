import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { admin, db, DB_ID, REGION } from './db';

export const cleanupOldUsageData = onSchedule(
  { region: REGION, schedule: 'every 24 hours' },
  async () => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const thirtyDaysAgoIso = thirtyDaysAgo.toISOString().split('T')[0];

    const usersSnap = await db.collection('users').get();

    for (const userDoc of usersSnap.docs) {
      const usageSnap = await userDoc.ref
        .collection('usage')
        .where('date', '<', thirtyDaysAgoIso)
        .limit(500)
        .get();

      if (!usageSnap.empty) {
        const batch = db.batch();
        usageSnap.docs.forEach((doc) => {
          batch.delete(doc.ref);
        });
        await batch.commit();
      }
    }
  }
);

export const detectAbuse = onDocumentWritten(
  { region: REGION, database: DB_ID, document: 'users/{uid}/usage/{date}' },
  async (event) => {
    const after = event.data?.after.data();
    if (!after) return;

    const uid = event.params.uid;

    if (after.messageCount > 20) {
      const userDoc = await db.collection('users').doc(uid).get();
      if (userDoc.exists) {
        const user = userDoc.data();
        if (!user?.plan || user.plan === 'free') {
          await db.collection('abuse_reports').add({
            uid,
            date: event.params.date,
            messageCount: after.messageCount,
            plan: 'free',
            reportedAt: admin.firestore.FieldValue.serverTimestamp(),
          });
        }
      }
    }
  }
);
