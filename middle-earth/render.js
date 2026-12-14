// Renders the map to PNG images with Playwright:
//   node middle-earth/render.js [output-folder]
// Writes two-towers-lands.png and all-middle-earth.png at twice screen resolution.
// Needs the network for the Google Fonts the page uses.
const path = require('path');
const { chromium } = require('playwright');

const out = path.resolve(process.argv[2] || path.join(__dirname, 'renders'));
const page = 'file://' + path.join(__dirname, 'two-towers.html');
const shots = [
  { file: 'two-towers-lands.png', mode: 'tt', width: 1600, height: 1100 },
  { file: 'all-middle-earth.png', mode: 'full', width: 1600, height: 1366 },
];

(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  for (const s of shots) {
    const tab = await browser.newPage({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: 2 });
    tab.on('pageerror', e => console.error(s.file, e.message));
    await tab.goto(`${page}?poster=${s.mode}`);
    await tab.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 60000 });
    await tab.waitForTimeout(1000);
    await tab.screenshot({ path: path.join(out, s.file) });
    console.log('wrote', path.join(out, s.file));
    await tab.close();
  }
  await browser.close();
})();
