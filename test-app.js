const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const SHOTS_DIR = path.join(__dirname, 'screenshots');
if (!fs.existsSync(SHOTS_DIR)) fs.mkdirSync(SHOTS_DIR);

(async () => {
  const browser = await chromium.launch({ headless: false, args: ['--window-size=390,844'] });
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X)'
  });
  const page = await ctx.newPage();

  const BASE = 'http://localhost:8080';
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  console.log('\n=== RehabTracker Test Suite ===\n');

  // 1. Load app
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);

  // Check Today tab loaded
  const todayActive = await page.$('.view#view-today.active');
  console.log('✅ Today tab loads as default:', !!todayActive);

  // Check date is displayed
  const dateText = await page.$eval('.today-date', el => el.textContent.trim()).catch(() => '');
  console.log('✅ Date displayed:', dateText.substring(0, 50));

  // Check progress ring
  const ringCount = await page.$eval('#ring-count', el => el.textContent).catch(() => null);
  console.log('✅ Progress ring count:', ringCount, '/ 26');

  // Check motivational line
  const motiv = await page.$eval('#motivational-line', el => el.textContent).catch(() => '');
  console.log('✅ Motivational line:', motiv);

  // Check exercises render (should have 26 cards)
  const exCards = await page.$$('.exercise-card');
  console.log('✅ Exercise cards rendered:', exCards.length, '(expected 26)');

  // Check categories render
  const catLabels = await page.$$('.cat-label');
  console.log('✅ Category groups rendered:', catLabels.length, '(expected 10)');

  // Check quote banner
  const quote = await page.$('.quote-banner');
  console.log('✅ Quote banner present:', !!quote);

  // Check days remaining pill
  const pill = await page.$('.days-remaining-pill');
  console.log('✅ Days remaining pill present:', !!pill);

  // Screenshot: Today tab
  await page.screenshot({ path: path.join(SHOTS_DIR, '01-today.png'), fullPage: false });
  console.log('📸 Screenshot: 01-today.png');

  // 2. Toggle first exercise
  const firstCard = await page.$('.exercise-card');
  await firstCard.click();
  await page.waitForTimeout(400);
  const isDone = await firstCard.evaluate(el => el.classList.contains('done'));
  console.log('\n✅ Toggle exercise → done:', isDone);

  const ringAfter = await page.$eval('#ring-count', el => el.textContent).catch(() => '');
  console.log('✅ Ring updated to:', ringAfter);

  await page.screenshot({ path: path.join(SHOTS_DIR, '02-exercise-toggled.png') });
  console.log('📸 Screenshot: 02-exercise-toggled.png');

  // 3. Scroll down to habits
  await page.evaluate(() => {
    document.querySelector('.habits-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(SHOTS_DIR, '03-habits.png') });
  console.log('📸 Screenshot: 03-habits.png');

  // Toggle first habit
  const firstHabit = await page.$('.habit-card');
  await firstHabit.click();
  await page.waitForTimeout(300);
  const habitDone = await firstHabit.evaluate(el => el.classList.contains('done'));
  console.log('✅ Toggle habit → done:', habitDone);

  // 4. Navigate to Calendar
  await page.click('[data-tab="calendar"]');
  await page.waitForTimeout(500);
  const calView = await page.$('#view-calendar.active');
  console.log('\n✅ Calendar tab active:', !!calView);

  const calDays = await page.$$('.cal-day:not(.outside)');
  console.log('✅ Calendar day cells:', calDays.length, '(expected 31)');

  const todayCell = await page.$('.cal-day.today');
  console.log('✅ Today cell highlighted:', !!todayCell);

  await page.screenshot({ path: path.join(SHOTS_DIR, '04-calendar.png') });
  console.log('📸 Screenshot: 04-calendar.png');

  // 5. Tap a calendar day (today's cell)
  if (todayCell) {
    await todayCell.click();
    await page.waitForTimeout(500);
    const detailView = await page.$('#view-day-detail.active');
    console.log('✅ Day detail opens on tap:', !!detailView);
    await page.screenshot({ path: path.join(SHOTS_DIR, '05-day-detail.png') });
    console.log('📸 Screenshot: 05-day-detail.png');

    // Back button
    await page.click('.back-btn');
    await page.waitForTimeout(400);
    const backToCalendar = await page.$('#view-calendar.active');
    console.log('✅ Back button returns to calendar:', !!backToCalendar);
  }

  // 6. Stats tab
  await page.click('[data-tab="stats"]');
  await page.waitForTimeout(500);
  const statsView = await page.$('#view-stats.active');
  console.log('\n✅ Stats tab active:', !!statsView);

  const countdown = await page.$('.days-countdown');
  console.log('✅ Days countdown present:', !!countdown);

  const daysNum = await page.$eval('.countdown-num', el => el.textContent).catch(() => '');
  console.log('✅ Days remaining:', daysNum);

  const catBars = await page.$$('.cat-bar-row');
  console.log('✅ Category bars:', catBars.length, '(expected 10)');

  const weekBars = await page.$$('.week-row');
  console.log('✅ Week bars:', weekBars.length, '(expected 5)');

  await page.screenshot({ path: path.join(SHOTS_DIR, '06-stats.png') });
  console.log('📸 Screenshot: 06-stats.png');

  // 7. Motivational Wall
  await page.click('[data-tab="wall"]');
  await page.waitForTimeout(400);
  const wallView = await page.$('#view-wall.active');
  console.log('\n✅ Wall tab active:', !!wallView);

  const wallCards = await page.$$('.wall-card');
  console.log('✅ Wall cards:', wallCards.length, '(expected 8)');

  await page.screenshot({ path: path.join(SHOTS_DIR, '07-wall.png') });
  console.log('📸 Screenshot: 07-wall.png');

  // 8. Scroll wall
  await page.evaluate(() => document.querySelector('.view.active').scrollTo({ top: 1000, behavior: 'smooth' }));
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(SHOTS_DIR, '08-wall-scrolled.png') });
  console.log('📸 Screenshot: 08-wall-scrolled.png');

  // 9. Back to Today, test rest day toggle
  await page.click('[data-tab="today"]');
  await page.waitForTimeout(400);
  const restToggle = await page.$('.rest-toggle');
  await restToggle.click();
  await page.waitForTimeout(300);
  const restActive = await restToggle.evaluate(el => el.classList.contains('active'));
  console.log('\n✅ Rest day toggle works:', restActive);
  // Un-toggle
  await restToggle.click();
  await page.waitForTimeout(200);

  // 10. Report errors
  console.log('\n=== Console Errors ===');
  if (errors.length === 0) {
    console.log('✅ No JS errors detected');
  } else {
    errors.forEach(e => console.log('❌ Error:', e));
  }

  console.log('\n=== Test Complete ===');
  console.log(`Screenshots saved to: ${SHOTS_DIR}`);

  // Keep browser open for user to interact
  // await browser.close();
})();
