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
  // Face of the bronze book monument at the entrance of Jabal Al-Qarah.
  'qarah-book-sign': {
    w: 1024, h: 896,
    html: `<div style="width:1024px;height:896px;background:#8A5A2B;padding:28px;font-family:P;direction:rtl">
      <div style="width:100%;height:100%;border:10px solid #D8B04A;outline:3px solid #B98E3F;outline-offset:-26px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px">
        <div style="font-size:92px;font-weight:700;color:#F3DFA8;line-height:1.2">جبل القارة</div>
        <div style="font-size:178px;font-weight:700;color:#E9C46A;line-height:1.15">أرض</div>
        <div style="font-size:178px;font-weight:700;color:#E9C46A;line-height:1.15">الحضارات</div>
        <div style="font-size:54px;font-weight:700;color:#F3DFA8;line-height:1.4;margin-top:6px">الأحساء · موقع تراث عالمي</div>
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
