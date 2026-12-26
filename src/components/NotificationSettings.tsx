import React, { useState, useEffect } from 'react';
import { Bell, BellOff, Settings, CheckCircle2, AlertCircle } from 'lucide-react';
import { getToken, onMessage } from 'firebase/messaging';
import { doc, setDoc, arrayUnion } from 'firebase/firestore';
import { auth, db, getMessagingInstance } from '../lib/firebase';
import { motion, AnimatePresence } from 'motion/react';

export const NotificationSettings: React.FC = () => {
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);

  const requestPermission = async () => {
    setLoading(true);
    setError(null);
    try {
      const messaging = await getMessagingInstance();
      if (!messaging) {
        throw new Error('Tarayıcınız bildirimleri desteklemiyor.');
      }

      const status = await Notification.requestPermission();
      setPermission(status);

      if (status === 'granted') {
        const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
        if (!vapidKey) {
          setError('Anlık bildirim yapılandırması henüz tamamlanmamış.');
          return;
        }
        const token = await getToken(messaging, { vapidKey });

        if (token && auth.currentUser) {
          const prefsRef = doc(db, 'users', auth.currentUser.uid, 'notificationPrefs', 'settings');
          await setDoc(prefsRef, {
            fcmToken: token,
            pushNotifications: true,
            updatedAt: new Date()
          }, { merge: true });
          
          setShowSuccess(true);
          setTimeout(() => setShowSuccess(false), 3000);
        }
      } else {
        setError('Bildirim izni reddedildi. Lütfen tarayıcı ayarlarından izin verin.');
      }
    } catch (err: any) {
      console.error('Bildirim hatası:', err);
      setError(err.message || 'Bildirimler etkinleştirilemedi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Bildirim Ayarları</h3>
            <p className="text-[10px] font-bold text-slate-400">Aşı ve randevu hatırlatmaları</p>
          </div>
        </div>
        <Settings className="w-4 h-4 text-slate-300" />
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
          <div className="flex items-center gap-3">
            {permission === 'granted' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            ) : permission === 'denied' ? (
              <BellOff className="w-5 h-5 text-rose-500" />
            ) : (
              <Bell className="w-5 h-5 text-amber-500" />
            )}
            <span className="text-xs font-bold text-slate-700">
              {permission === 'granted' ? 'Bildirimler Aktif' : 'Bildirimler Devre Dışı'}
            </span>
          </div>
          
          <button
            onClick={requestPermission}
            disabled={loading || permission === 'granted'}
            className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
              permission === 'granted'
                ? 'bg-emerald-100 text-emerald-600 cursor-default'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {loading ? 'YÜKLENİYOR...' : permission === 'granted' ? 'ETKİN' : 'ETKİNLEŞTİR'}
          </button>
        </div>

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 p-3 bg-rose-50 text-rose-600 rounded-xl text-[10px] font-bold"
            >
              <AlertCircle className="w-4 h-4" />
              {error}
            </motion.div>
          )}

          {showSuccess && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 p-3 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-bold"
            >
              <CheckCircle2 className="w-4 h-4" />
              Cihazınız başarıyla kaydedildi!
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p className="mt-4 text-[9px] text-slate-400 font-medium leading-relaxed">
        * Bildirimleri etkinleştirerek kritik aşı tarihleri, randevu onayları ve önemli klinik duyurularından anında haberdar olursunuz.
      </p>
    </div>
  );
};
