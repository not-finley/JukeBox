// Draws the Jukeboxd jukebox mark into the source images that `npx capacitor-assets generate` turns into every
// Android/iOS icon and splash size. Run: node scripts/make-app-icons.mjs && npx capacitor-assets generate --android
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const BG = '#050B08';
// The mark from public/assets/icons/favion.svg (viewBox 32), cropped to its bounds: x 4.2–27.9, y 1–29.7.
const MARK = `
<path fill="#10B981" d="M5.3,29.6v-18C5.3,5.7,10,1,15.9,1l0,0c6.1,0,11,4.9,11,11v17.6"/>
<path fill="#064E3B" d="M10,29.7H4.8c-0.3,0-0.6-0.3-0.6-0.6v-3.9c0-0.2,0.2-0.4,0.4-0.4h5.1c0.2,0,0.3,0.1,0.3,0.3L10,29.7h12.1"/>
<path fill="#047857" d="M22.1,11.1c0-3.7-2.9-6.6-5.9-6.6h-0.3c-3.1,0-6,2.9-6,6.6H22.1z"/>
<path fill="#064E3B" d="M22.1,29.7v-4.6c0-0.2,0.1-0.3,0.3-0.3h5.1c0.2,0,0.4,0.2,0.4,0.4v3.9c0,0.3-0.3,0.6-0.6,0.6H22.1"/>
<path fill="#047857" d="M22.1,15v4c0,3.7-2.9,6.6-6,6.6h-0.3c-3,0-5.9-2.8-6-6.5V15H22.1z"/>`;
const MARK_W = 23.7, MARK_H = 28.7, MARK_X = 4.2, MARK_Y = 1;

// Mark centred on a size x size canvas, taking `fraction` of the height.
function mark(size, fraction, background) {
  const scale = (size * fraction) / MARK_H;
  const x = (size - MARK_W * scale) / 2 - MARK_X * scale;
  const y = (size - MARK_H * scale) / 2 - MARK_Y * scale;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    ${background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : ''}
    <g transform="translate(${x} ${y}) scale(${scale})">${MARK}</g></svg>`);
}

mkdirSync('assets', { recursive: true });
const png = (svg, out, w = 1024, h = 1024) => sharp(svg, { density: 300 }).resize(w, h).png().toFile(out);

// Adaptive icon layers: capacitor-assets insets each layer by 16.7%, so the mark fills most of this image and still lands inside Android's safe zone.
await png(mark(1024, 0.88), 'assets/icon-foreground.png');
await png(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="${BG}"/></svg>`), 'assets/icon-background.png');
// Square icon for older Android, iOS and the Play Store listing.
await png(mark(1024, 0.66, BG), 'assets/icon-only.png');
// Splash: the mark small on the dark background, same file for light and dark.
const splash = (w, h) => {
  const scale = 420 / MARK_H; // mark is 420px tall on the 2732px canvas
  const x = (w - MARK_W * scale) / 2 - MARK_X * scale;
  const y = (h - MARK_H * scale) / 2 - MARK_Y * scale;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${BG}"/>
    <g transform="translate(${x} ${y}) scale(${scale})">${MARK}</g></svg>`);
};
await png(splash(2732, 2732), 'assets/splash.png', 2732, 2732);
await png(splash(2732, 2732), 'assets/splash-dark.png', 2732, 2732);
// Play Console wants a 512x512 PNG of the icon.
await sharp('assets/icon-only.png').resize(512, 512).png().toFile('assets/play-store-icon-512.png');
console.log('done');
