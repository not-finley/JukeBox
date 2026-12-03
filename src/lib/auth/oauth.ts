import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { supabase } from '@/lib/supabaseClient';

export const AUTH_CALLBACK_PATH = '/auth/callback';

// Inside the Android/iOS app the page origin is https://localhost, which means nothing to a browser or an email link.
export const PRODUCTION_URL = 'https://www.jukeboxd.ca';

/** Custom scheme the native app registers (AndroidManifest.xml, Info.plist). Must be an allowed redirect in Supabase. */
export const NATIVE_CALLBACK_URL = 'ca.jukeboxd.app://auth/callback';

export function getAppUrl(): string {
  const configured = (import.meta.env.VITE_APP_URL as string | undefined)?.trim();
  const base = configured || (Capacitor.isNativePlatform() ? PRODUCTION_URL : window.location.origin);
  return base.replace(/\/$/, '');
}

/** Full URL Supabase redirects to after OAuth (must match Dashboard → Auth → URL config). */
export function getOAuthRedirectUrl(): string {
  if (Capacitor.isNativePlatform()) return NATIVE_CALLBACK_URL;
  return `${getAppUrl()}${AUTH_CALLBACK_PATH}`;
}

export const getPasswordResetUrl = () => `${getAppUrl()}/reset-password`;

const REDIRECT_STORAGE_KEY = 'jukebox_oauth_next';

export function rememberPostAuthRedirect(path: string) {
  if (!path || path === AUTH_CALLBACK_PATH) return;
  localStorage.setItem(REDIRECT_STORAGE_KEY, path);
}
export function takePostAuthRedirect(): string {
  const next = localStorage.getItem(REDIRECT_STORAGE_KEY);
  localStorage.removeItem(REDIRECT_STORAGE_KEY);
  return (next && next.startsWith('/') && !next.startsWith('//')) ? next : '/home';
}

export const signInWithGoogleOAuth = async () => {
  const native = Capacitor.isNativePlatform();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: getOAuthRedirectUrl(),
      // Google refuses to sign in inside an embedded webview, so in the app the page is opened in the system browser instead.
      skipBrowserRedirect: native,
      queryParams: {
        access_type: 'offline',
      },
    },
  });
  if (error) throw error;
  if (native && data.url) await Browser.open({ url: data.url });
};

/** The path and hash the app should open for a link that came back from the system browser, or null if it isn't one of ours. */
export function nativeCallbackToRoute(url: string): string | null {
  if (!url.startsWith(NATIVE_CALLBACK_URL)) return null;
  const rest = url.slice(NATIVE_CALLBACK_URL.length);
  return `${AUTH_CALLBACK_PATH}${rest}`;
}
