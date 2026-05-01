/// <reference types="vite/client" />

declare module '*.svg' {
  const src: string;
  export default src;
}

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_TELEGRAM_BOT_USERNAME: string;
  readonly VITE_ADMIN_TELEGRAM_ID: string;
  readonly VITE_SUPPORT_TELEGRAM_HANDLE: string;
  readonly VITE_DEFAULT_CURRENCY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
