import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, setLogLevel } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';
import { getMessaging, isSupported, Messaging } from 'firebase/messaging';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const storage = getStorage(app);
export const functions = getFunctions(app, 'europe-west1');

let messagingInstance: Messaging | null = null;

export const getMessagingInstance = async () => {
  if (!messagingInstance && (await isSupported())) {
    messagingInstance = getMessaging(app);
  }
  return messagingInstance;
};

export const googleProvider = new GoogleAuthProvider();

setLogLevel('error');

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'landing_config', 'main'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();
