// ─── DATA ───────────────────────────────────────────────────────────────────

const EXERCISES = [
  // Cat 1
  { id: 1,  cat: 1, name: 'Both Legs Straight', reps: '20 reps' },
  { id: 2,  cat: 1, name: 'Both Legs Bent',     reps: '20 reps' },
  { id: 3,  cat: 1, name: 'Single Leg Right',   reps: '20 reps' },
  // Cat 2
  { id: 4,  cat: 2, name: 'Abduction & Adduction (E-stim)', reps: null },
  { id: 5,  cat: 2, name: 'Flexion and Extension',          reps: null },
  { id: 6,  cat: 2, name: 'Push Knee',                      reps: null },
  { id: 7,  cat: 2, name: 'Leg Raises',                     reps: null },
  // Cat 3
  { id: 8,  cat: 3, name: 'MFR on Adductors', reps: null },
  // Cat 4
  { id: 9,  cat: 4, name: 'Extension of Back',              reps: null },
  { id: 10, cat: 4, name: 'Hands Weight Bearing + Reach Outs', reps: null },
  // Cat 5
  { id: 11, cat: 5, name: 'Cat & Camel Exercise',             reps: '20 reps' },
  { id: 12, cat: 5, name: 'Alt Hip & Knee Flexion-Extension', reps: '20 reps' },
  // Cat 6
  { id: 13, cat: 6, name: 'Hip Flexion Extension',  reps: null },
  { id: 14, cat: 6, name: 'Knee Flexion Extension', reps: null },
  { id: 15, cat: 6, name: 'Leg Raises',             reps: null },
  // Cat 7
  { id: 16, cat: 7, name: 'Weight Shifts',    reps: null },
  { id: 17, cat: 7, name: 'Upper Twists',     reps: null },
  { id: 18, cat: 7, name: 'Upper Bend TMR',   reps: null },
  { id: 19, cat: 7, name: 'Theratube Pull',   reps: null },
  // Cat 8
  { id: 20, cat: 8, name: 'Weight Shifts',                    reps: null },
  { id: 21, cat: 8, name: 'Side Walking',                     reps: null },
  { id: 22, cat: 8, name: 'Step Up and Down Front and Side',  reps: null },
  { id: 23, cat: 8, name: 'High Climbing',                    reps: null },
  // Cat 9
  { id: 24, cat: 9, name: 'Plantarflexion & Dorsiflexion', reps: '5x/day' },
  { id: 25, cat: 9, name: 'Inversion and Eversion',        reps: '5x/day' },
  // Cat 10
  { id: 26, cat: 10, name: 'Toe Gripping', reps: null },
];

const CATEGORIES = {
  1:  { name: 'Bridging',           color: '#c62828' },
  2:  { name: 'Reflexes Supine',    color: '#ad1457' },
  3:  { name: 'Release',            color: '#6a1a6a' },
  4:  { name: 'Prone',              color: '#4a148c' },
  5:  { name: 'All 4s',             color: '#1a237e' },
  6:  { name: 'Side-Lying (E-Stim)',color: '#0d47a1' },
  7:  { name: 'High Sitting',       color: '#006064' },
  8:  { name: 'Standing',           color: '#1b5e20' },
  9:  { name: 'Ankle',              color: '#e65100' },
  10: { name: 'High Sitting Toe',   color: '#bf360c' },
};

const HABITS = [
  { id: 'ice',      name: 'Ice Compression', freq: '4x/day' },
  { id: 'splint',   name: 'Wear Night Splint', freq: 'nightly' },
  { id: 'theratogs',name: 'Theratogs While Walking', freq: 'while walking' },
];

const PERIOD_START = '2026-07-06';
const PERIOD_END   = '2026-08-05';
const TOTAL_EX     = 26;
const STORAGE_KEY  = 'rehabtracker_v1';

// ─── STATE ──────────────────────────────────────────────────────────────────

let state = {}; // { "YYYY-MM-DD": { exercises: {}, habits: {}, restDay: false } }
let currentTab = 'today';
let detailDate = null;

// ─── HELPERS ────────────────────────────────────────────────────────────────

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function dateLabel(iso) {
  const [y,m,d] = iso.split('-').map(Number);
  const dt = new Date(y, m-1, d);
  return dt.toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' });
}

function shortLabel(iso) {
  const [y,m,d] = iso.split('-').map(Number);
  const dt = new Date(y, m-1, d);
  return dt.toLocaleDateString('en-US', { month:'short', day:'numeric' });
}

function inRange(iso) { return iso >= PERIOD_START && iso <= PERIOD_END; }

function addDays(iso, n) {
  const [y,m,d] = iso.split('-').map(Number);
  const dt = new Date(y, m-1, d+n);
  return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
}

function daysInRange() {
  const days = [];
  let cur = PERIOD_START;
  while (cur <= PERIOD_END) { days.push(cur); cur = addDays(cur, 1); }
  return days;
}

function daysLeft() {
  const t = today();
  if (t > PERIOD_END) return 0;
  if (t < PERIOD_START) return 31;
  let n = 0, cur = t;
  while (cur <= PERIOD_END) { n++; cur = addDays(cur, 1); }
  return n - 1; // days after today
}

function getDay(iso) {
  return state[iso] || { exercises: {}, habits: {}, restDay: false };
}

function doneCount(iso) {
  const d = getDay(iso);
  return Object.values(d.exercises).filter(Boolean).length;
}

function pctDone(iso) { return Math.round((doneCount(iso) / TOTAL_EX) * 100); }

function isPerfect(iso) { return doneCount(iso) === TOTAL_EX; }

function isRestDay(iso) { return getDay(iso).restDay === true; }

function calcStreak() {
  const t = today();
  const start = t < PERIOD_START ? null : (t > PERIOD_END ? PERIOD_END : t);
  if (!start) return 0;
  let streak = 0, cur = start;
  while (cur >= PERIOD_START) {
    const d = getDay(cur);
    if (d.restDay || doneCount(cur) > 0) {
      streak++;
      cur = addDays(cur, -1);
    } else {
      break;
    }
  }
  return streak;
}

function calcBestStreak() {
  let best = 0, cur = 0;
  for (const iso of daysInRange()) {
    if (iso > today()) break;
    const d = getDay(iso);
    if (d.restDay || doneCount(iso) > 0) { cur++; if (cur > best) best = cur; }
    else cur = 0;
  }
  return best;
}

function motivational(pct) {
  if (pct === 0) return 'The warrior wakes. Begin.';
  if (pct <= 25) return 'Good start. Keep moving.';
  if (pct <= 50) return 'Halfway there. Don\'t stop now.';
  if (pct <= 75) return 'More than half. Push through.';
  if (pct < 100) return 'Almost there. Finish what you started.';
  return 'PERFECT. You earned this day. 🔥';
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  try { state = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
  catch { state = {}; }
}

function ensureDay(iso) {
  if (!state[iso]) state[iso] = { exercises: {}, habits: {}, restDay: false };
}

function vibrate() { if (navigator.vibrate) navigator.vibrate(30); }

// ─── CELEBRATION ─────────────────────────────────────────────────────────────

function celebrate() {
  const overlay = document.getElementById('celebration-overlay');
  overlay.classList.add('show');
  // spawn particles
  const pWrap = overlay.querySelector('.gold-particles');
  pWrap.innerHTML = '';
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.left = Math.random() * 100 + '%';
    p.style.top = '-20px';
    p.style.animationDuration = (1.5 + Math.random() * 2) + 's';
    p.style.animationDelay = (Math.random() * 1) + 's';
    p.style.background = Math.random() > 0.5 ? '#ffd700' : '#ef5350';
    pWrap.appendChild(p);
  }
  setTimeout(() => overlay.classList.remove('show'), 2500);
}

// ─── RENDER TODAY ────────────────────────────────────────────────────────────

function renderToday(iso, isDetailView = false) {
  const container = isDetailView ? document.getElementById('view-day-detail') : document.getElementById('view-today');
  const t = today();
  const outsideRange = !inRange(iso);
  const isPeriodOver = t > PERIOD_END;
  const editable = inRange(iso) && iso <= t;
  const dayData = getDay(iso);
  const done = doneCount(iso);
  const pct = pctDone(iso);
  const streak = calcStreak();

  let html = '';

  if (!isDetailView) {
    // Header
    if (isPeriodOver) {
      // period complete — show summary
      renderPeriodComplete();
      return;
    }

    html += `<div class="today-header">
      <div class="today-date-block">
        <div class="today-date">
          ${dateLabel(iso)}
          ${streak > 0 ? `<span class="streak-badge">🔥 ${streak}</span>` : ''}
        </div>
        <div class="today-motivational" id="motivational-line">${motivational(pct)}</div>
      </div>
    </div>`;

    if (outsideRange) {
      html += `<div class="out-of-range-banner">
        <div style="font-size:18px;margin-bottom:8px;">📅</div>
        Tracking period: July 6 – August 5, 2026
      </div>`;
      container.innerHTML = html;
      return;
    }

    // Progress ring
    const circumference = 339.29;
    const fillOffset = circumference - (circumference * done / TOTAL_EX);
    html += `<div class="progress-ring-wrap">
      <div class="ring-container">
        <svg class="ring-svg" width="120" height="120" viewBox="0 0 120 120">
          <circle class="ring-bg" cx="60" cy="60" r="54"/>
          <circle class="ring-fill${done===TOTAL_EX?' perfect':''}" id="ring-fill" cx="60" cy="60" r="54"/>
        </svg>
        <div class="ring-text">
          <div class="ring-count" id="ring-count">${done}</div>
          <div class="ring-label">of ${TOTAL_EX} done</div>
        </div>
      </div>`;

    // Days remaining pill
    const left = daysLeft();
    if (iso === PERIOD_END) {
      html += `<div class="days-remaining-pill last-day">Last day!</div>`;
    } else if (left === 0) {
      html += `<div class="days-remaining-pill complete">Period complete</div>`;
    } else {
      html += `<div class="days-remaining-pill">${left} day${left===1?'':'s'} left</div>`;
    }

    html += `</div>`;

    // Final day banner
    if (iso === PERIOD_END) {
      html += `<div class="final-day-banner">⚔️ FINAL DAY. Leave nothing behind. ⚔️</div>`;
    }

    // Quote banner
    html += `<div class="quote-banner">"If my future healed self could speak to me right now, would he beg me to hold on just one more day?"</div>`;

  } else {
    // Day detail header
    html += `<div class="day-detail-header">
      <button class="back-btn" onclick="closeDetail()">← Back</button>
      <div class="day-detail-title">${dateLabel(iso)}</div>
      <div style="font-size:13px;color:var(--muted);font-weight:700;">${done}/${TOTAL_EX}</div>
    </div>`;

    const circumference = 339.29;
    html += `<div class="progress-ring-wrap">
      <div class="ring-container">
        <svg class="ring-svg" width="120" height="120" viewBox="0 0 120 120">
          <circle class="ring-bg" cx="60" cy="60" r="54"/>
          <circle class="ring-fill${done===TOTAL_EX?' perfect':''}" id="ring-fill-detail" cx="60" cy="60" r="54"/>
        </svg>
        <div class="ring-text">
          <div class="ring-count">${done}</div>
          <div class="ring-label">of ${TOTAL_EX} done</div>
        </div>
      </div>
    </div>`;
  }

  // Group exercises by category
  const groups = {};
  EXERCISES.forEach(ex => {
    if (!groups[ex.cat]) groups[ex.cat] = [];
    groups[ex.cat].push(ex);
  });

  Object.keys(groups).forEach(catId => {
    const cat = CATEGORIES[catId];
    const exList = groups[catId];
    html += `<div class="cat-group">
      <div class="cat-label" style="color:${cat.color}">${cat.name}</div>`;
    exList.forEach(ex => {
      const isDone = dayData.exercises[ex.id] === true;
      html += `<div class="exercise-card${isDone?' done':''}"
        style="border-left-color:${isDone ? 'var(--green)' : cat.color}"
        onclick="toggleExercise(${ex.id},'${iso}',${isDetailView})"
        data-exid="${ex.id}">
        <div class="check-circle">
          <span class="check-icon">✓</span>
        </div>
        <div>
          <div class="ex-name">${ex.name}</div>
          ${ex.reps ? `<div class="ex-reps">${ex.reps}</div>` : ''}
        </div>
      </div>`;
    });
    html += `</div>`;
  });

  // Rest day toggle
  html += `<div class="rest-day-section">
    <div class="rest-toggle${dayData.restDay?' active':''}" onclick="toggleRest('${iso}',${isDetailView})">
      <div class="rest-toggle-icon">🌙</div>
      <div class="rest-toggle-label">Rest Day</div>
      <div class="rest-toggle-status">${dayData.restDay ? 'Marked as rest' : 'Tap to mark'}</div>
    </div>
  </div>`;

  // Habits
  html += `<div class="habits-section" id="habits-section${isDetailView?'-detail':''}">
    <div class="habits-title">Daily Habits</div>`;
  HABITS.forEach(h => {
    const isDone = dayData.habits[h.id] === true;
    html += `<div class="habit-card${isDone?' done':''}" onclick="toggleHabit('${h.id}','${iso}',${isDetailView})">
      <div class="habit-check">${isDone?'✓':''}</div>
      <div class="habit-name">${h.name}</div>
      <div class="habit-freq">${h.freq}</div>
    </div>`;
  });
  html += `</div>`;

  container.innerHTML = html;

  // Animate ring
  requestAnimationFrame(() => {
    const ringId = isDetailView ? 'ring-fill-detail' : 'ring-fill';
    const ring = document.getElementById(ringId);
    if (ring) {
      const circumference = 339.29;
      const offset = circumference - (circumference * done / TOTAL_EX);
      ring.style.strokeDashoffset = offset;
    }
  });

  // Scroll to first unchecked
  if (!isDetailView) {
    setTimeout(() => {
      const firstUnchecked = container.querySelector('.exercise-card:not(.done)');
      if (firstUnchecked) firstUnchecked.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 400);
  }
}

function renderPeriodComplete() {
  const container = document.getElementById('view-today');
  const allDays = daysInRange();
  const totalDone = allDays.reduce((s, iso) => s + doneCount(iso), 0);
  const perfectCount = allDays.filter(isPerfect).length;
  const restCount = allDays.filter(isRestDay).length;
  const best = calcBestStreak();

  container.innerHTML = `<div class="period-complete-wrap">
    <div class="period-complete-title">🏆 31-Day Journey Complete</div>
    <div class="period-complete-sub">July 6 – August 5, 2026</div>
    <div class="stat-grid">
      <div class="stat-card"><div class="stat-num">${totalDone}</div><div class="stat-label">Total Exercises</div></div>
      <div class="stat-card"><div class="stat-num">⭐ ${perfectCount}</div><div class="stat-label">Perfect Days</div></div>
      <div class="stat-card"><div class="stat-num">🔥 ${best}</div><div class="stat-label">Best Streak</div></div>
      <div class="stat-card"><div class="stat-num">🌙 ${restCount}</div><div class="stat-label">Rest Days</div></div>
    </div>
    <div class="quote-banner" style="margin-top:16px;">"When it is over, you will not remember the pain. You will remember that you did not give up."</div>
  </div>`;
}

// ─── TOGGLE ACTIONS ───────────────────────────────────────────────────────────

function toggleExercise(exId, iso, isDetail) {
  vibrate();
  ensureDay(iso);
  const prev = state[iso].exercises[exId] === true;
  state[iso].exercises[exId] = !prev;
  saveState();

  const done = doneCount(iso);
  const wasPerfect = !prev && done === TOTAL_EX;

  // DOM update without full re-render
  const selector = `[data-exid="${exId}"]`;
  const cards = isDetail
    ? document.querySelectorAll(`#view-day-detail ${selector}`)
    : document.querySelectorAll(`#view-today ${selector}`);

  const cat = CATEGORIES[EXERCISES.find(e => e.id === exId).cat];
  cards.forEach(card => {
    if (!prev) {
      card.classList.add('done');
      card.style.borderLeftColor = 'var(--green)';
    } else {
      card.classList.remove('done');
      card.style.borderLeftColor = cat.color;
    }
  });

  // Update ring + motivational
  updateRing(iso, isDetail);
  if (!isDetail) {
    const motivEl = document.getElementById('motivational-line');
    if (motivEl) motivEl.textContent = motivational(Math.round((done / TOTAL_EX) * 100));
  }

  if (wasPerfect) celebrate();
}

function toggleHabit(habitId, iso, isDetail) {
  vibrate();
  ensureDay(iso);
  const prev = state[iso].habits[habitId] === true;
  state[iso].habits[habitId] = !prev;
  saveState();

  // DOM: refresh habits section
  const dayData = getDay(iso);
  const sectionId = `habits-section${isDetail ? '-detail' : ''}`;
  const section = document.getElementById(sectionId);
  if (!section) return;

  HABITS.forEach(h => {
    const cards = section.querySelectorAll('.habit-card');
    cards.forEach(card => {
      const nameEl = card.querySelector('.habit-name');
      if (nameEl && nameEl.textContent === h.name) {
        const done = dayData.habits[h.id] === true;
        card.classList.toggle('done', done);
        const chk = card.querySelector('.habit-check');
        if (chk) chk.textContent = done ? '✓' : '';
      }
    });
  });

  const allHabitsDone = HABITS.every(h => dayData.habits[h.id] === true);
  if (allHabitsDone) {
    section.classList.add('pulse-gold');
    setTimeout(() => section.classList.remove('pulse-gold'), 1500);
  }
}

function toggleRest(iso, isDetail) {
  vibrate();
  ensureDay(iso);
  state[iso].restDay = !state[iso].restDay;
  saveState();

  // Surgical DOM update — avoid full re-render which flashes and detaches handles
  const scope = isDetail ? '#view-day-detail' : '#view-today';
  const toggle = document.querySelector(`${scope} .rest-toggle`);
  if (toggle) {
    const isRest = state[iso].restDay;
    toggle.classList.toggle('active', isRest);
    const statusEl = toggle.querySelector('.rest-toggle-status');
    if (statusEl) statusEl.textContent = isRest ? 'Marked as rest' : 'Tap to mark';
  }
}

function updateRing(iso, isDetail) {
  const done = doneCount(iso);
  const circumference = 339.29;
  const offset = circumference - (circumference * done / TOTAL_EX);
  const ringId = isDetail ? 'ring-fill-detail' : 'ring-fill';
  const ring = document.getElementById(ringId);
  if (ring) {
    ring.style.strokeDashoffset = offset;
    if (done === TOTAL_EX) ring.classList.add('perfect');
    else ring.classList.remove('perfect');
  }
  const countEl = document.getElementById('ring-count');
  if (countEl && !isDetail) countEl.textContent = done;
}

// ─── CALENDAR ────────────────────────────────────────────────────────────────

function renderCalendar() {
  const view = document.getElementById('view-calendar');
  const t = today();

  // Build the full calendar grid for July + August 2026
  // Jul 2026 starts on Wednesday (day 3, 0=Sun)
  // Show from Sun Jul 5 to fill the grid through Aug 5

  let html = `<div class="cal-header">
    <div style="font-size:20px;font-weight:900;">Calendar</div>
    <div class="cal-month-label">July / August 2026</div>
  </div>
  <div class="cal-weekday-row">
    ${['S','M','T','W','T','F','S'].map(d=>`<div class="cal-weekday">${d}</div>`).join('')}
  </div>
  <div class="cal-grid">`;

  // July 1 = Wednesday (index 3), so we pad 3 cells
  // Actually: July 6 is Sunday (index 0) — let me compute
  // July 6, 2026: Date(2026, 6, 6).getDay() = ?
  // Jan 1 2026 = Thursday.
  // Jul 6 2026: days from Jan 1 = 31+28+31+30+31+30+6-1 = 186 days, 186%7 = 186-26*7=186-182=4 → Thursday+4=Sunday.
  // So July 6 is a Sunday = day 0. Perfect — starts on Sunday, no padding needed at start.
  // End: Aug 5 = Jul 6 + 30 days. 30%7 = 2, Sunday+2 = Tuesday.
  // After Aug 5 (Tue), we need 5 more cells to complete the week (Wed-Sun).

  const startDow = 0; // July 6 is Sunday
  // no leading empty cells

  // Generate cells from July 6 to Aug 5 (31 days), then 5 trailing
  const allDays = daysInRange(); // 31 days

  allDays.forEach(iso => {
    const done = doneCount(iso);
    const rest = isRestDay(iso);
    const isFuture = iso > t;
    const isToday = iso === t;
    let cls = 'cal-day';
    let icon = '';

    if (isFuture) {
      cls += ' future no-data';
    } else if (rest) {
      cls += ' rest';
      icon = '<div class="day-icon">🌙</div>';
    } else if (done === 0) {
      cls += ' no-data';
    } else if (done === TOTAL_EX) {
      cls += ' pct-full';
      icon = '<div class="day-icon">⭐</div>';
    } else {
      const pct = Math.round((done / TOTAL_EX) * 100);
      if (pct < 50) cls += ' pct-low';
      else if (pct < 75) cls += ' pct-mid';
      else cls += ' pct-high';
    }

    if (isToday) cls += ' today';

    const [,m,d] = iso.split('-');
    const label = parseInt(d);
    const monthLabel = m === '07' ? '' : `<div style="font-size:8px;color:inherit;opacity:0.7">Aug</div>`;

    html += `<div class="${cls}" onclick="openDayDetail('${iso}')" data-iso="${iso}">
      ${monthLabel}
      <div class="day-num">${label}</div>
      ${icon}
    </div>`;
  });

  // trailing cells
  const endDow = 2; // Aug 5 is Tuesday
  const trailingCount = 6 - endDow; // 4 cells: Wed Thu Fri Sat
  for (let i = 0; i < trailingCount; i++) {
    html += `<div class="cal-day outside"></div>`;
  }

  html += `</div>`;
  view.innerHTML = html;
}

function openDayDetail(iso) {
  if (!inRange(iso)) return;
  detailDate = iso;
  renderToday(iso, true);
  showView('day-detail');
}

function closeDetail() {
  detailDate = null;
  showView('calendar');
  renderCalendar();
}

// ─── STATS ────────────────────────────────────────────────────────────────────

function renderStats() {
  const view = document.getElementById('view-stats');
  const t = today();
  const allDays = daysInRange();
  const pastDays = allDays.filter(iso => iso <= t);

  const totalDone = pastDays.reduce((s, iso) => s + doneCount(iso), 0);
  const perfectCount = pastDays.filter(isPerfect).length;
  const restCount = pastDays.filter(isRestDay).length;
  const streak = calcStreak();
  const bestStreak = calcBestStreak();

  const left = daysLeft();
  const isPeriodOver = t > PERIOD_END;

  let html = `<div class="stats-header"><div class="stats-title">Streaks & Stats</div></div>`;

  // Days countdown
  if (isPeriodOver) {
    html += `<div class="days-countdown"><div class="countdown-num" style="color:var(--gold)">✓</div><div class="countdown-label">Period Complete</div></div>`;
  } else {
    html += `<div class="days-countdown">
      <div class="countdown-num">${left}</div>
      <div class="countdown-label">Days Remaining</div>
    </div>`;
  }

  // Stat cards
  html += `<div class="stat-grid">
    <div class="stat-card"><div class="stat-num">🔥 ${streak}</div><div class="stat-label">Current Streak</div></div>
    <div class="stat-card"><div class="stat-num">🔥 ${bestStreak}</div><div class="stat-label">Best Streak</div></div>
    <div class="stat-card"><div class="stat-num">⭐ ${perfectCount}</div><div class="stat-label">Perfect Days</div></div>
    <div class="stat-card"><div class="stat-num">🌙 ${restCount}</div><div class="stat-label">Rest Days</div></div>
    <div class="stat-card" style="grid-column:1/-1"><div class="stat-num">${totalDone}</div><div class="stat-label">Total Exercises Done</div></div>
  </div>`;

  // Category bars
  html += `<div class="section-title">Category Completion</div>`;
  Object.keys(CATEGORIES).forEach(catId => {
    const cat = CATEGORIES[catId];
    const catExes = EXERCISES.filter(e => e.cat == catId);
    const possible = catExes.length * pastDays.length;
    if (possible === 0) { return; }
    let catDone = 0;
    pastDays.forEach(iso => {
      const d = getDay(iso);
      catExes.forEach(ex => { if (d.exercises[ex.id]) catDone++; });
    });
    const pct = possible > 0 ? Math.round((catDone / possible) * 100) : 0;
    html += `<div class="cat-bar-row">
      <div class="cat-bar-name">${cat.name}</div>
      <div class="cat-bar-track"><div class="cat-bar-fill" style="width:${pct}%;background:${cat.color}"></div></div>
      <div class="cat-bar-pct">${pct}%</div>
    </div>`;
  });

  // Weekly bars
  const weeks = [
    { label: 'Week 1', start: '2026-07-06', end: '2026-07-12' },
    { label: 'Week 2', start: '2026-07-13', end: '2026-07-19' },
    { label: 'Week 3', start: '2026-07-20', end: '2026-07-26' },
    { label: 'Week 4', start: '2026-07-27', end: '2026-08-02' },
    { label: 'Week 5', start: '2026-08-03', end: '2026-08-05' },
  ];

  html += `<div class="section-title" style="margin-top:16px;">Weekly Summary</div><div class="week-section">`;
  weeks.forEach(w => {
    let wDays = [], cur = w.start;
    while (cur <= w.end) { wDays.push(cur); cur = addDays(cur, 1); }
    const possible = wDays.filter(iso => iso <= t).length * TOTAL_EX;
    const done = wDays.filter(iso => iso <= t).reduce((s, iso) => s + doneCount(iso), 0);
    const pct = possible > 0 ? Math.round((done / possible) * 100) : 0;
    const wLabel = `${shortLabel(w.start)}–${shortLabel(w.end)}`;
    html += `<div class="week-row">
      <div class="week-label"><span>${w.label} (${wLabel})</span><span>${done}/${possible} ex</span></div>
      <div class="week-bar-track">
        <div class="week-bar-fill" style="width:${pct}%">
          ${pct > 8 ? `<span class="week-bar-val">${pct}%</span>` : ''}
        </div>
      </div>
    </div>`;
  });
  html += `</div>`;

  view.innerHTML = html;
}

// ─── MOTIVATIONAL WALL ───────────────────────────────────────────────────────

const QUOTES = [
  "If my future healed self could speak to me right now, would he beg me to hold on just one more day?",
  "The pain you feel today is the strength you will carry for the rest of your life.",
  "Every rep was a choice. Every day was a battle won.",
  "You did not just recover. You rebuilt yourself from the ground up.",
  "Exhaustion is not a reason to stop. It is proof you showed up.",
  "The body heals in silence. The warrior heals in reps.",
  "One more day. One more rep. One more reason to never quit.",
  "When it is over, you will not remember the pain. You will remember that you did not give up.",
];

function renderWall() {
  const view = document.getElementById('view-wall');
  let html = `<div class="wall-header">Warrior Wall</div>`;
  QUOTES.forEach((q, i) => {
    html += `<div class="wall-card">
      <div class="wall-quote">${q}</div>
      <div class="wall-num">— ${String(i+1).padStart(2,'0')} / 08</div>
    </div>`;
  });
  view.innerHTML = html;
}

// ─── NAVIGATION ──────────────────────────────────────────────────────────────

function showView(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  const target = document.getElementById(`view-${name}`);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const navBtn = document.querySelector(`[data-tab="${name}"]`);
  if (navBtn) navBtn.classList.add('active');

  if (name !== 'day-detail') {
    sessionStorage.setItem('rehabtracker_tab', name);
  }
}

function switchTab(name) {
  currentTab = name;
  showView(name);

  if (name === 'today') renderToday(today(), false);
  else if (name === 'calendar') renderCalendar();
  else if (name === 'stats') renderStats();
  else if (name === 'wall') renderWall();
}

// ─── INIT ─────────────────────────────────────────────────────────────────────

function init() {
  loadState();

  // Restore last tab
  const savedTab = sessionStorage.getItem('rehabtracker_tab') || 'today';

  switchTab(savedTab);

  // Nav buttons
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Celebration overlay click dismiss
  document.getElementById('celebration-overlay').addEventListener('click', function() {
    this.classList.remove('show');
  });

  // Service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

document.addEventListener('DOMContentLoaded', init);
// exercise data
// localStorage
// progress ring
// calendar view
// streak logic
// stats screen
// habits
// motivation wall
// celebration animation
// rest day
// polish
// period logic
// QA pass
// v1.0
