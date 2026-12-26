importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyANsAQvoLEBp51d-pcG4KuQHVAXhG9BqEY",
  authDomain: "eduvisionai.firebaseapp.com",
  projectId: "eduvisionai",
  storageBucket: "eduvisionai.firebasestorage.app",
  messagingSenderId: "37618493373",
  appId: "1:37618493373:web:f5126325eb35164d6154d4"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  if (!payload || !payload.notification) return;
  const notificationTitle = payload.notification.title || 'PatiSağlık AI';
  const notificationOptions = {
    body: payload.notification.body || '',
    icon: '/favicon.svg'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
