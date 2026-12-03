# Releasing Jukeboxd to Google Play

App id `ca.jukeboxd.app`. The app is a Capacitor shell around the built web app (`dist/`).

## One-time setup

1. **Supabase redirect:** Dashboard → Authentication → URL Configuration → add `ca.jukeboxd.app://auth/callback` to the allowed redirect URLs. Google sign-in in the app needs it.
2. **Upload key:** create a keystore and keep it somewhere safe (lose it and you cannot update the app):
   ```bash
   keytool -genkey -v -keystore ~/jukeboxd-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
   ```
3. Create `android/keystore.properties` (git-ignored):
   ```
   storeFile=/Users/you/jukeboxd-upload.jks
   storePassword=...
   keyAlias=upload
   keyPassword=...
   ```
4. Install JDK 21 and Android Studio (or the Android SDK command-line tools).
5. Play Console: create the app, fill in the store listing, content rating, data safety form, and the privacy policy URL `https://www.jukeboxd.ca/privacy`. Account deletion is in Settings → Delete account, which Play asks you to declare.

## Each release

1. Bump `versionCode` (must go up every upload) and `versionName` in `android/app/build.gradle`.
2. Build and sync, then make the bundle:
   ```bash
   npm run build
   npx cap sync android
   cd android && ./gradlew bundleRelease
   ```
3. Upload `android/app/build/outputs/bundle/release/app-release.aab` in Play Console (start with Internal testing).

## Developing on a phone with live reload

```bash
CAP_SERVER_URL=http://<your-computer-ip>:5173 npx cap sync android
```
Run `npm run dev -- --host`, then run the app from Android Studio. Run a plain `npx cap sync android` afterwards so a release build never points at your computer.
