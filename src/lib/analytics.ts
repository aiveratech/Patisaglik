import { collection, addDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { auth, db } from './firebase';

export interface AnalyticsEvent {
  event: string;
  userId?: string;
  userRole?: string;
  properties?: Record<string, any>;
  timestamp: Timestamp | any;
  sessionId: string;
}

export const EVENTS = {
  AI_MESSAGE_SENT: 'ai_message_sent',
  AI_RESPONSE_RECEIVED: 'ai_response_received',
  MODULE_OPENED: 'module_opened',
  PREMIUM_GATE_HIT: 'premium_gate_hit',
  UPGRADE_CLICKED: 'upgrade_clicked',
  APPOINTMENT_BOOKED: 'appointment_booked',
  CLINIC_VIEWED: 'clinic_viewed',
  PET_ADDED: 'pet_added',
  BARCODE_SCANNED: 'barcode_scanned',
  REPORT_EXPORTED: 'report_exported',
  LOGIN_SUCCESS: 'login_success',
  ROLE_SELECTED: 'role_selected',
};

function getSessionId(): string {
  let sessionId = localStorage.getItem('analytics_session_id');
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    localStorage.setItem('analytics_session_id', sessionId);
  }
  return sessionId;
}

export function track(event: string, properties?: Record<string, any>, context?: { userId?: string; userRole?: string }): void {
  if (!auth.currentUser) return;
  try {
    const eventLog: Record<string, any> = {
      event,
      timestamp: serverTimestamp(),
      sessionId: getSessionId(),
    };

    if (properties !== undefined) {
      // Sanitize properties to remove undefined values which Firestore doesn't support
      const sanitizedProperties = Object.fromEntries(
        Object.entries(properties).filter(([_, v]) => v !== undefined)
      );
      eventLog.properties = sanitizedProperties;
    }
    if (context?.userId !== undefined) eventLog.userId = context.userId;
    if (context?.userRole !== undefined) eventLog.userRole = context.userRole;

    // Fire and forget
    addDoc(collection(db, 'analytics_events'), eventLog).catch(err => {
      console.error('Failed to log analytics event:', err);
    });
  } catch (err) {
    console.error('Analytics tracking error:', err);
  }
}
