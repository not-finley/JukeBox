// Play Store feature graphic (1024x500). Run: node scripts/make-feature-graphic.mjs
import sharp from 'sharp';

const MARK = `
<path fill="#10B981" d="M5.3,29.6v-18C5.3,5.7,10,1,15.9,1l0,0c6.1,0,11,4.9,11,11v17.6"/>
<path fill="#064E3B" d="M10,29.7H4.8c-0.3,0-0.6-0.3-0.6-0.6v-3.9c0-0.2,0.2-0.4,0.4-0.4h5.1c0.2,0,0.3,0.1,0.3,0.3L10,29.7h12.1"/>
<path fill="#047857" d="M22.1,11.1c0-3.7-2.9-6.6-5.9-6.6h-0.3c-3.1,0-6,2.9-6,6.6H22.1z"/>
<path fill="#064E3B" d="M22.1,29.7v-4.6c0-0.2,0.1-0.3,0.3-0.3h5.1c0.2,0,0.4,0.2,0.4,0.4v3.9c0,0.3-0.3,0.6-0.6,0.6H22.1"/>
<path fill="#047857" d="M22.1,15v4c0,3.7-2.9,6.6-6,6.6h-0.3c-3,0-5.9-2.8-6-6.5V15H22.1z"/>`;
const scale = 260 / 28.7;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500">
  <defs><radialGradient id="g" cx="0.2" cy="0.5" r="0.9"><stop offset="0" stop-color="#0B3B2A"/><stop offset="1" stop-color="#050B08"/></radialGradient></defs>
  <rect width="1024" height="500" fill="url(#g)"/>
  <g transform="translate(${100 - 4.2 * scale} ${120 - 1 * scale}) scale(${scale})">${MARK}</g>
  <text x="385" y="240" font-family="Helvetica, Arial, sans-serif" font-size="96" font-weight="700" fill="#F4F4F5">Jukeboxd</text>
  <text x="389" y="305" font-family="Helvetica, Arial, sans-serif" font-size="36" fill="#6EE7B7">Your music diary</text>
  <text x="389" y="355" font-family="Helvetica, Arial, sans-serif" font-size="26" fill="#A1A1AA">Log, rate and review what you listen to</text>
</svg>`;
await sharp(Buffer.from(svg), { density: 144 }).resize(1024, 500).png().toFile('docs/play-store/feature-graphic-1024x500.png');
console.log('done');
