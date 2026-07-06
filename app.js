// State variables
let selectedYear = new Date().getFullYear();
let selectedMonth = new Date().getMonth() + 1; // 1-indexed
let selectedDay = new Date().getDate(); // Solar day
let alarms = [];
let activeTriggeredAlarm = null;
let highlightRitualDays = false;

// Audio context state
let audioCtx = null;
let currentOscillators = [];
let alarmAudioActive = false;
let lastTriggeredMinute = '';

// DOM Elements
const monthSelect = document.getElementById('month-select');
const yearSelect = document.getElementById('year-select');
const prevMonthBtn = document.getElementById('prev-month');
const nextMonthBtn = document.getElementById('next-month');
const todayBtn = document.getElementById('today-btn');
const calendarDaysGrid = document.getElementById('calendar-days');

// Detail card elements
const detailLunarDay = document.getElementById('detail-lunar-day');
const detailLunarMonth = document.getElementById('detail-lunar-month');
const detailMoonPhase = document.getElementById('detail-moon-phase');
const detailSolarDate = document.getElementById('detail-solar-date');
const canchiDay = document.getElementById('canchi-day');
const canchiMonth = document.getElementById('canchi-month');
const canchiYear = document.getElementById('canchi-year');
const auspiciousHours = document.getElementById('auspicious-hours');
const toggleRitualBtn = document.getElementById('toggle-ritual-btn');

// Modal and Form elements
const alarmModal = document.getElementById('alarm-modal');
const showAlarmFormBtn = document.getElementById('show-alarm-form-btn');
const closeAlarmModalBtn = document.getElementById('close-modal-btn');
const addAlarmQuickBtn = document.getElementById('add-alarm-quick-btn');

const aboutModal = document.getElementById('about-modal');
const aboutBtn = document.getElementById('about-btn');
const closeAboutBtn = document.getElementById('close-about-btn');
const alarmForm = document.getElementById('alarm-form');
const alarmLabelInput = document.getElementById('alarm-label');
const alarmTypeSelect = document.getElementById('alarm-type');
const alarmTimeInput = document.getElementById('alarm-time');
const alarmSoundSelect = document.getElementById('alarm-sound');
const alarmNotifyCheckbox = document.getElementById('alarm-notify-system');
const previewSoundBtn = document.getElementById('preview-sound-btn');

// Lunar select dropdown wrappers
const lunarDateInputsRow = document.getElementById('lunar-date-inputs');
const lunarDaySelect = document.getElementById('alarm-lunar-day');
const lunarMonthSelect = document.getElementById('alarm-lunar-month');
const lunarYearSelect = document.getElementById('alarm-lunar-year');

const lunarDayGroup = document.getElementById('lunar-day-group');
const lunarMonthGroup = document.getElementById('lunar-month-group');
const lunarYearGroup = document.getElementById('lunar-year-group');

// Alarm trigger screen
const alarmTriggerScreen = document.getElementById('alarm-trigger-screen');
const dismissAlarmBtn = document.getElementById('dismiss-alarm-btn');
const triggerLabel = document.getElementById('trigger-label');
const triggerLunarDate = document.getElementById('trigger-lunar-date');
const triggerTimeDisplay = document.getElementById('trigger-time-display');

// Initialize PWA and features
window.addEventListener('DOMContentLoaded', () => {
  // Register Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js')
      .then(() => console.log('Service Worker Registered'))
      .catch((err) => console.warn('Service Worker registration failed:', err));
  }

  // Request notifications permission on load
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }

  initSelectors();
  loadAlarms();
  renderCalendar();
  updateDetailCard();
  
  // Set up event listeners
  setupEventListeners();

  // Start background alarm polling (every 15 seconds for precision)
  setInterval(checkAlarms, 15000);
});

// Setup event listeners
function setupEventListeners() {
  toggleRitualBtn.addEventListener('click', () => {
    highlightRitualDays = !highlightRitualDays;
    if (highlightRitualDays) {
      toggleRitualBtn.classList.add('active');
      toggleRitualBtn.style.borderColor = 'var(--gold-light)';
      toggleRitualBtn.style.background = 'rgba(245, 158, 11, 0.12)';
    } else {
      toggleRitualBtn.classList.remove('active');
      toggleRitualBtn.style.borderColor = '';
      toggleRitualBtn.style.background = '';
    }
    renderCalendar();
  });

  monthSelect.addEventListener('change', (e) => {
    selectedMonth = parseInt(e.target.value);
    renderCalendar();
  });

  yearSelect.addEventListener('change', (e) => {
    selectedYear = parseInt(e.target.value);
    renderCalendar();
  });

  prevMonthBtn.addEventListener('click', () => {
    if (selectedMonth === 1) {
      selectedMonth = 12;
      selectedYear--;
    } else {
      selectedMonth--;
    }
    syncSelectors();
    renderCalendar();
  });

  nextMonthBtn.addEventListener('click', () => {
    if (selectedMonth === 12) {
      selectedMonth = 1;
      selectedYear++;
    } else {
      selectedMonth++;
    }
    syncSelectors();
    renderCalendar();
  });

  todayBtn.addEventListener('click', () => {
    const today = new Date();
    selectedYear = today.getFullYear();
    selectedMonth = today.getMonth() + 1;
    selectedDay = today.getDate();
    syncSelectors();
    renderCalendar();
    updateDetailCard();
  });

  // Modal actions
  showAlarmFormBtn.addEventListener('click', () => openAlarmModal());
  closeAlarmModalBtn.addEventListener('click', () => closeAlarmModal());
  
  // About Modal actions
  aboutBtn.addEventListener('click', () => aboutModal.classList.add('open'));
  closeAboutBtn.addEventListener('click', () => aboutModal.classList.remove('open'));
  addAlarmQuickBtn.addEventListener('click', () => {
    // Get currently selected day details to prefill modal
    const lDate = window.lunarHelper.getLunarDate(selectedDay, selectedMonth, selectedYear);
    openAlarmModal(lDate);
  });

  alarmTypeSelect.addEventListener('change', (e) => toggleFormFields(e.target.value));
  
  alarmForm.addEventListener('submit', (e) => {
    e.preventDefault();
    saveNewAlarm();
  });

  previewSoundBtn.addEventListener('click', () => {
    const type = alarmSoundSelect.value;
    if (alarmAudioActive) {
      stopAlarmSound();
      previewSoundBtn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
        Thử Chuông
      `;
    } else {
      playSynthesizedSound(type);
      previewSoundBtn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
        Dừng Thử
      `;
      // Auto stop preview after 6 seconds
      setTimeout(() => {
        if (alarmAudioActive && previewSoundBtn.innerHTML.includes('Dừng Thử')) {
          stopAlarmSound();
          previewSoundBtn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
            Thử Chuông
          `;
        }
      }, 6000);
    }
  });

  dismissAlarmBtn.addEventListener('click', () => {
    stopAlarmSound();
    alarmTriggerScreen.classList.remove('open');
    activeTriggeredAlarm = null;
  });

  // Handle Install Banner PWA
  let deferredPrompt;
  const installBtn = document.getElementById('install-btn');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.style.display = 'inline-flex';
  });

  installBtn.addEventListener('click', () => {
    installBtn.style.display = 'none';
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choiceResult) => {
        if (choiceResult.outcome === 'accepted') {
          console.log('User accepted the PWA install prompt');
        }
        deferredPrompt = null;
      });
    }
  });
}

// Initialise selectors for Month, Year and Lunar Date options
function initSelectors() {
  // Populate Month select (1 - 12)
  monthSelect.innerHTML = '';
  for (let m = 1; m <= 12; m++) {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = `Tháng ${m}`;
    monthSelect.appendChild(opt);
  }

  // Populate Year select (1800 - 2199)
  yearSelect.innerHTML = '';
  for (let y = 1800; y <= 2199; y++) {
    const opt = document.createElement('option');
    opt.value = y;
    opt.textContent = `Năm ${y}`;
    yearSelect.appendChild(opt);
  }

  // Set default selected month/year
  syncSelectors();

  // Populate Lunar Date Dropdowns in form
  lunarDaySelect.innerHTML = '';
  for (let d = 1; d <= 30; d++) {
    const opt = document.createElement('option');
    opt.value = d;
    opt.textContent = `Mùng ${d}`;
    lunarDaySelect.appendChild(opt);
  }

  lunarMonthSelect.innerHTML = '';
  for (let m = 1; m <= 12; m++) {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = `Tháng ${m}`;
    lunarMonthSelect.appendChild(opt);
  }

  lunarYearSelect.innerHTML = '';
  for (let y = 2020; y <= 2040; y++) {
    const opt = document.createElement('option');
    opt.value = y;
    opt.textContent = `Năm ${y}`;
    lunarYearSelect.appendChild(opt);
  }
}

function syncSelectors() {
  monthSelect.value = selectedMonth;
  yearSelect.value = selectedYear;
}

// Render monthly calendar grid
function renderCalendar() {
  calendarDaysGrid.innerHTML = '';
  
  // Day 1 of selected month JDN
  const jd1 = window.lunarHelper.jdn(1, selectedMonth, selectedYear);
  // Get day of week for Day 1 (0 = CN, 1 = T2, ...)
  const startDayOfWeek = (jd1 + 1) % 7;
  
  // Total days in current solar month
  const totalSolarDays = new Date(selectedYear, selectedMonth, 0).getDate();
  
  // Total days in previous solar month
  const prevMonthObj = selectedMonth === 1 ? { m: 12, y: selectedYear - 1 } : { m: selectedMonth - 1, y: selectedYear };
  const prevMonthTotalDays = new Date(prevMonthObj.y, prevMonthObj.m, 0).getDate();

  // 1. Render empty cells/previous month cells
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const dayVal = prevMonthTotalDays - i;
    const lDate = window.lunarHelper.getLunarDate(dayVal, prevMonthObj.m, prevMonthObj.y);
    createDayCell(dayVal, prevMonthObj.m, prevMonthObj.y, lDate, true);
  }

  // 2. Render current month cells
  for (let d = 1; d <= totalSolarDays; d++) {
    const lDate = window.lunarHelper.getLunarDate(d, selectedMonth, selectedYear);
    createDayCell(d, selectedMonth, selectedYear, lDate, false);
  }

  // 3. Render next month trailing cells (fill the rest of grid to form complete rows)
  const renderedCells = startDayOfWeek + totalSolarDays;
  const trailingCells = renderedCells % 7 === 0 ? 0 : 7 - (renderedCells % 7);
  const nextMonthObj = selectedMonth === 12 ? { m: 1, y: selectedYear + 1 } : { m: selectedMonth + 1, y: selectedYear };
  
  for (let d = 1; d <= trailingCells; d++) {
    const lDate = window.lunarHelper.getLunarDate(d, nextMonthObj.m, nextMonthObj.y);
    createDayCell(d, nextMonthObj.m, nextMonthObj.y, lDate, true);
  }
}

// Create a calendar cell DOM element
function createDayCell(solarDay, solarMonth, solarYear, lDate, isOtherMonth) {
  if (!lDate) return;

  const cell = document.createElement('div');
  cell.className = 'day-cell';
  
  if (isOtherMonth) {
    cell.classList.add('other-month');
  }

  // Check today
  const today = new Date();
  const isToday = today.getDate() === solarDay && 
                  today.getMonth() + 1 === solarMonth && 
                  today.getFullYear() === solarYear;
  if (isToday) {
    cell.classList.add('today');
  }

  // Check active/selected day
  if (selectedDay === solarDay && selectedMonth === solarMonth && selectedYear === solarYear && !isOtherMonth) {
    cell.classList.add('active');
  }

  // Determine weekend
  const jdnVal = window.lunarHelper.jdn(solarDay, solarMonth, solarYear);
  const dayOfWeek = (jdnVal + 1) % 7;
  if (dayOfWeek === 0) {
    cell.classList.add('weekend-sun');
  } else if (dayOfWeek === 6) {
    cell.classList.add('weekend-sat');
  }

  // Highlight Lunar Day 1 and 15 (Ritual Days) only if enabled
  if (highlightRitualDays && (lDate.day === 1 || lDate.day === 15)) {
    cell.classList.add('ritual-day');
  }

  // Solar Date label (Day/Month format)
  const solarDiv = document.createElement('div');
  solarDiv.className = 'cell-solar';
  solarDiv.textContent = `${solarDay}/${solarMonth}`;
  cell.appendChild(solarDiv);

  // Lunar Date label (show Month too if it's the 1st or if it's leap)
  const lunarDiv = document.createElement('div');
  lunarDiv.className = 'cell-lunar';
  
  let lunarText = '';
  if (lDate.day === 1) {
    lunarText = `${lDate.day}/${lDate.month}${lDate.leap ? 'n' : ''}`;
  } else {
    lunarText = lDate.day;
  }
  lunarDiv.textContent = lunarText;
  cell.appendChild(lunarDiv);

  // Event listener for click
  cell.addEventListener('click', () => {
    // If it's other month, change month/year first
    if (isOtherMonth) {
      selectedMonth = solarMonth;
      selectedYear = solarYear;
      syncSelectors();
    }
    
    selectedDay = solarDay;
    renderCalendar();
    updateDetailCard();
  });

  calendarDaysGrid.appendChild(cell);
}

// Update the Detail Card on the right
function updateDetailCard() {
  const lDate = window.lunarHelper.getLunarDate(selectedDay, selectedMonth, selectedYear);
  if (!lDate) return;

  // 1. Day & Month numbers
  detailLunarDay.textContent = lDate.day;
  detailLunarMonth.textContent = `Tháng ${lDate.month}${lDate.leap === 1 ? ' (Nhuận)' : ''}`;

  // 2. Render Moon phase SVG
  detailMoonPhase.innerHTML = getMoonPhaseSVG(lDate.day);

  // 3. Solar Date info
  const dowName = window.lunarHelper.TUAN[(lDate.jd + 1) % 7];
  detailSolarDate.textContent = `${dowName}, ngày ${selectedDay} tháng ${selectedMonth} năm ${selectedYear}`;

  // 4. Can Chi details
  const cc = window.lunarHelper.getCanChi(lDate);
  canchiDay.textContent = cc[0];
  canchiMonth.textContent = cc[1];
  canchiYear.textContent = cc[2];

  // 5. Auspicious hours (Giờ hoàng đạo)
  const luckyHourBranches = window.lunarHelper.getGioHoangDao(lDate.jd);
  auspiciousHours.innerHTML = '';
  luckyHourBranches.forEach(branch => {
    const timeRange = window.lunarHelper.GIO_CHI_GIO[branch] || '';
    const tag = document.createElement('div');
    tag.className = 'tag-lucky';
    tag.innerHTML = `${branch} <span>${timeRange}</span>`;
    auspiciousHours.appendChild(tag);
  });
}

// Generate animated glowing SVG moon phase based on lunar day
function getMoonPhaseSVG(lunarDay) {
  // Render clean SVG representing current moon phase
  let defs = `
    <defs>
      <radialGradient id="moon-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fff8e7" stop-opacity="0.3" />
        <stop offset="100%" stop-color="#fbbf24" stop-opacity="0" />
      </radialGradient>
      <filter id="blur-glow">
        <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
        <feMerge>
          <feMergeNode in="coloredBlur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
  `;
  
  let bgCircle = `<circle cx="40" cy="40" r="30" fill="#111827" stroke="rgba(255,255,255,0.05)" stroke-width="1" />`;
  let glowCircle = `<circle cx="40" cy="40" r="38" fill="url(#moon-glow)" />`;

  // Draw the bright crescent/shape
  let brightPart = '';
  
  if (lunarDay >= 29 || lunarDay <= 1) {
    // New Moon: completely dark, subtle rim
    brightPart = `<circle cx="40" cy="40" r="30" fill="none" stroke="rgba(251,191,36,0.3)" stroke-width="0.5" />`;
  } else if (lunarDay > 1 && lunarDay < 7) {
    // Waxing Crescent
    brightPart = `<path d="M 40 10 A 30 30 0 0 1 40 70 A 20 30 0 0 0 40 10 Z" fill="#fbbf24" filter="url(#blur-glow)" />`;
  } else if (lunarDay >= 7 && lunarDay <= 8) {
    // First Quarter (Half Moon Right)
    brightPart = `<path d="M 40 10 A 30 30 0 0 1 40 70 Z" fill="#fbbf24" filter="url(#blur-glow)" />`;
  } else if (lunarDay > 8 && lunarDay < 14) {
    // Waxing Gibbous
    brightPart = `<path d="M 40 10 A 30 30 0 0 1 40 70 A 15 30 0 0 1 40 10 Z" fill="#fbbf24" filter="url(#blur-glow)" />
                  <path d="M 40 10 A 30 30 0 0 1 40 70" fill="none" stroke="#fbbf24" />`;
  } else if (lunarDay >= 14 && lunarDay <= 16) {
    // Full Moon
    brightPart = `<circle cx="40" cy="40" r="30" fill="#fbbf24" filter="url(#blur-glow)" />`;
  } else if (lunarDay > 16 && lunarDay < 22) {
    // Waning Gibbous
    brightPart = `<path d="M 40 10 A 30 30 0 0 0 40 70 A 15 30 0 0 0 40 10 Z" fill="#fbbf24" filter="url(#blur-glow)" />`;
  } else if (lunarDay >= 22 && lunarDay <= 23) {
    // Third Quarter (Half Moon Left)
    brightPart = `<path d="M 40 10 A 30 30 0 0 0 40 70 Z" fill="#fbbf24" filter="url(#blur-glow)" />`;
  } else if (lunarDay > 23 && lunarDay < 29) {
    // Waning Crescent
    brightPart = `<path d="M 40 10 A 30 30 0 0 0 40 70 A 20 30 0 0 1 40 10 Z" fill="#fbbf24" filter="url(#blur-glow)" />`;
  }

  return `
    <svg viewBox="0 0 80 80" class="moon-phase-svg">
      ${defs}
      ${glowCircle}
      ${bgCircle}
      ${brightPart}
    </svg>
  `;
}

// Modal Form handling
function openAlarmModal(prefilledLunarDate = null) {
  alarmModal.classList.add('open');
  
  if (prefilledLunarDate) {
    // Prefill form based on selected calendar date
    alarmLabelInput.value = `Sự kiện ${prefilledLunarDate.day}/${prefilledLunarDate.month}`;
    alarmTypeSelect.value = 'once';
    lunarDaySelect.value = prefilledLunarDate.day;
    lunarMonthSelect.value = prefilledLunarDate.month;
    lunarYearSelect.value = prefilledLunarDate.year;
    toggleFormFields('once');
  } else {
    // Defaults
    alarmLabelInput.value = '';
    alarmTypeSelect.value = 'monthly-ritual';
    toggleFormFields('monthly-ritual');
  }
}

function closeAlarmModal() {
  alarmModal.classList.remove('open');
  stopAlarmSound();
  previewSoundBtn.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
    Thử Chuông
  `;
}

function toggleFormFields(frequency) {
  // Show/Hide date dropdowns dynamically based on type
  if (frequency === 'monthly-ritual') {
    lunarDateInputsRow.style.display = 'none';
  } else if (frequency === 'monthly-specific') {
    lunarDateInputsRow.style.display = 'flex';
    lunarDayGroup.style.display = 'block';
    lunarMonthGroup.style.display = 'none';
    lunarYearGroup.style.display = 'none';
  } else if (frequency === 'yearly') {
    lunarDateInputsRow.style.display = 'flex';
    lunarDayGroup.style.display = 'block';
    lunarMonthGroup.style.display = 'block';
    lunarYearGroup.style.display = 'none';
  } else if (frequency === 'once') {
    lunarDateInputsRow.style.display = 'flex';
    lunarDayGroup.style.display = 'block';
    lunarMonthGroup.style.display = 'block';
    lunarYearGroup.style.display = 'block';
  }
}

// Alarms Manager: Load & Save
function loadAlarms() {
  const data = localStorage.getItem('vietnam_lunar_alarms');
  if (data) {
    try {
      alarms = JSON.parse(data);
    } catch(e) {
      alarms = [];
    }
  } else {
    alarms = [];
  }
  renderAlarmsList();
}

function saveAlarms() {
  localStorage.setItem('vietnam_lunar_alarms', JSON.stringify(alarms));
  renderAlarmsList();
}

function saveNewAlarm() {
  const label = alarmLabelInput.value.trim() || 'Báo thức Lịch Âm';
  const type = alarmTypeSelect.value;
  const time = alarmTimeInput.value;
  const sound = alarmSoundSelect.value;
  const notify = alarmNotifyCheckbox.checked;

  const alarmItem = {
    id: Date.now().toString(),
    label,
    type,
    time,
    sound,
    notify,
    active: true,
    lunarDay: 1,
    lunarMonth: 1,
    lunarYear: new Date().getFullYear()
  };

  if (type === 'monthly-specific') {
    alarmItem.lunarDay = parseInt(lunarDaySelect.value);
  } else if (type === 'yearly') {
    alarmItem.lunarDay = parseInt(lunarDaySelect.value);
    alarmItem.lunarMonth = parseInt(lunarMonthSelect.value);
  } else if (type === 'once') {
    alarmItem.lunarDay = parseInt(lunarDaySelect.value);
    alarmItem.lunarMonth = parseInt(lunarMonthSelect.value);
    alarmItem.lunarYear = parseInt(lunarYearSelect.value);
  }

  alarms.push(alarmItem);
  saveAlarms();
  closeAlarmModal();
}

function deleteAlarm(id) {
  alarms = alarms.filter(a => a.id !== id);
  saveAlarms();
}

function toggleAlarmActive(id) {
  const alarm = alarms.find(a => a.id === id);
  if (alarm) {
    alarm.active = !alarm.active;
    saveAlarms();
  }
}

// Render the alarms UI list
function renderAlarmsList() {
  const listContainer = document.getElementById('alarm-list');
  listContainer.innerHTML = '';

  if (alarms.length === 0) {
    listContainer.innerHTML = `
      <div class="empty-state">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="48" height="48" class="empty-icon"><path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" /></svg>
        <p>Chưa có nhắc nhở nào</p>
        <span>Cài đặt báo thức tự động lặp lại mỗi ngày Rằm, Mùng Một hàng tháng, hoặc một ngày giỗ chạp cụ thể.</span>
      </div>
    `;
    return;
  }

  alarms.forEach(alarm => {
    const item = document.createElement('div');
    item.className = `alarm-item ${alarm.active ? '' : 'inactive'}`;

    // Get display texts
    let typeText = '';
    let scheduleText = '';
    
    if (alarm.type === 'monthly-ritual') {
      typeText = 'Mùng 1 & Rằm';
      scheduleText = 'Mùng 1 & ngày 15 âm lịch hàng tháng';
    } else if (alarm.type === 'monthly-specific') {
      typeText = 'Hàng tháng';
      scheduleText = `Ngày ${alarm.lunarDay} âm lịch hàng tháng`;
    } else if (alarm.type === 'yearly') {
      typeText = 'Hàng năm';
      scheduleText = `Ngày ${alarm.lunarDay}/${alarm.lunarMonth} âm lịch hàng năm (Ngày Giỗ/Tết)`;
    } else if (alarm.type === 'once') {
      typeText = 'Một lần';
      scheduleText = `Ngày ${alarm.lunarDay}/${alarm.lunarMonth}/${alarm.lunarYear} âm lịch`;
    }

    const nextOccur = getNextOccurrenceString(alarm);

    item.innerHTML = `
      <div class="alarm-info">
        <div class="alarm-title-row">
          <span class="alarm-title">${alarm.label}</span>
          <span class="alarm-tag ${alarm.type}">${typeText}</span>
        </div>
        <span class="alarm-schedule">${scheduleText}</span>
        <span class="alarm-next-occurrence">Dương lịch tiếp theo: ${nextOccur}</span>
      </div>
      <div class="alarm-controls-right">
        <span class="alarm-time-display">${alarm.time}</span>
        <div class="alarm-action-buttons">
          <button class="btn btn-secondary btn-icon export-ics-btn" title="Xuất file Lịch .ics đồng bộ điện thoại">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
          </button>
          <button class="btn btn-danger btn-icon delete-alarm-btn" title="Xóa nhắc nhở">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M17 6h5v2h-2v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8H2V6h5V3a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v3zm-8 4v8h2v-8H9zm4 0v8h2v-8h-2z"/></svg>
          </button>
        </div>
      </div>
    `;

    // Hook up buttons
    item.querySelector('.delete-alarm-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      deleteAlarm(alarm.id);
    });

    item.querySelector('.export-ics-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      exportAlarmToICS(alarm);
    });

    item.addEventListener('click', () => {
      toggleAlarmActive(alarm.id);
    });

    listContainer.appendChild(item);
  });
}

// Convert Lunar schedule to actual next Solar occurrence date
function getNextOccurrenceDate(alarm) {
  const today = new Date();
  
  if (alarm.type === 'once') {
    const solar = window.lunarHelper.getSolarDate(alarm.lunarDay, alarm.lunarMonth, alarm.lunarYear, false);
    if (!solar) return null;
    const date = new Date(solar.year, solar.month - 1, solar.day);
    const [h, m] = alarm.time.split(':').map(Number);
    date.setHours(h, m, 0, 0);
    return date >= today ? date : null;
  }
  
  if (alarm.type === 'yearly') {
    let checkYear = today.getFullYear();
    for (let i = 0; i < 3; i++) { // Check current year and next 2 years
      const solar = window.lunarHelper.getSolarDate(alarm.lunarDay, alarm.lunarMonth, checkYear + i, false);
      if (solar) {
        const date = new Date(solar.year, solar.month - 1, solar.day);
        const [h, m] = alarm.time.split(':').map(Number);
        date.setHours(h, m, 0, 0);
        if (date >= today) return date;
      }
    }
    return null;
  }

  if (alarm.type === 'monthly-specific') {
    // Check recent lunar months
    let checkDate = new Date(today.getTime());
    checkDate.setDate(checkDate.getDate() - 5); // Start checking from 5 days ago to catch matches today
    
    for (let i = 0; i < 4; i++) { // Check next 4 months
      const lDate = window.lunarHelper.getLunarDate(checkDate.getDate(), checkDate.getMonth() + 1, checkDate.getFullYear());
      if (lDate) {
        let lYear = lDate.year;
        let lMonth = lDate.month;
        // Move forward month count
        lMonth += i;
        if (lMonth > 12) {
          lMonth -= 12;
          lYear++;
        }
        const solar = window.lunarHelper.getSolarDate(alarm.lunarDay, lMonth, lYear, false);
        if (solar) {
          const date = new Date(solar.year, solar.month - 1, solar.day);
          const [h, m] = alarm.time.split(':').map(Number);
          date.setHours(h, m, 0, 0);
          if (date >= today) return date;
        }
      }
      checkDate.setMonth(checkDate.getMonth() + 1);
    }
    return null;
  }

  if (alarm.type === 'monthly-ritual') {
    // Mùng 1 & Rằm (15) - find which one is closest in the future
    let candidateDates = [];
    let checkDate = new Date(today.getTime());
    checkDate.setDate(checkDate.getDate() - 2);

    for (let i = 0; i < 3; i++) {
      const lDate = window.lunarHelper.getLunarDate(checkDate.getDate(), checkDate.getMonth() + 1, checkDate.getFullYear());
      if (lDate) {
        let lYear = lDate.year;
        let lMonth = lDate.month;
        lMonth += i;
        if (lMonth > 12) {
          lMonth -= 12;
          lYear++;
        }
        
        [1, 15].forEach(dayVal => {
          const solar = window.lunarHelper.getSolarDate(dayVal, lMonth, lYear, false);
          if (solar) {
            const date = new Date(solar.year, solar.month - 1, solar.day);
            const [h, m] = alarm.time.split(':').map(Number);
            date.setHours(h, m, 0, 0);
            if (date >= today) candidateDates.push(date);
          }
        });
      }
      checkDate.setMonth(checkDate.getMonth() + 1);
    }
    
    if (candidateDates.length > 0) {
      candidateDates.sort((a, b) => a - b);
      return candidateDates[0];
    }
    return null;
  }

  return null;
}

function getNextOccurrenceString(alarm) {
  if (!alarm.active) return 'Báo thức đang tắt';
  const date = getNextOccurrenceDate(alarm);
  if (!date) return 'Hết hạn / Không xác định';
  
  const options = { weekday: 'long', year: 'numeric', month: 'numeric', day: 'numeric' };
  return `${date.toLocaleDateString('vi-VN', options)} vào lúc ${alarm.time}`;
}

// Background alarm evaluation logic
function checkAlarms() {
  if (alarmAudioActive) return; // Already triggering

  const now = new Date();
  const currentMinStr = `${now.getFullYear()}-${now.getMonth()+1}-${now.getDate()} ${now.getHours()}:${now.getMinutes()}`;
  if (currentMinStr === lastTriggeredMinute) return; // Prevent double trigger in same minute

  // Convert solar today to lunar
  const lToday = window.lunarHelper.getLunarDate(now.getDate(), now.getMonth() + 1, now.getFullYear());
  if (!lToday) return;

  const currentHour = now.getHours();
  const currentMin = now.getMinutes();

  alarms.forEach(alarm => {
    if (!alarm.active || alarmAudioActive) return;

    // Check if time matches
    const [alarmH, alarmM] = alarm.time.split(':').map(Number);
    if (currentHour !== alarmH || currentMin !== alarmM) return;

    // Check if date conditions match
    let isMatch = false;

    if (alarm.type === 'once') {
      isMatch = (lToday.day === alarm.lunarDay && lToday.month === alarm.lunarMonth && lToday.year === alarm.lunarYear);
    } else if (alarm.type === 'yearly') {
      isMatch = (lToday.day === alarm.lunarDay && lToday.month === alarm.lunarMonth);
    } else if (alarm.type === 'monthly-specific') {
      isMatch = (lToday.day === alarm.lunarDay);
    } else if (alarm.type === 'monthly-ritual') {
      isMatch = (lToday.day === 1 || lToday.day === 15);
    }

    if (isMatch) {
      lastTriggeredMinute = currentMinStr;
      triggerAlarm(alarm, lToday);
    }
  });
}

// Fire the alarm modal and sound
function triggerAlarm(alarm, lDate) {
  activeTriggeredAlarm = alarm;
  
  // Show UI trigger overlay
  alarmTriggerScreen.classList.add('open');
  triggerLabel.textContent = alarm.label;
  triggerTimeDisplay.textContent = alarm.time;
  
  let labelStr = `Ngày ${lDate.day} tháng ${lDate.month} Âm lịch`;
  if (lDate.day === 1) labelStr += ' (Mùng Một)';
  if (lDate.day === 15) labelStr += ' (Ngày Rằm)';
  triggerLunarDate.textContent = labelStr;

  // Play synthesized bell sound
  playSynthesizedSound(alarm.sound);

  // Send desktop notification if checked
  if (alarm.notify && 'Notification' in window) {
    if (Notification.permission === 'granted') {
      const options = {
        body: `Nhắc nhở Âm Lịch: ${alarm.label} - ${labelStr}`,
        icon: 'icons/icon-192.png',
        requireInteraction: true,
        tag: 'lunar-alarm'
      };
      new Notification('Âm Lịch Việt Nam', options);
    }
  }
}

// EXPORT TO SYSTEM CALENDAR (.ICS)
// This is the premium feature that guarantees background alarms via Google/Apple Calendar!
function exportAlarmToICS(alarm) {
  const today = new Date();
  let dates = [];

  // Generate the next occurrences of this lunar alarm
  if (alarm.type === 'once') {
    const d = getNextOccurrenceDate(alarm);
    if (d) dates.push(d);
  } else if (alarm.type === 'yearly') {
    // Generate next 5 occurrences
    let year = today.getFullYear();
    for (let i = 0; i < 5; i++) {
      const solar = window.lunarHelper.getSolarDate(alarm.lunarDay, alarm.lunarMonth, year + i, false);
      if (solar) {
        const d = new Date(solar.year, solar.month - 1, solar.day);
        const [h, m] = alarm.time.split(':').map(Number);
        d.setHours(h, m, 0, 0);
        if (d >= today) dates.push(d);
      }
    }
  } else if (alarm.type === 'monthly-specific') {
    // Generate next 12 occurrences
    let checkDate = new Date(today.getTime());
    for (let i = 0; i < 12; i++) {
      const lDate = window.lunarHelper.getLunarDate(checkDate.getDate(), checkDate.getMonth() + 1, checkDate.getFullYear());
      if (lDate) {
        let lYear = lDate.year;
        let lMonth = lDate.month + i;
        while (lMonth > 12) {
          lMonth -= 12;
          lYear++;
        }
        const solar = window.lunarHelper.getSolarDate(alarm.lunarDay, lMonth, lYear, false);
        if (solar) {
          const d = new Date(solar.year, solar.month - 1, solar.day);
          const [h, m] = alarm.time.split(':').map(Number);
          d.setHours(h, m, 0, 0);
          if (d >= today) dates.push(d);
        }
      }
      checkDate.setMonth(checkDate.getMonth() + 1);
    }
  } else if (alarm.type === 'monthly-ritual') {
    // Generate next 12 occurrences of Mùng 1 & Rằm
    let checkDate = new Date(today.getTime());
    for (let i = 0; i < 6; i++) { // 6 months * 2 days = 12 occurrences
      const lDate = window.lunarHelper.getLunarDate(checkDate.getDate(), checkDate.getMonth() + 1, checkDate.getFullYear());
      if (lDate) {
        let lYear = lDate.year;
        let lMonth = lDate.month + i;
        while (lMonth > 12) {
          lMonth -= 12;
          lYear++;
        }
        
        [1, 15].forEach(dayVal => {
          const solar = window.lunarHelper.getSolarDate(dayVal, lMonth, lYear, false);
          if (solar) {
            const d = new Date(solar.year, solar.month - 1, solar.day);
            const [h, m] = alarm.time.split(':').map(Number);
            d.setHours(h, m, 0, 0);
            if (d >= today) dates.push(d);
          }
        });
      }
      checkDate.setMonth(checkDate.getMonth() + 1);
    }
  }

  if (dates.length === 0) {
    alert('Không thể tạo file Lịch do không tìm thấy ngày nhắc nhở tương thích.');
    return;
  }

  // Sort dates chronological
  dates.sort((a, b) => a - b);

  // ICS text construction
  let icsText = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Am Lich Viet//Lunar Alarm Client//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH'
  ];

  dates.forEach((date, index) => {
    // Convert to UTC strings: YYYYMMDDTHHMMSSZ
    const pad = (n) => n.toString().padStart(2, '0');
    const startStr = date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    // End date is 30 mins later
    const endDate = new Date(date.getTime() + 30 * 60 * 1000);
    const endStr = endDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    
    // Description text
    const lDate = window.lunarHelper.getLunarDate(date.getDate(), date.getMonth() + 1, date.getFullYear());
    const cc = window.lunarHelper.getCanChi(lDate);
    const desc = `Nhắc nhở Âm Lịch: Ngày ${lDate.day} tháng ${lDate.month} năm ${lDate.year} Âm lịch (${cc[0]} - ${cc[1]} - ${cc[2]}). Cài đặt từ Lịch Âm Việt.`;

    icsText.push(
      'BEGIN:VEVENT',
      `UID:uid_lunar_${alarm.id}_${index}@amlichviet.app`,
      `DTSTAMP:${startStr}`,
      `DTSTART:${startStr}`,
      `DTEND:${endStr}`,
      `SUMMARY:${alarm.label}`,
      `DESCRIPTION:${desc}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT0M', // Trigger exactly at start time
      'ACTION:DISPLAY',
      `DESCRIPTION:${alarm.label}`,
      'END:VALARM',
      'END:VEVENT'
    );
  });

  icsText.push('END:VCALENDAR');
  
  // Create Blob & Trigger file download
  const blob = new Blob([icsText.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `${alarm.label.toLowerCase().replace(/\s+/g, '_')}_lunar_alarm.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// AUDIO SYNTHESIS ENGINE (Web Audio API)
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  // Resume context if suspended (browser security autoplays blocks)
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function stopAlarmSound() {
  alarmAudioActive = false;
  currentOscillators.forEach(node => {
    try { node.stop(); } catch(e) {}
    try { node.disconnect(); } catch(e) {}
  });
  currentOscillators = [];
}

function playSynthesizedSound(type) {
  try {
    initAudio();
    stopAlarmSound();
    alarmAudioActive = true;
    
    if (type === 'buddhist-bell') {
      playBuddhistBell();
    } else if (type === 'singing-bowl') {
      playSingingBowl();
    } else if (type === 'clock-alarm') {
      playClockAlarm();
    }
  } catch (err) {
    console.error('Audio Synthesis Error:', err);
  }
}

// 🔔 Buddhist Temple Bell synthesizer
function playBuddhistBell() {
  function trigger() {
    if (!alarmAudioActive) return;
    
    const now = audioCtx.currentTime;
    // Harmonic and inharmonic overtones to form a deep bronze bell resonance
    const frequencies = [120, 240, 360, 482, 604, 726, 960];
    const gains = [0.7, 0.4, 0.3, 0.2, 0.1, 0.05, 0.02];
    const decays = [7.0, 5.0, 3.5, 2.5, 1.8, 1.2, 0.8];
    
    // Master gain node with tremolo Low Frequency Oscillator (LFO)
    const masterGain = audioCtx.createGain();
    masterGain.connect(audioCtx.destination);
    
    // Tremolo LFO (4.2 Hz) to simulate the rotation/vibration sound of a large bell
    const lfo = audioCtx.createOscillator();
    lfo.frequency.value = 4.2;
    
    const lfoGain = audioCtx.createGain();
    lfoGain.gain.value = 0.15; // Depth of tremolo
    
    lfo.connect(lfoGain);
    masterGain.gain.setValueAtTime(0.45, now);
    lfoGain.connect(masterGain.gain);
    
    try { lfo.start(now); } catch(e){}
    currentOscillators.push(lfo);

    frequencies.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      
      // Exp decay envelope
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(gains[idx], now + 0.03); // Fast attack
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + decays[idx]); // Slow exponential decay
      
      osc.connect(gainNode);
      gainNode.connect(masterGain);
      
      try { osc.start(now); } catch(e){}
      try { osc.stop(now + decays[idx]); } catch(e){}
      
      currentOscillators.push(osc);
    });
    
    // Repeat ringing every 8 seconds
    setTimeout(trigger, 8000);
  }
  trigger();
}

// 🥣 Tibetan Singing Bowl synthesizer
function playSingingBowl() {
  function trigger() {
    if (!alarmAudioActive) return;
    
    const now = audioCtx.currentTime;
    // Bowls have distinct frequencies that beat against each other (close frequencies)
    const frequencies = [220, 220.5, 440, 441.3, 660, 880];
    const gains = [0.45, 0.45, 0.25, 0.2, 0.1, 0.05];
    const decays = [9.0, 9.0, 6.0, 6.0, 4.0, 3.0];
    
    frequencies.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      
      // Soft mallet rub attack
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(gains[idx], now + 1.5); // 1.5s slow swell
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + decays[idx]);
      
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      try { osc.start(now); } catch(e){}
      try { osc.stop(now + decays[idx]); } catch(e){}
      
      currentOscillators.push(osc);
    });
    
    // Repeat every 10 seconds
    setTimeout(trigger, 10000);
  }
  trigger();
}

// ⏰ Classic Mechanical Alarm clock ring
function playClockAlarm() {
  let timerId = null;
  let strikeCount = 0;
  
  function triggerStrike() {
    if (!alarmAudioActive) {
      clearInterval(timerId);
      return;
    }
    
    const now = audioCtx.currentTime;
    // Beating bells (A5 and B5)
    const freq = (strikeCount % 2 === 0) ? 880 : 932.33;
    strikeCount++;
    
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    
    gainNode.gain.setValueAtTime(0.2, now);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    try { osc.start(now); } catch(e){}
    try { osc.stop(now + 0.12); } catch(e){}
    
    currentOscillators.push(osc);
  }
  
  // Rapid ringing pulses at 11Hz (90ms interval)
  timerId = setInterval(triggerStrike, 90);
  
  // Wrap interval clear inside an object to fit standard stop loop
  currentOscillators.push({
    stop: () => clearInterval(timerId),
    disconnect: () => {}
  });
}
