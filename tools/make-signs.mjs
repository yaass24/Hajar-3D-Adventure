// Renders sign textures with the game's Arabic font (IBM Plex Sans Arabic) to PNG.
// Usage: node tools/make-signs.mjs <outDir>
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';

const out = path.resolve(process.argv[2] ?? 'shots');
fs.mkdirSync(out, { recursive: true });
const fontDir = path.resolve('node_modules/@expo-google-fonts/ibm-plex-sans-arabic');
const font = (w) => {
  const hit = fs.readdirSync(fontDir, { recursive: true }).find(f => String(f).endsWith(`IBMPlexSansArabic_${w}.ttf`));
  return 'data:font/ttf;base64,' + fs.readFileSync(path.join(fontDir, String(hit))).toString('base64');
};
const css = `@font-face{font-family:P;font-weight:700;src:url(${font('700Bold')})}
*{margin:0;box-sizing:border-box}body{background:transparent}`;

const signs = {
  // Open-book monument at the entrance of Jabal Al-Qarah, after the real "Land of Civilizations" book.
  'qarah-book-sign': {
    w: 1600, h: 1000,
    html: `<div style="width:1600px;height:1000px;background:linear-gradient(135deg,#8C6A35,#7A5A2C 55%,#6E5027);display:flex;font-family:P">
      <div style="flex:1;position:relative;border-left:6px solid #4F3A1C">
        <div style="position:absolute;right:70px;top:250px;text-align:right;direction:rtl">
          <div style="font-size:120px;font-weight:700;color:#E2B84A;line-height:1.1">أرض الحضارات</div>
          <div style="font-size:64px;font-weight:700;color:#E2B84A;direction:ltr;text-align:right;letter-spacing:1px">Land of Civilizations</div>
        </div>
        <div style="position:absolute;left:60px;bottom:60px;width:190px;height:190px;border-radius:50%;border:12px solid #E2B84A;display:flex;align-items:center;justify-content:center">
          <div style="width:70px;height:70px;border-radius:50%;border:12px solid #E2B84A"></div></div>
      </div>
      <div style="flex:1;position:relative;border-right:6px solid #4F3A1C">
        <div style="position:absolute;left:180px;top:150px;width:440px;height:440px;background:#E9BE3C;overflow:hidden">
          <svg width="440" height="440" viewBox="0 0 380 300" style="position:absolute;left:0;top:80px" fill="#2B2214"><g transform="translate(70,0)"><ellipse cx="0" cy="62" rx="22" ry="26"/><path d="M-26 92 Q0 80 26 92 L34 250 Q0 262 -34 250 Z"/></g><g transform="translate(150,0)"><ellipse cx="0" cy="62" rx="22" ry="26"/><path d="M-26 92 Q0 80 26 92 L34 250 Q0 262 -34 250 Z"/></g><g transform="translate(230,0)"><ellipse cx="0" cy="62" rx="22" ry="26"/><path d="M-26 92 Q0 80 26 92 L34 250 Q0 262 -34 250 Z"/></g><g transform="translate(310,0)"><ellipse cx="0" cy="62" rx="22" ry="26"/><path d="M-26 92 Q0 80 26 92 L34 250 Q0 262 -34 250 Z"/></g><path d="M300 40 q30 -40 60 -10 M300 40 q20 -50 -10 -50 M300 40 q50 -10 70 20" stroke="#2B2214" stroke-width="10" fill="none"/></svg>
        </div>
        <div style="position:absolute;left:180px;top:620px;width:440px;text-align:center">
          <div style="font-size:84px;font-weight:700;color:#E2B84A;line-height:1.15;direction:rtl">أرض الحضارات</div>
          <div style="font-size:46px;font-weight:700;color:#E2B84A">Land of Civilizations</div>
        </div>
      </div></div>`,
  },
};

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
for (const [name, s] of Object.entries(signs)) {
  await page.setViewport({ width: s.w, height: s.h, deviceScaleFactor: 1 });
  await page.setContent(`<style>${css}</style>${s.html}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(out, `${name}.png`) });
  console.log('sign', name);
}
await browser.close();
