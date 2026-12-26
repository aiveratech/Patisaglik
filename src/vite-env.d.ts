/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_FIREBASE_VAPID_KEY?: string
  // Add other environment variables here
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
