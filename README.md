# 🌙 Vietnamese Lunar Calendar & Smart Alarm (Lịch Âm Việt Nam)

A Progressive Web App (PWA) focus on lightweight, high-performance, that displays the Vietnamese Lunar-Solar Calendar, calculates auspicious hours, and features custom alarms for lunar events (e.g., Lunar New Year, anniversaries, or the 1st and 15th day of every lunar month) using synthesized zen bell chimes and system calendar synchronization.

---

## 🌟 Key Features

1.  **Dual-Way Lunar-Solar Converter:**
    *   Converts Solar to Lunar dates using Ho Ngoc Duc's standard GMT+7 Vietnamese lunar calendar algorithm (supporting years 1800 to 2199).
    *   Converts Lunar back to Solar dates automatically to calculate future alarm and event triggers.
2.  **Smart Lunar Alarms:**
    *   **One-Time Alarms:** Set a reminder for a specific lunar date (Day, Month, Year).
    *   **Monthly Rituals (Mùng 1 & Rằm):** Rings automatically on the 1st (New Moon) and 15th (Full Moon) days of every lunar month.
    *   **Monthly Recurring:** Set a reminder for a specific day of every lunar month (e.g. every 18th day).
    *   **Yearly Recurring (Anniversaries / Tết):** Set reminders for specific lunar anniversaries (e.g. Lunar July 15th or Lunar New Year).
3.  **Synthesized Meditation Sound Engine (Web Audio API):**
    *   Generates crystal-clear audio waves directly in the browser for a **Buddhist Temple Bell** or **Tibetan Singing Bowl** chime without requiring large, laggy `.mp3` media files.
    *   Includes a classic mechanical alarm clock ringer.
4.  **System Calendar Synchronization (.ics export):**
    *   Exports lunar alarms into standard `.ics` calendar files. Users can import these directly into **Google Calendar**, **Apple Calendar**, or **Microsoft Outlook** to receive system notifications on their phone or PC even when the web app is closed.
5.  **Dynamic Aesthetics & Features:**
    *   An animated SVG moon phase indicator that morphs dynamically (Crescent, Half, Gibbous, Full) to match the selected day's lunar phase.
    *   Displays daily **Auspicious Hours (Giờ Hoàng Đạo)** with visual tags and local times (e.g. `Tý (23h - 1h)`, `Dần (3h - 5h)`).
    *   PWA configured: install it as a native standalone app on mobile or desktop and run it completely offline.

---

## 📂 Project Structure

*   `index.html` - Core layout and modal templates.
*   `index.css` - Modern dark UI with Glassmorphism, golden glows, and smooth transitions.
*   `app.js` - Application controller, alarm scheduler, Web Audio synthesizer, and `.ics` generation.
*   `amlich-core.js` - Core solar/lunar conversion mathematics by Ho Ngoc Duc.
*   `manifest.json` & `sw.js` - Configuration files for offline caching and PWA installs.
*   `icons/icon-192.png` & `icons/icon-512.png` - High-quality lunar-themed app icons.

---

## 🚀 Local Deployment

Since the Progressive Web App uses Service Workers, it must be run through an HTTP server (rather than clicking the HTML file directly). 

Open your terminal in the project directory and run:

**Using Python:**
```bash
python3 -m http.server 8080
```
Then open your web browser and navigate to **`http://localhost:8080`**.

---

## 🛠️ How to Edit & Customize

If you want to customize the design or features, follow this guide to edit the source files:

### 1. Modifying Theme, Colors, and Layouts
*   **Target File:** `index.css`
*   **Guide:**
    *   To change the background gradient, primary golden accents, or lunar blue glow, edit the CSS variables inside the `:root` block at the top:
        ```css
        --bg-primary: #060913; /* Primary dark background */
        --gold-primary: #f59e0b; /* Golden accent color */
        --blue-lunar: #38bdf8; /* Soft blue for lunar dates */
        ```
    *   You can also modify card padding, border radius, or shadows using these variables.

### 2. Tuning Synthesized Alarm Chimes
*   **Target File:** `app.js`
*   **Guide:**
    *   Find the audio synthesizers at the bottom of the script: `playBuddhistBell()`, `playSingingBowl()`, and `playClockAlarm()`.
    *   You can change the decay rate (in seconds) of the bell overtones by modifying the `decays` array:
        ```javascript
        const decays = [7.0, 5.0, 3.5, 2.5, 1.8, 1.2, 0.8]; // Lower numbers mean shorter chimes
        ```
    *   To adjust the pitch/harmonics of the bell or bowl, modify the `frequencies` array (in Hz):
        ```javascript
        const frequencies = [120, 240, 360, 482, 604, 726, 960];
        ```

### 3. Modifying Year Selectors for Alarms
*   **Target File:** `app.js` (inside `initSelectors`)
*   **Guide:**
    *   By default, the year selector for setting alarms supports 2020 to 2040. You can change this range inside the `initSelectors()` function:
        ```javascript
        for (let y = 2020; y <= 2050; y++) { ... } // Extends support to year 2050
        ```

### 4. Adjusting Alarm Polling Frequency
*   **Target File:** `app.js`
*   **Guide:**
    *   The background alarm checker runs every 15 seconds to evaluate if an active alarm matches the current system time. You can change this interval in the `window.addEventListener('DOMContentLoaded', ...)` block:
        ```javascript
        setInterval(checkAlarms, 15000); // 15000ms = 15 seconds
        ```

---

## 📄 Licensing & Credits
*   Lunar calendar mathematics and base tables are credited to **Ho Ngoc Duc** (published 2004).
*   UI design, inverse lunar-to-solar conversions, and Audio Synthesis engine developed by **Antigravity** (2026).
