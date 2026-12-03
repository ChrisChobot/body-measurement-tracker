const GOOGLE_IDENTITY_SCRIPT = 'https://accounts.google.com/gsi/client';
const SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets';

let scriptPromise: Promise<void> | null = null;

export function preloadGoogleIdentity(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GOOGLE_IDENTITY_SCRIPT;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('Could not load Google sign-in. Check your internet connection and try again.'));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export function requestGoogleAccessToken(clientId: string): Promise<string> {
  if (!clientId || clientId.includes('YOUR_GOOGLE')) {
    return Promise.reject(new Error('Add your Google OAuth client ID to the .env.local file first.'));
  }

  // The GIS library is loaded when the app starts. Do not await it here:
  // requestAccessToken must run directly inside the user's click gesture.
  const oauth = window.google?.accounts?.oauth2;
  if (!oauth) {
    return Promise.reject(new Error('Google sign-in is still loading. Wait a moment and try again.'));
  }

  return new Promise((resolve, reject) => {
    const tokenClient = oauth.initTokenClient({
      client_id: clientId,
      scope: SHEETS_SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error_description || response.error || 'Google authorization failed.'));
          return;
        }
        resolve(response.access_token);
      },
      error_callback: (error) => {
        const message = error.type === 'popup_closed'
          ? 'Google sign-in was closed before authorization finished.'
          : error.message || 'The Google sign-in window could not be opened. Check your popup settings.';
        reject(new Error(message));
      },
    });

    tokenClient.requestAccessToken({ prompt: '' });
  });
}
