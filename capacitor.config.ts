import { CapacitorConfig } from '@capacitor/cli';

// Release builds bundle the app from dist/. To live-reload on a phone while developing, point CAP_SERVER_URL at your
// dev machine (for example CAP_SERVER_URL=http://192.168.1.20:5173 npx cap sync android). Never commit a URL here.
const devServerUrl = process.env.CAP_SERVER_URL;

const config: CapacitorConfig = {
  appId: 'ca.jukeboxd.app',
  appName: 'Jukeboxd',
  webDir: 'dist',
  ...(devServerUrl ? { server: { url: devServerUrl, cleartext: devServerUrl.startsWith('http://') } } : {}),
};

export default config;
