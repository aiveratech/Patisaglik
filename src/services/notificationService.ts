import { Timestamp, setDoc, doc, getDoc, collection, addDoc } from 'firebase/firestore';
import { getToken } from 'firebase/messaging';
import { db, getMessagingInstance } from '../lib/firebase';

export interface NotificationPreferences {
  userId: string;
  fcmToken?: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
  vaccinationReminders: boolean;
  appointmentReminders: boolean;
  weeklyHealthSummary: boolean;
  promotionalEmails: boolean;
  updatedAt: Timestamp | any;
}

export async function requestNotificationPermission(): Promise<string | null> {
  const messaging = await getMessagingInstance();
  if (!messaging) return null;

  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
      if (!vapidKey) {
        console.warn('VITE_FIREBASE_VAPID_KEY is missing');
        return null;
      }
      
      const token = await getToken(messaging, { vapidKey });
      return token;
    }
  } catch (error) {
    console.error('Notification permission error:', error);
  }
  return null;
}

export async function saveNotificationPreferences(uid: string, prefs: Partial<NotificationPreferences>): Promise<void> {
  try {
    const docRef = doc(db, 'users', uid, 'notificationPrefs', 'settings');
    await setDoc(docRef, { ...prefs, updatedAt: new Date(), userId: uid }, { merge: true });
  } catch (error) {
    console.error('Failed to save notification preferences:', error);
  }
}

export async function getNotificationPreferences(uid: string): Promise<NotificationPreferences | null> {
  try {
    const docRef = doc(db, 'users', uid, 'notificationPrefs', 'settings');
    const snapshot = await getDoc(docRef);
    if (snapshot.exists()) {
      return snapshot.data() as NotificationPreferences;
    }
  } catch (error) {
    console.error('Failed to get notification preferences:', error);
  }
  return null;
}

export async function scheduleVaccinationReminder(params: {
  petName: string;
  vaccineName: string;
  dueDate: Date;
  ownerEmail: string;
  ownerId: string;
}): Promise<void> {
  try {
    const scheduledFor = new Date(params.dueDate);
    scheduledFor.setDate(scheduledFor.getDate() - 3); // 3 days before
    
    await addDoc(collection(db, 'scheduled_notifications'), {
      type: 'vaccination_reminder',
      status: 'pending',
      scheduledFor,
      ...params,
      createdAt: new Date()
    });
  } catch (error) {
    console.error('Failed to schedule vaccination reminder:', error);
  }
}

export async function scheduleAppointmentReminder(params: {
  appointmentId: string;
  patientName: string;
  clinicName: string;
  appointmentDate: Date;
  ownerEmail: string;
  ownerId: string;
}): Promise<void> {
  try {
    const scheduledFor = new Date(params.appointmentDate);
    scheduledFor.setHours(scheduledFor.getHours() - 1); // 1 hour before
    
    await addDoc(collection(db, 'scheduled_notifications'), {
      type: 'appointment_reminder',
      status: 'pending',
      scheduledFor,
      ...params,
      createdAt: new Date()
    });
  } catch (error) {
    console.error('Failed to schedule appointment reminder:', error);
  }
}
