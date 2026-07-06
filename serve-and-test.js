const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = __dirname;
const PORT = 8080;

const MIME = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

const server = http.createServer((req, res) => {
  let urlPath = req.url.split('?')[0];
  if (urlPath === '/') urlPath = '/index.html';
  const filePath = path.join(ROOT, urlPath);
  const ext = path.extname(filePath);
  try {
    const data = fs.readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/plain' });
    res.end(data);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
});

server.listen(PORT, '127.0.0.1', async () => {
  console.log(`Server: http://localhost:${PORT}`);
  const SHOTS = path.join(ROOT, 'screenshots');
  if (!fs.existsSync(SHOTS)) fs.mkdirSync(SHOTS);

  const browser = await chromium.launch({ headless: false, args: [`--window-size=430,932`] });
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();
  const BASE = `http://localhost:${PORT}`;
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  console.log('\n=== RehabTracker Test Suite ===\n');

  // ── 1. Load ──────────────────────────────────────────────
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  const todayActive = await page.$('#view-today.active');
  console.log('✅ Today tab loads as default:', !!todayActive);

  const dateText = await page.$eval('.today-date', el => el.textContent.trim()).catch(() => '');
  console.log('✅ Date displayed:', dateText.substring(0, 60));

  const ringCount = await page.$eval('#ring-count', el => el.textContent).catch(() => null);
  console.log('✅ Progress ring:', ringCount, '/ 26');

  const motiv = await page.$eval('#motivational-line', el => el.textContent).catch(() => '');
  console.log('✅ Motivational:', motiv);

  const exCards = await page.$$('.exercise-card');
  console.log(`✅ Exercise cards: ${exCards.length} (expect 26) ${exCards.length===26?'':'❌'}`);

  const catLabels = await page.$$('.cat-label');
  console.log(`✅ Categories: ${catLabels.length} (expect 10) ${catLabels.length===10?'':'❌'}`);

  const pill = await page.$('.days-remaining-pill');
  console.log('✅ Days remaining pill:', !!pill);

  await page.screenshot({ path: path.join(SHOTS, '01-today-load.png') });
  console.log('📸 01-today-load.png');

  // ── 2. Toggle exercise ────────────────────────────────────
  const firstCard = exCards[0];
  await firstCard.click();
  await page.waitForTimeout(400);
  const ex1Done = await firstCard.evaluate(el => el.classList.contains('done'));
  console.log('\n✅ Toggle ex #1 → done:', ex1Done);
  const ringAfter = await page.$eval('#ring-count', el => el.textContent).catch(() => '');
  console.log('✅ Ring updated to:', ringAfter, '(expect 1)');
  await page.screenshot({ path: path.join(SHOTS, '02-ex-toggled.png') });
  console.log('📸 02-ex-toggled.png');

  // ── 3. Scroll + habits ────────────────────────────────────
  await page.evaluate(() => document.querySelector('#view-today').scrollTo({ top: 9999, behavior: 'smooth' }));
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(SHOTS, '03-habits-area.png') });
  console.log('📸 03-habits-area.png');

  const habits = await page.$$('.habit-card');
  console.log(`\n✅ Habit cards: ${habits.length} (expect 3) ${habits.length===3?'':'❌'}`);

  await habits[0].click();
  await page.waitForTimeout(300);
  const h1Done = await habits[0].evaluate(el => el.classList.contains('done'));
  console.log('✅ Habit #1 toggled → done:', h1Done);

  // Toggle all 3 habits (gold pulse test)
  await habits[1].click(); await page.waitForTimeout(200);
  await habits[2].click(); await page.waitForTimeout(400);
  const habitsSection = await page.$('#habits-section');
  const hadGold = await habitsSection.evaluate(el => el.style.borderColor || window.getComputedStyle(el).borderColor);
  console.log('✅ Habits section border color after all done:', hadGold);
  await page.screenshot({ path: path.join(SHOTS, '04-habits-done.png') });
  console.log('📸 04-habits-done.png');

  // ── 4. Rest day toggle ────────────────────────────────────
  const restBtn = await page.$('.rest-toggle');
  if (restBtn) {
    await restBtn.scrollIntoViewIfNeeded();
    await restBtn.click();
    await page.waitForTimeout(300);
    // Re-acquire after click (DOM may update)
    const restBtn2 = await page.$('.rest-toggle');
    const restActive = restBtn2 ? await restBtn2.evaluate(el => el.classList.contains('active')) : false;
    console.log('\n✅ Rest day toggle → active:', restActive);
    if (restBtn2) { await restBtn2.click(); await page.waitForTimeout(200); } // un-toggle
  }

  // ── 5. Calendar ───────────────────────────────────────────
  await page.click('[data-tab="calendar"]');
  await page.waitForTimeout(600);
  const calActive = await page.$('#view-calendar.active');
  console.log('\n✅ Calendar tab active:', !!calActive);

  const calDays = await page.$$('.cal-day:not(.outside)');
  console.log(`✅ Calendar cells (in-range): ${calDays.length} (expect 31) ${calDays.length===31?'':'❌'}`);

  const todayCell = await page.$('.cal-day.today');
  console.log('✅ Today cell highlighted:', !!todayCell);

  // Check that toggled exercise shows colour
  const doneCell = await page.$('.cal-day.pct-low, .cal-day.pct-mid, .cal-day.pct-high, .cal-day.pct-full');
  console.log('✅ Completed-day colour present:', !!doneCell);

  await page.screenshot({ path: path.join(SHOTS, '05-calendar.png') });
  console.log('📸 05-calendar.png');

  // ── 6. Day detail ─────────────────────────────────────────
  if (todayCell) {
    await todayCell.click();
    await page.waitForTimeout(600);
    const detailActive = await page.$('#view-day-detail.active');
    console.log('\n✅ Day detail view opens:', !!detailActive);

    const detailEx = await page.$$('#view-day-detail .exercise-card');
    console.log(`✅ Detail exercise cards: ${detailEx.length} (expect 26)`);
    await page.screenshot({ path: path.join(SHOTS, '06-day-detail.png') });
    console.log('📸 06-day-detail.png');

    await page.click('.back-btn');
    await page.waitForTimeout(400);
    const backOk = await page.$('#view-calendar.active');
    console.log('✅ Back → calendar:', !!backOk);
  }

  // ── 7. Stats ──────────────────────────────────────────────
  await page.click('[data-tab="stats"]');
  await page.waitForTimeout(600);
  const statsActive = await page.$('#view-stats.active');
  console.log('\n✅ Stats tab active:', !!statsActive);

  const countdown = await page.$eval('.countdown-num', el => el.textContent).catch(() => '');
  console.log('✅ Days countdown:', countdown);

  const catBarRows = await page.$$('.cat-bar-row');
  console.log(`✅ Category bars: ${catBarRows.length} (expect 10)`);

  const weekRows = await page.$$('.week-row');
  console.log(`✅ Week bars: ${weekRows.length} (expect 5)`);

  await page.screenshot({ path: path.join(SHOTS, '07-stats.png') });
  console.log('📸 07-stats.png');

  // Scroll stats
  await page.evaluate(() => document.querySelector('#view-stats').scrollTo({ top: 9999 }));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SHOTS, '08-stats-scrolled.png') });
  console.log('📸 08-stats-scrolled.png');

  // ── 8. Motivational Wall ──────────────────────────────────
  await page.click('[data-tab="wall"]');
  await page.waitForTimeout(500);
  const wallActive = await page.$('#view-wall.active');
  console.log('\n✅ Wall tab active:', !!wallActive);

  const wallCards = await page.$$('.wall-card');
  console.log(`✅ Wall cards: ${wallCards.length} (expect 8) ${wallCards.length===8?'':'❌'}`);
  await page.screenshot({ path: path.join(SHOTS, '09-wall.png') });
  console.log('📸 09-wall.png');

  await page.evaluate(() => document.querySelector('#view-wall').scrollTo({ top: 9999 }));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SHOTS, '10-wall-bottom.png') });
  console.log('📸 10-wall-bottom.png');

  // ── 9. JS Error report ───────────────────────────────────
  console.log('\n=== Console Errors ===');
  if (errors.length === 0) {
    console.log('✅ Zero JS errors');
  } else {
    errors.forEach(e => console.log('❌', e));
  }

  console.log('\n=== All tests done ===');
  console.log('Browser stays open — close it when done reviewing.');
  // Don't close — leave it open for the user
});
