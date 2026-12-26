import { collection, addDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { auth, db } from './firebase';

export interface ErrorLog {
  id?: string;
  timestamp: Timestamp | any;
  userId?: string;
  userRole?: string;
  errorType: 'gemini_api' | 'firestore' | 'auth' | 'storage' | 'unknown';
  message: string;
  stack?: string;
  context?: Record<string, any>;
  severity: 'low' | 'medium' | 'high' | 'critical';
  resolved: boolean;
}

export async function logError(error: Error, context?: Record<string, any>): Promise<void> {
  console.error('[ErrorLogger]', error, context);
  if (!auth.currentUser) return;
  try {
    let severity: ErrorLog['severity'] = 'low';
    let errorType: ErrorLog['errorType'] = 'unknown';

    if (error.message?.includes('GEMINI') || context?.type === 'gemini_api') {
      severity = 'high';
      errorType = 'gemini_api';
    } else if (error.message?.includes('auth') || context?.type === 'auth') {
      severity = 'medium';
      errorType = 'auth';
    } else if (error.message?.includes('quota') || error.message?.includes('insufficient permissions')) {
      severity = 'critical';
      errorType = 'firestore';
    } else if (error.message?.includes('storage') || context?.type === 'storage') {
      severity = 'high';
      errorType = 'storage';
    }

    const errorLog: any = {
      timestamp: serverTimestamp(),
      errorType,
      message: error.message || 'Unknown error',
      stack: error.stack || null,
      context: context || null,
      severity,
      resolved: false,
    };

    if (context?.userId) errorLog.userId = context.userId;
    if (context?.userRole) errorLog.userRole = context.userRole;

    await addDoc(collection(db, 'errors'), errorLog);
  } catch (loggingError) {
    console.error('Failed to log error to Firestore:', loggingError);
  }
}

export async function logGeminiError(error: Error, prompt?: string): Promise<void> {
  const context: Record<string, any> = { type: 'gemini_api' };
  if (prompt) {
    context.promptSnippet = prompt.substring(0, 200);
  }
  await logError(error, context);
}

export async function logStorageError(error: Error, filePath?: string): Promise<void> {
  await logError(error, { type: 'storage', filePath });
}
