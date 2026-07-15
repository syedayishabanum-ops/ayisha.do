# Ayisha TO-DO List 🎯

A premium, smart task management web application built with **HTML5, CSS3, and Vanilla JavaScript**. Featuring a modern glassmorphic interface, sub-task tracking, calendar scheduling, audio synthesizer soundscapes, speech recognition alerts, trash recovery bin, and a gamified reward system.

---

## 🌟 Key Features

### 1. Smart Task & Sub-task Management
* **Priority Color Coding**: Visual categorization of tasks (High = Red, Medium = Amber, Low = Emerald).
* **Sub-tasks Progress**: Track sub-tasks with real-time visual progress percentage bars.
* **Recurring Resets**: Automatically resets daily, weekly, or monthly tasks upon completion interval expiration.

### 2. Calendar View
* A monthly calendar grid highlighting scheduled task due dates with priority-colored status indicator dots.
* Selected-day drawer detailing all tasks due on that day.

### 3. Gamification Reward System
* **XP Points**: Earn points by checking off tasks (+10 for standard, +20 for high priority, +5 for subtasks). Deducts points if tasks are unchecked.
* **Daily Streaks Flame**: Keeps track of consecutive active days. Streak breaks if a day is skipped.
* **Badges Center**: Unlock 10 distinct badges (like *First Step*, *On Fire*, *Subtask Slayer*, *Cloud Pioneer*). Unlocks trigger custom golden banners, audio fanfares, and speech alerts.

### 4. Trash Recovery Bin
* Deleted tasks are retained in the trash bin, allowing easy retrieval.
* Restoring a task awards +5 points and progress towards the *Recycler* badge.

### 5. Simulated Cloud Sync & Console Logs
* Toggle connection status (Online/Offline) in the sidebar footer.
* "Synchronize Now" button runs a simulated sync showing activity, connection states, and status logs inside a monospace terminal dashboard.
* **Backup & Restore**: Export full task database to a `.json` file and import it back to restore stats and tasks instantly.

### 6. Interactive Cues
* **Auditory Cues**: Built-in sound effects (success chime, unlock fanfare, delete swoosh) powered entirely by the native Web Audio API (no asset downloads needed).
* **Text-To-Speech Reminders**: Reads out due tasks using browser Speech Synthesis.

---

## 🚀 How to Run Locally

Since this is a client-side application, you can run it without any external dependencies!

### Option 1: File URL (Simplest)
Simply double-click the `index.html` file or drag and drop it into any modern web browser.

### Option 2: PowerShell Local Web Server
We have included a lightweight HTTP web server written in native PowerShell. To serve the files:
1. Open PowerShell in the project directory.
2. Run the server script:
   ```powershell
   powershell -ExecutionPolicy Bypass -File serve.ps1
   ```
3. Open **[http://localhost:8000/](http://localhost:8000/)** in your browser.

---

## 📂 Project Structure

```text
ayisha-todo-list/
│
├── index.html        # App layout, sidebars, widgets, and modal templates
├── styles.css        # Premium glassmorphic styles, responsive grids, and animations
├── db.js             # LocalStorage database logic, rewards, streaks, and time skips
├── app.js            # Main controller, event bindings, synth cues, and sync loops
├── serve.ps1         # Built-in PowerShell HTTP local server script
└── README.md         # Documentation
```

## 🛡️ License
Distributed under the MIT License.
