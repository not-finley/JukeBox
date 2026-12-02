import { supabase } from '@/lib/supabaseClient';

export const AUTH_CALLBACK_PATH = '/auth/callback';

export function getAppUrl(): string {
  const base = (import.meta.env.VITE_APP_URL as string | undefined)?.trim() || window.location.origin;
  return base.replace(/\/$/, '');
}

/** Full URL Supabase redirects to after OAuth (must match Dashboard → Auth → URL config). */
export function getOAuthRedirectUrl(): string {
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
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: getOAuthRedirectUrl(), 
      queryParams: {
        access_type: 'offline',
      },
    },
  });
  if (error) throw error;
};