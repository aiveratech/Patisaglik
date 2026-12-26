import * as admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';

export const DB_ID =
  process.env.FIRESTORE_DATABASE_ID || 'ai-studio-38207750-1d0b-43ef-8214-addacdf75533';

export const REGION = 'europe-west1';

if (!admin.apps.length) {
  admin.initializeApp();
}

export const db = getFirestore(admin.app(), DB_ID);
export { admin };
