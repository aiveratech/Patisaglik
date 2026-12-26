import { useState, useEffect, useCallback } from 'react';
import {
  doc,
  onSnapshot,
  Timestamp
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';

export type UserPlan = 'free' | 'pro' | 'clinic' | 'enterprise';

const DAILY_LIMITS: Record<UserPlan, number> = {
  free: 5,
  pro: 100,
  clinic: 500,
  enterprise: 5000,
};

export const usePremium = () => {
  const { user, isAdmin } = useAuth();
  const [plan, setPlan] = useState<UserPlan>('free');
  const [messageCount, setMessageCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [planExpiresAt, setPlanExpiresAt] = useState<Timestamp | null>(null);

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (!user?.uid) {
      setPlan('free');
      setPlanExpiresAt(null);
      setMessageCount(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    const uid = user.uid;

    const unsubUser = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setPlan((data.plan as UserPlan) || 'free');
          setPlanExpiresAt(data.planExpiresAt || null);
        } else {
          setPlan('free');
          setPlanExpiresAt(null);
        }
      },
      (error) => {
        console.error('Firestore Error (users_doc):', error.message);
        setLoading(false);
      }
    );

    const usageRef = doc(db, 'users', uid, 'usage', today);
    const unsubUsage = onSnapshot(
      usageRef,
      (snap) => {
        if (snap.exists()) {
          setMessageCount(snap.data().messageCount || 0);
        } else {
          setMessageCount(0);
        }
        setLoading(false);
      },
      (error) => {
        console.error('Firestore Error (usage_doc):', error.message);
        setLoading(false);
      }
    );

    return () => {
      unsubUser();
      unsubUsage();
    };
  }, [user?.uid, today]);

  const isNotExpired =
    !planExpiresAt ||
    (typeof planExpiresAt.toDate === 'function' ? planExpiresAt.toDate() > new Date() : true);
  const isPro = isAdmin || ((plan === 'pro' || plan === 'clinic' || plan === 'enterprise') && isNotExpired);
  const isClinic = isAdmin || ((plan === 'clinic' || plan === 'enterprise') && isNotExpired);
  const isEnterprise = isAdmin || (plan === 'enterprise' && isNotExpired);
  const effectiveLimit = isAdmin ? Infinity : isNotExpired ? DAILY_LIMITS[plan] ?? 5 : 5;

  const canSendMessage = () => {
    if (isAdmin) return true;
    return messageCount < effectiveLimit;
  };

  const getRemainingMessages = () => {
    if (isAdmin) return Infinity;
    return Math.max(0, effectiveLimit - messageCount);
  };

  // Usage is now incremented atomically server-side in /api/chat (Admin SDK).
  // Kept as a no-op/pre-check for backward compatibility with existing UI callers.
  const incrementMessageCount = useCallback(async () => {
    // Server handles authoritative increment during /api/chat
  }, []);

  const checkAndIncrementUsage = useCallback(
    async (featureName: string = 'chat'): Promise<{ allowed: boolean; reason?: string }> => {
      if (!user?.uid) return { allowed: false, reason: 'unauthenticated' };
      if (isAdmin) return { allowed: true };

      if (featureName === 'chat' && messageCount >= effectiveLimit) {
        return { allowed: false, reason: 'limit_reached' };
      }

      return { allowed: true };
    },
    [user?.uid, isAdmin, messageCount, effectiveLimit]
  );

  return {
    plan,
    isPro,
    isClinic,
    isEnterprise,
    messageCount,
    remainingMessages: getRemainingMessages(),
    canSendMessage,
    incrementMessageCount,
    checkAndIncrementUsage,
    loading,
    planExpiresAt
  };
};
