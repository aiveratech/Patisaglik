import { db } from './firebase';
import { doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';

export interface UsageData {
  date: string;
  messageCount: number;
  lastUpdated: any;
}

export async function checkAndIncrementUsage(uid: string, plan: string): Promise<{ allowed: boolean; remaining: number; limit: number }> {
  let limit = 5; // default free
  if (plan === 'pro') limit = 100;
  if (plan === 'clinic') limit = 500;
  if (plan === 'enterprise') limit = 5000;
  if (plan === 'admin') limit = 99999;

  const today = new Date().toISOString().split('T')[0];
  const usageRef = doc(db, 'users', uid, 'usage', today);

  try {
    const result = await runTransaction(db, async (transaction) => {
      const sfDoc = await transaction.get(usageRef);
      if (!sfDoc.exists()) {
        transaction.set(usageRef, { date: today, messageCount: 1, lastUpdated: serverTimestamp() });
        return { allowed: true, remaining: limit - 1, limit };
      }
      
      const currentCount = sfDoc.data().messageCount;
      if (currentCount >= limit) {
        return { allowed: false, remaining: 0, limit };
      }
      
      transaction.update(usageRef, { messageCount: currentCount + 1, lastUpdated: serverTimestamp() });
      return { allowed: true, remaining: limit - (currentCount + 1), limit };
    });
    
    return result;
  } catch (error) {
    console.error("Usage limit transaction failed: ", error);
    // Fail-closed: Securely block if rate limiting check fails
    return { allowed: false, remaining: 0, limit };
  }
}

export async function getUsageStats(uid: string): Promise<{ today: number; thisWeek: number; thisMonth: number }> {
   // Simplified implementation for the scope
   const today = new Date().toISOString().split('T')[0];
   const usageRef = doc(db, 'users', uid, 'usage', today);
   const docSnap = await getDoc(usageRef);
   const count = docSnap.exists() ? docSnap.data().messageCount : 0;
   
   return { today: count, thisWeek: count, thisMonth: count }; // returning today for all as placeholder
}
