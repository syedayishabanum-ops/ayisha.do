/**
 * Ayisha TO-DO List - Application Controller
 * Handles DOM bindings, events, UI rendering, speech, synth sound cues, and view panels.
 */

class TodoApp {
  constructor() {
    this.activeTab = 'tasks';
    this.currentMonth = new Date().getMonth();
    this.currentYear = new Date().getFullYear();
    this.selectedDate = new Date().toISOString().split('T')[0];
    this.isOnline = true;
    this.soundEnabled = true;
    this.speechEnabled = false;
    
    // Cache calendar selected task list mapping
    this.calendarSelection = null;
    
    // In-app reminders check registry
    this.remindedTaskIds = new Set();
  }

  init() {
    // 1. Initialize UI Themes
    this.initTheme();

    // 2. Setup Category Dropdowns & Managers
    this.renderCategoryOptions();
    this.renderSettingsCategories();

    // 3. Render Main View Dashboard and Sidebar
    this.updateStatsDashboard();
    this.renderTasksFeed();
    this.renderCategoryDistribution();
    this.renderUpcomingDeadlines();

    // 4. Bind Event Listeners
    this.bindEvents();

    // 5. Setup reminder poll (checks tasks every 30 seconds for due limits)
    setInterval(() => this.checkUpcomingReminders(), 30000);
    this.checkUpcomingReminders(); // Initial run

    // Print load activity
    window.TodoDB.addLog('App Initialized', 'success', 'UI Controllers loaded successfully.');
    this.renderLogs();
  }

  // --- Theme Logic ---
  initTheme() {
    const savedTheme = localStorage.getItem('ayisha_theme') || 'dark';
    document.body.setAttribute('data-theme', savedTheme);
    
    const themeIcon = document.getElementById('theme-icon');
    if (savedTheme === 'light') {
      themeIcon.className = 'fa-solid fa-sun';
    } else {
      themeIcon.className = 'fa-solid fa-moon';
    }
  }

  toggleTheme() {
    const currentTheme = document.body.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.body.setAttribute('data-theme', newTheme);
    localStorage.setItem('ayisha_theme', newTheme);
    
    const themeIcon = document.getElementById('theme-icon');
    themeIcon.className = newTheme === 'light' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    
    this.showToast(newTheme === 'light' ? 'Light Theme activated ☀️' : 'Dark Theme activated 🌙');
  }

  // --- Network Status Mock ---
  toggleNetworkStatus() {
    this.isOnline = !this.isOnline;
    const connIcon = document.getElementById('conn-icon');
    const syncDot = document.getElementById('sync-status-indicator');
    const syncText = document.getElementById('sync-status-text');
    
    if (this.isOnline) {
      connIcon.style.color = 'var(--low-priority)';
      connIcon.className = 'fa-solid fa-wifi';
      
      syncDot.className = 'status-dot online';
      syncText.innerText = 'Online';
      this.showToast('Network Connected (Online Mode) 📶');
      window.TodoDB.addLog('Network Connectivity', 'success', 'Device is online.');
    } else {
      connIcon.style.color = 'var(--high-priority)';
      connIcon.className = 'fa-solid fa-wifi-slash';
      
      syncDot.className = 'status-dot offline';
      syncText.innerText = 'Offline';
      this.showToast('Network Disconnected (Offline Mode) 📡');
      window.TodoDB.addLog('Network Connectivity', 'warning', 'Device lost connection. Running locally.');
    }
    this.renderLogs();
  }

  // --- View Transitions / Tab Switcher ---
  switchTab(tabId) {
    this.activeTab = tabId;
    
    // Switch active navigation item
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.remove('active');
    });
    
    const activeNav = document.getElementById(`nav-${tabId}`);
    if (activeNav) activeNav.classList.add('active');

    // Show selected panel
    document.querySelectorAll('.view-panel').forEach(panel => {
      panel.classList.remove('active');
    });
    
    const activePanel = document.getElementById(`panel-${tabId}`);
    if (activePanel) activePanel.classList.add('active');

    // Run tab-specific loading logic
    if (tabId === 'tasks') {
      this.renderTasksFeed();
      this.renderCategoryDistribution();
      this.renderUpcomingDeadlines();
    } else if (tabId === 'calendar') {
      this.renderCalendar();
    } else if (tabId === 'rewards') {
      this.renderRewardsPanel();
    } else if (tabId === 'trash') {
      this.renderTrashFeed();
    } else if (tabId === 'cloud') {
      this.renderLogs();
    } else if (tabId === 'settings') {
      this.renderSettingsCategories();
    }

    this.playSynthSound('click');
  }

  // --- Audio Feedback (Web Audio Synthesizer) ---
  playSynthSound(type) {
    if (!this.soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'success') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
        gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
        osc.start();
        osc.frequency.setValueAtTime(880.00, audioCtx.currentTime + 0.08); // A5
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
        osc.stop(audioCtx.currentTime + 0.4);
      } else if (type === 'unlock') {
        osc.type = 'triangle';
        const notes = [523.25, 659.25, 783.99, 1046.50]; // C5-E5-G5-C6
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        osc.start();
        notes.forEach((freq, idx) => {
          osc.frequency.setValueAtTime(freq, audioCtx.currentTime + idx * 0.07);
        });
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
        osc.stop(audioCtx.currentTime + 0.55);
      } else if (type === 'delete') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(320, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(120, audioCtx.currentTime + 0.22);
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.22);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.25);
      } else if (type === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.03, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.09);
      }
    } catch (e) {
      console.warn("Web Audio synthesis error:", e);
    }
  }

  // --- Voice Alert Synthesis (TTS) ---
  triggerSpeechSynthesis(text) {
    if (!this.speechEnabled || !('speechSynthesis' in window)) return;
    
    // Stop ongoing speech
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.05;
    utterance.volume = 0.9;
    
    // Choose clean female/neutral voice if available
    const voices = window.speechSynthesis.getVoices();
    const primaryVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Zira')));
    if (primaryVoice) utterance.voice = primaryVoice;
    
    window.speechSynthesis.speak(utterance);
  }

  // --- Toast Manager ---
  showToast(message) {
    const container = document.getElementById('toast-message-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
      <i class="fa-solid fa-bell" style="color: var(--accent-color)"></i>
      <span>${message}</span>
    `;
    container.appendChild(toast);
    
    // Remove from DOM after transition finishes
    setTimeout(() => {
      toast.remove();
    }, 4500);
  }

  // --- Event Bindings ---
  bindEvents() {
    // Theme toggle button
    document.getElementById('theme-toggle-btn').addEventListener('click', () => this.toggleTheme());
    
    // Connection toggle button
    document.getElementById('conn-toggle-btn').addEventListener('click', () => this.toggleNetworkStatus());

    // Task search & filter inputs
    document.getElementById('search-tasks-input').addEventListener('input', () => this.renderTasksFeed());
    document.getElementById('filter-priority-select').addEventListener('change', () => this.renderTasksFeed());
    document.getElementById('filter-category-select').addEventListener('change', () => this.renderTasksFeed());
    document.getElementById('filter-status-select').addEventListener('change', () => this.renderTasksFeed());

    // Add Task Modal buttons
    document.getElementById('open-add-task-modal-btn').addEventListener('click', () => this.openTaskModal());
    document.getElementById('task-modal-close-btn').addEventListener('click', () => this.closeTaskModal());
    document.getElementById('task-form-cancel-btn').addEventListener('click', () => this.closeTaskModal());
    document.getElementById('form-add-subtask-btn').addEventListener('click', () => this.addSubtaskFormRow());
    document.getElementById('task-form').addEventListener('submit', (e) => this.saveTaskForm(e));

    // Trash bin controls
    document.getElementById('empty-trash-btn').addEventListener('click', () => {
      if (confirm('Are you sure you want to permanently delete all items in the Trash bin? This action cannot be undone.')) {
        const count = window.TodoDB.emptyTrash();
        this.renderTrashFeed();
        this.playSynthSound('delete');
        this.showToast(`Trash cleared. Permanently deleted ${count} tasks.`);
      }
    });

    // Calendar month controls
    document.getElementById('cal-prev-btn').addEventListener('click', () => this.navigateMonth(-1));
    document.getElementById('cal-next-btn').addEventListener('click', () => this.navigateMonth(1));

    // Cloud Synchronizer button
    document.getElementById('trigger-sync-btn').addEventListener('click', () => this.runCloudSyncSimulation());
    
    // Export/Import JSON database
    document.getElementById('export-json-btn').addEventListener('click', () => this.exportDatabaseBackup());
    document.getElementById('import-json-file').addEventListener('change', (e) => this.importDatabaseBackup(e));

    // Settings category adder
    document.getElementById('add-category-btn').addEventListener('click', () => this.addSettingsCategory());
    
    // Settings checkboxes
    document.getElementById('settings-sound-chk').addEventListener('change', (e) => {
      this.soundEnabled = e.target.checked;
      this.showToast(this.soundEnabled ? 'Synth sound effects enabled 🔔' : 'Synth sound effects muted 🔕');
    });

    document.getElementById('settings-speech-chk').addEventListener('change', (e) => {
      this.speechEnabled = e.target.checked;
      this.showToast(this.speechEnabled ? 'Text-to-Speech voice reminders active 🗣️' : 'Voice reminders muted 🔇');
      if (this.speechEnabled) {
        this.triggerSpeechSynthesis("Speech feedback enabled.");
      }
    });

    // Time Skip Simulator button
    document.getElementById('trigger-time-skip-btn').addEventListener('click', () => this.runTimeSkipSimulation());

    // Achievement popup close
    document.getElementById('badge-unlock-close-btn').addEventListener('click', () => {
      document.getElementById('badge-unlock-popup').classList.remove('active');
    });
  }

  // --- UI Population Helpers ---
  renderCategoryOptions() {
    const categories = window.TodoDB.getCategories();
    
    // 1. Task filter category selector
    const filterCat = document.getElementById('filter-category-select');
    filterCat.innerHTML = '<option value="all">All Categories</option>';
    categories.forEach(cat => {
      filterCat.innerHTML += `<option value="${cat}">${cat}</option>`;
    });

    // 2. Add Task Modal category selector
    const formCat = document.getElementById('task-form-category');
    formCat.innerHTML = '';
    categories.forEach(cat => {
      formCat.innerHTML += `<option value="${cat}">${cat}</option>`;
    });
  }

  updateStatsDashboard() {
    const stats = window.TodoDB.getStats();
    document.getElementById('user-points-val').innerText = stats.points;
    document.getElementById('user-streak-val').innerText = stats.streak;
    
    // Calculate tasks progress percentage completed today
    const tasks = window.TodoDB.getTasks();
    const todayStr = new Date().toISOString().split('T')[0];
    const todayTasks = tasks.filter(t => t.createdAt.split('T')[0] === todayStr || t.dueDate === todayStr);
    
    let percent = 0;
    if (todayTasks.length > 0) {
      const completedToday = todayTasks.filter(t => t.completed).length;
      percent = Math.round((completedToday / todayTasks.length) * 100);
    }
    
    document.getElementById('user-completion-val').innerText = percent + '%';
    
    // Dynamic greeting/welcome
    const hours = new Date().getHours();
    let greet = "Hello, Planner!";
    if (hours < 12) greet = "Good morning, Planner! 🌅";
    else if (hours < 18) greet = "Good afternoon, Planner! ☀️";
    else greet = "Good evening, Planner! 🌙";
    
    document.getElementById('welcome-message').innerText = greet;
    
    // Date string formatting
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('today-date-string').innerText = new Date().toLocaleDateString('en-US', options);
  }

  // --- Task Modal (Create & Edit) ---
  openTaskModal(taskToEdit = null) {
    const form = document.getElementById('task-form');
    form.reset();
    
    const subContainer = document.getElementById('form-subtasks-container');
    subContainer.innerHTML = '';
    
    if (taskToEdit) {
      document.getElementById('task-modal-title').innerText = 'Edit Task';
      document.getElementById('task-edit-id').value = taskToEdit.id;
      
      document.getElementById('task-form-title').value = taskToEdit.title;
      document.getElementById('task-form-desc').value = taskToEdit.description;
      document.getElementById('task-form-due-date').value = taskToEdit.dueDate;
      document.getElementById('task-form-due-time').value = taskToEdit.dueTime;
      document.getElementById('task-form-priority').value = taskToEdit.priority;
      document.getElementById('task-form-category').value = taskToEdit.category;
      document.getElementById('task-form-recurring').value = taskToEdit.recurring;
      document.getElementById('task-form-reminder').value = taskToEdit.reminder;
      
      // Load existing subtasks for editing
      if (taskToEdit.subtasks && taskToEdit.subtasks.length > 0) {
        taskToEdit.subtasks.forEach(sub => {
          this.addSubtaskFormRow(sub.title);
        });
      }
    } else {
      document.getElementById('task-modal-title').innerText = 'Create New Task';
      document.getElementById('task-edit-id').value = '';
      
      // Pre-fill today's date
      document.getElementById('task-form-due-date').value = new Date().toISOString().split('T')[0];
    }
    
    document.getElementById('task-modal-overlay').classList.add('active');
  }

  closeTaskModal() {
    document.getElementById('task-modal-overlay').classList.remove('active');
  }

  addSubtaskFormRow(val = '') {
    const container = document.getElementById('form-subtasks-container');
    const row = document.createElement('div');
    row.className = 'form-subtask-row';
    row.innerHTML = `
      <input type="text" placeholder="Subtask title..." class="subtask-form-input" value="${val}" required>
      <button type="button" class="remove-sub-btn" onclick="this.parentElement.remove()" title="Remove Sub-task">
        <i class="fa-solid fa-xmark"></i>
      </button>
    `;
    container.appendChild(row);
  }

  saveTaskForm(event) {
    event.preventDefault();
    
    const title = document.getElementById('task-form-title').value.trim();
    const description = document.getElementById('task-form-desc').value.trim();
    const dueDate = document.getElementById('task-form-due-date').value;
    const dueTime = document.getElementById('task-form-due-time').value;
    const priority = document.getElementById('task-form-priority').value;
    const category = document.getElementById('task-form-category').value;
    const recurring = document.getElementById('task-form-recurring').value;
    const reminder = document.getElementById('task-form-reminder').value;
    
    // Extract subtask titles
    const subInputs = document.querySelectorAll('.subtask-form-input');
    const subtasks = Array.from(subInputs).map(inp => inp.value.trim()).filter(val => val !== '');
    
    const editId = document.getElementById('task-edit-id').value;
    
    if (editId) {
      // Edit mode
      const originalTask = window.TodoDB.getTasks().find(t => t.id === editId);
      
      // Preserve subtask completed states if titles haven't changed, or just reconstruct
      const updatedSubtasks = subtasks.map(subTitle => {
        const matchingOriginal = originalTask.subtasks.find(s => s.title === subTitle);
        return {
          id: matchingOriginal ? matchingOriginal.id : 'sub_' + Math.random().toString(36).substr(2, 9),
          title: subTitle,
          completed: matchingOriginal ? matchingOriginal.completed : false
        };
      });

      window.TodoDB.updateTask(editId, {
        title, description, dueDate, dueTime, priority, category, recurring, reminder,
        subtasks: updatedSubtasks
      });
      
      this.showToast(`Updated task: "${title}"`);
    } else {
      // Create mode
      window.TodoDB.addTask({
        title, description, dueDate, dueTime, priority, category, recurring, reminder, subtasks
      });
      
      this.showToast(`Created task: "${title}" 📝`);
      this.triggerSpeechSynthesis(`Task ${title} added.`);
    }

    this.playSynthSound('success');
    this.closeTaskModal();
    
    // Refresh feeds
    this.updateStatsDashboard();
    this.renderTasksFeed();
    this.renderCategoryDistribution();
    this.renderUpcomingDeadlines();
  }

  // --- Task Card Feed Renderer (5.2 Filter / Search) ---
  renderTasksFeed() {
    const tasks = window.TodoDB.getTasks();
    
    // Get filter states
    const searchQuery = document.getElementById('search-tasks-input').value.toLowerCase().trim();
    const filterPriority = document.getElementById('filter-priority-select').value;
    const filterCategory = document.getElementById('filter-category-select').value;
    const filterStatus = document.getElementById('filter-status-select').value;

    const container = document.getElementById('tasks-feed');
    container.innerHTML = '';

    // Apply Filter chains
    const filteredTasks = tasks.filter(task => {
      const matchesSearch = task.title.toLowerCase().includes(searchQuery) || 
                            task.description.toLowerCase().includes(searchQuery);
      const matchesPriority = filterPriority === 'all' || task.priority === filterPriority;
      const matchesCategory = filterCategory === 'all' || task.category === filterCategory;
      
      let matchesStatus = true;
      if (filterStatus === 'pending') matchesStatus = !task.completed;
      else if (filterStatus === 'completed') matchesStatus = task.completed;

      return matchesSearch && matchesPriority && matchesCategory && matchesStatus;
    });

    if (filteredTasks.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📂</div>
          <h3>No tasks found</h3>
          <p>Create a task or alter your search filters.</p>
        </div>
      `;
      return;
    }

    // Sort by: Incomplete first, then due date chronological
    filteredTasks.sort((a, b) => {
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate + 'T' + (a.dueTime || '00:00')) - new Date(b.dueDate + 'T' + (b.dueTime || '00:00'));
    });

    filteredTasks.forEach(task => {
      // Calculate subtask progress
      let subtasksBarHtml = '';
      if (task.subtasks && task.subtasks.length > 0) {
        const completedSubs = task.subtasks.filter(s => s.completed).length;
        const subPercent = Math.round((completedSubs / task.subtasks.length) * 100);
        
        subtasksBarHtml = `
          <div class="subtask-progress-container">
            <span>Subtasks: ${completedSubs}/${task.subtasks.length}</span>
            <div class="subtask-progress-bar">
              <div class="subtask-progress-fill" style="width: ${subPercent}%"></div>
            </div>
            <span>${subPercent}%</span>
          </div>
        `;
      }

      // Check due date display formatting
      let dateBadgeHtml = '';
      if (task.dueDate) {
        const dateObj = new Date(task.dueDate);
        const formatOptions = { month: 'short', day: 'numeric' };
        let displayStr = dateObj.toLocaleDateString('en-US', formatOptions);
        if (task.dueTime) displayStr += ` at ${task.dueTime}`;
        dateBadgeHtml = `<span class="meta-badge badge-date"><i class="fa-regular fa-calendar"></i> Due ${displayStr}</span>`;
      }

      // Recurring badge mapping
      let recurBadge = '';
      if (task.recurring && task.recurring !== 'none') {
        recurBadge = `<span class="meta-badge badge-recurring"><i class="fa-solid fa-arrows-spin"></i> ${task.recurring}</span>`;
      }

      // Collapsed or expanded subtask list content HTML
      let subtasksListHtml = '';
      if (task.subtasks && task.subtasks.length > 0) {
        subtasksListHtml = `<div class="subtasks-wrapper">`;
        task.subtasks.forEach(sub => {
          subtasksListHtml += `
            <div class="subtask-item ${sub.completed ? 'completed' : ''}">
              <div class="subtask-left">
                <input type="checkbox" ${sub.completed ? 'checked' : ''} onchange="app.toggleSubtaskStatus('${task.id}', '${sub.id}')">
                <span class="subtask-title">${sub.title}</span>
              </div>
              <button class="action-btn delete-btn" onclick="app.removeSubtask('${task.id}', '${sub.id}')" title="Delete subtask">
                <i class="fa-solid fa-trash-can" style="font-size: 0.75rem;"></i>
              </button>
            </div>
          `;
        });
        subtasksListHtml += `</div>`;
      }

      const card = document.createElement('div');
      card.className = `task-card priority-${task.priority} ${task.completed ? 'completed' : ''}`;
      card.id = `task-card-${task.id}`;
      
      card.innerHTML = `
        <div class="task-main-row">
          <label class="checkbox-container">
            <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="app.toggleTaskCompletion('${task.id}')">
            <span class="checkmark"></span>
          </label>
          
          <div class="task-content">
            <h4 class="task-title">${task.title}</h4>
            ${task.description ? `<p class="task-description">${task.description}</p>` : ''}
            
            <div class="task-meta">
              <span class="meta-badge badge-category"><i class="fa-solid fa-tag"></i> ${task.category}</span>
              ${dateBadgeHtml}
              ${recurBadge}
            </div>
            
            ${subtasksBarHtml}
          </div>
          
          <div class="task-actions">
            <button class="action-btn" onclick="app.editTask('${task.id}')" title="Edit Task"><i class="fa-regular fa-pen-to-square"></i></button>
            <button class="action-btn delete-btn" onclick="app.deleteTask('${task.id}')" title="Delete Task"><i class="fa-regular fa-trash-can"></i></button>
          </div>
        </div>
        
        ${subtasksListHtml}
      `;
      
      container.appendChild(card);
    });
  }

  // --- Interactive Task Actions ---
  toggleTaskCompletion(taskId) {
    const result = window.TodoDB.toggleTaskCompletion(taskId);
    if (result) {
      this.updateStatsDashboard();
      this.renderTasksFeed();
      this.renderCategoryDistribution();
      this.renderUpcomingDeadlines();

      this.showToast(result.notificationMsg);
      
      if (result.task.completed) {
        this.playSynthSound('success');
        this.triggerSpeechSynthesis(`Task ${result.task.title} completed!`);
      } else {
        this.playSynthSound('delete');
      }

      // If badges were unlocked, trigger overlay
      if (result.newlyUnlockedBadges && result.newlyUnlockedBadges.length > 0) {
        this.triggerBadgeUnlockOverlay(result.newlyUnlockedBadges[0]);
      }
    }
  }

  toggleSubtaskStatus(taskId, subtaskId) {
    const result = window.TodoDB.toggleSubtask(taskId, subtaskId);
    if (result) {
      this.updateStatsDashboard();
      this.renderTasksFeed();
      this.showToast(`Subtask toggled.`);
      this.playSynthSound('click');
      
      // Edge case: check if this action unlocked "subtask_slayer" badge
      const newlyUnlocked = window.TodoDB.checkAllBadgeUnlocks(result);
      if (newlyUnlocked && newlyUnlocked.length > 0) {
        this.triggerBadgeUnlockOverlay(newlyUnlocked[0]);
      }
    }
  }

  removeSubtask(taskId, subtaskId) {
    if (confirm("Delete this subtask?")) {
      window.TodoDB.deleteSubtask(taskId, subtaskId);
      this.renderTasksFeed();
      this.playSynthSound('delete');
    }
  }

  editTask(taskId) {
    const tasks = window.TodoDB.getTasks();
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      this.openTaskModal(task);
    }
  }

  deleteTask(taskId) {
    if (confirm("Move this task to the Trash Bin? You can recover it later.")) {
      window.TodoDB.deleteTask(taskId);
      this.updateStatsDashboard();
      this.renderTasksFeed();
      this.renderCategoryDistribution();
      this.renderUpcomingDeadlines();
      this.playSynthSound('delete');
      this.showToast("Task moved to trash. 🗑️");
    }
  }

  // --- Right Sidebar Widgets Rendering ---
  renderCategoryDistribution() {
    const tasks = window.TodoDB.getTasks().filter(t => !t.completed);
    const categories = window.TodoDB.getCategories();
    const container = document.getElementById('category-distribution-list');
    container.innerHTML = '';

    categories.forEach(cat => {
      const count = tasks.filter(t => t.category === cat).length;
      
      // Color selector based on name
      let colorClass = 'var(--accent-color)';
      if (cat === 'Work') colorClass = '#4dadf7';
      else if (cat === 'Study') colorClass = '#ff922b';
      else if (cat === 'Personal') colorClass = '#20c997';
      else if (cat === 'Health') colorClass = '#f06595';
      else if (cat === 'Finance') colorClass = '#cc5de8';

      const row = document.createElement('div');
      row.className = 'category-item';
      row.innerHTML = `
        <div class="category-pill">
          <span class="category-dot" style="background-color: ${colorClass}"></span>
          <span>${cat}</span>
        </div>
        <span class="category-count">${count}</span>
      `;
      container.appendChild(row);
    });
  }

  renderUpcomingDeadlines() {
    const tasks = window.TodoDB.getTasks().filter(t => !t.completed && t.dueDate);
    const container = document.getElementById('upcoming-deadlines-list');
    container.innerHTML = '';

    // Sort chronologically
    tasks.sort((a, b) => new Date(a.dueDate + 'T' + (a.dueTime || '00:00')) - new Date(b.dueDate + 'T' + (b.dueTime || '00:00')));

    // Take top 4
    const list = tasks.slice(0, 4);

    if (list.length === 0) {
      container.innerHTML = '<p style="color: var(--text-muted); font-size: 0.85rem; text-align: center; padding: 1rem 0;">No upcoming deadlines!</p>';
      return;
    }

    list.forEach(task => {
      let color = 'var(--low-priority)';
      if (task.priority === 'high') color = 'var(--high-priority)';
      else if (task.priority === 'medium') color = 'var(--medium-priority)';

      const dateObj = new Date(task.dueDate);
      const displayStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      const div = document.createElement('div');
      div.className = 'upcoming-item';
      div.innerHTML = `
        <div class="upcoming-priority-line" style="background-color: ${color}"></div>
        <div class="upcoming-info">
          <div class="upcoming-title" title="${task.title}">${task.title}</div>
          <div class="upcoming-due">Due: ${displayStr} ${task.dueTime || ''}</div>
        </div>
      `;
      container.appendChild(div);
    });
  }

  // --- Calendar View Tab Logic (5.2 Month / Details) ---
  navigateMonth(direction) {
    this.currentMonth += direction;
    if (this.currentMonth < 0) {
      this.currentMonth = 11;
      this.currentYear--;
    } else if (this.currentMonth > 11) {
      this.currentMonth = 0;
      this.currentYear++;
    }
    this.renderCalendar();
    this.playSynthSound('click');
  }

  renderCalendar() {
    const monthYearLabel = document.getElementById('calendar-month-year');
    const daysGrid = document.getElementById('calendar-days-grid');
    daysGrid.innerHTML = '';

    const firstDayIndex = new Date(this.currentYear, this.currentMonth, 1).getDay();
    const totalDays = new Date(this.currentYear, this.currentMonth + 1, 0).getDate();
    const prevMonthDays = new Date(this.currentYear, this.currentMonth, 0).getDate();

    const monthNames = [
      "January", "February", "March", "April", "May", "June", 
      "July", "August", "September", "October", "November", "December"
    ];
    
    monthYearLabel.innerText = `${monthNames[this.currentMonth]} ${this.currentYear}`;

    // Render calendar weekday headers
    const weekHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    weekHeaders.forEach(h => {
      const dayHeader = document.createElement('div');
      dayHeader.className = 'calendar-day-header';
      dayHeader.innerText = h;
      daysGrid.appendChild(dayHeader);
    });

    const tasks = window.TodoDB.getTasks();

    // 1. Render preceding month trailing dates
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dayNum = prevMonthDays - i;
      const m = this.currentMonth === 0 ? 11 : this.currentMonth - 1;
      const y = this.currentMonth === 0 ? this.currentYear - 1 : this.currentYear;
      const dateStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      
      const dayCell = this.createCalendarDayCell(dayNum, dateStr, true, tasks);
      daysGrid.appendChild(dayCell);
    }

    // 2. Render current month active dates
    const todayStr = new Date().toISOString().split('T')[0];
    for (let day = 1; day <= totalDays; day++) {
      const dateStr = `${this.currentYear}-${String(this.currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const isToday = dateStr === todayStr;
      
      const dayCell = this.createCalendarDayCell(day, dateStr, false, tasks, isToday);
      daysGrid.appendChild(dayCell);
    }

    // 3. Render next month leading dates
    const remainingCells = 42 - (firstDayIndex + totalDays); // standard 6 rows grid
    for (let day = 1; day <= remainingCells; day++) {
      const m = this.currentMonth === 11 ? 0 : this.currentMonth + 1;
      const y = this.currentMonth === 11 ? this.currentYear + 1 : this.currentYear;
      const dateStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      
      const dayCell = this.createCalendarDayCell(day, dateStr, true, tasks);
      daysGrid.appendChild(dayCell);
    }

    // Refresh selected date details view
    this.renderCalendarDetailsPane();
  }

  createCalendarDayCell(num, dateStr, isDifferentMonth, tasks, isToday = false) {
    const cell = document.createElement('div');
    cell.className = 'calendar-day';
    if (isDifferentMonth) cell.classList.add('different-month');
    if (isToday) cell.classList.add('today');
    if (dateStr === this.selectedDate) cell.classList.add('selected');
    
    cell.innerHTML = `<span class="day-number">${num}</span>`;

    // Filter tasks due on this date
    const dayTasks = tasks.filter(t => t.dueDate === dateStr);
    
    if (dayTasks.length > 0) {
      const dotsContainer = document.createElement('div');
      dotsContainer.className = 'day-dots';
      
      // Show up to 3 dots (colored based on completion and priority)
      dayTasks.slice(0, 3).forEach(task => {
        const dot = document.createElement('span');
        dot.className = 'calendar-dot';
        if (task.completed) {
          dot.classList.add('dot-completed');
        } else {
          dot.classList.add(`dot-${task.priority}`);
        }
        dotsContainer.appendChild(dot);
      });
      cell.appendChild(dotsContainer);
    }

    cell.addEventListener('click', () => {
      // Clear previous calendar selections
      document.querySelectorAll('.calendar-day').forEach(c => c.classList.remove('selected'));
      cell.classList.add('selected');
      
      this.selectedDate = dateStr;
      this.renderCalendarDetailsPane();
      this.playSynthSound('click');
    });

    return cell;
  }

  renderCalendarDetailsPane() {
    const paneTitle = document.getElementById('selected-date-title');
    const container = document.getElementById('calendar-details-task-list');
    container.innerHTML = '';

    const date = new Date(this.selectedDate);
    const dateFormatted = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    paneTitle.innerText = `Tasks on ${dateFormatted}`;

    const tasks = window.TodoDB.getTasks();
    const dayTasks = tasks.filter(t => t.dueDate === this.selectedDate);

    if (dayTasks.length === 0) {
      container.innerHTML = '<p style="color: var(--text-muted); font-size: 0.85rem; padding: 1.5rem 0; text-align: center;">No tasks scheduled for this day.</p>';
      return;
    }

    dayTasks.forEach(task => {
      const item = document.createElement('div');
      item.className = 'day-task-item';
      
      let dotColor = 'var(--text-muted)';
      if (!task.completed) {
        if (task.priority === 'high') dotColor = 'var(--high-priority)';
        else if (task.priority === 'medium') dotColor = 'var(--medium-priority)';
        else dotColor = 'var(--low-priority)';
      }

      item.innerHTML = `
        <span class="day-task-dot" style="background-color: ${dotColor}"></span>
        <span style="flex-grow: 1; ${task.completed ? 'text-decoration: line-through; opacity: 0.6;' : ''}">${task.title}</span>
        <span style="font-size: 0.75rem; color: var(--text-muted);">${task.dueTime || ''}</span>
      `;
      container.appendChild(item);
    });
  }

  // --- Rewards Tab Logic (5.9) ---
  renderRewardsPanel() {
    const stats = window.TodoDB.getStats();
    const badgesGrid = document.getElementById('rewards-badges-grid');
    badgesGrid.innerHTML = '';

    const definitions = window.TodoDB.badgeDefinitions;

    definitions.forEach(badge => {
      const isUnlocked = stats.badges.includes(badge.id);
      
      const card = document.createElement('div');
      card.className = `badge-card ${isUnlocked ? 'unlocked' : 'locked'}`;
      card.innerHTML = `
        <div class="badge-glow">${badge.icon}</div>
        <div class="badge-name">${badge.name}</div>
        <div class="badge-desc">${badge.desc}</div>
        <div class="badge-points">+${badge.points} XP</div>
      `;
      
      badgesGrid.appendChild(card);
    });
  }

  triggerBadgeUnlockOverlay(badge) {
    const popup = document.getElementById('badge-unlock-popup');
    document.getElementById('unlock-badge-icon').innerText = badge.icon;
    document.getElementById('unlock-badge-name').innerText = badge.name;
    document.getElementById('unlock-badge-desc').innerText = badge.desc;
    document.getElementById('unlock-badge-bonus').innerText = `+${badge.points} XP Points Bonus`;
    
    popup.classList.add('active');
    this.playSynthSound('unlock');
    this.triggerSpeechSynthesis(`Achievement unlocked! ${badge.name}!`);
  }

  // --- Trash Bin Tab Logic (5.3) ---
  renderTrashFeed() {
    const trash = window.TodoDB.getTrash();
    const container = document.getElementById('trash-feed');
    container.innerHTML = '';

    if (trash.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🗑️</div>
          <h3>Trash Bin is empty</h3>
          <p>Tasks you delete will show up here for recovery.</p>
        </div>
      `;
      return;
    }

    // Sort by deleted timestamp (newest deleted first)
    trash.sort((a, b) => new Date(b.deletedAt) - new Date(a.deletedAt));

    trash.forEach(task => {
      const dateObj = new Date(task.deletedAt);
      const displayStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

      const card = document.createElement('div');
      card.className = 'trash-card';
      card.innerHTML = `
        <div class="trash-info">
          <h4>${task.title}</h4>
          <span class="trash-details">Deleted on ${displayStr}</span>
        </div>
        
        <div class="task-actions">
          <button class="btn-secondary" onclick="app.restoreTask('${task.id}')" style="padding: 0.5rem 1rem; font-size: 0.8rem;" title="Restore task">
            <i class="fa-solid fa-arrow-rotate-left"></i> Restore
          </button>
          <button class="action-btn delete-btn" onclick="app.wipePermanently('${task.id}')" title="Delete Permanently">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      `;
      container.appendChild(card);
    });
  }

  restoreTask(taskId) {
    const restored = window.TodoDB.restoreTask(taskId);
    if (restored) {
      this.updateStatsDashboard();
      this.renderTrashFeed();
      this.playSynthSound('success');
      this.showToast(`Restored task "${restored.title}" (+5 points)`);
    }
  }

  wipePermanently(taskId) {
    if (confirm("Permanently erase this task? This action is irreversible.")) {
      window.TodoDB.deletePermanently(taskId);
      this.renderTrashFeed();
      this.playSynthSound('delete');
      this.showToast("Task wiped permanently.");
    }
  }

  // --- Settings Tab Logic ---
  renderSettingsCategories() {
    const categories = window.TodoDB.getCategories();
    const container = document.getElementById('settings-categories-list');
    container.innerHTML = '';

    categories.forEach(cat => {
      const chip = document.createElement('span');
      chip.className = 'meta-badge';
      chip.style.padding = '0.5rem 0.8rem';
      chip.style.fontSize = '0.85rem';
      
      const isDefault = window.TodoDB.defaultCategories.includes(cat);
      const deleteBtn = isDefault ? '' : `
        <i class="fa-solid fa-xmark" style="margin-left: 0.5rem; cursor: pointer; color: var(--high-priority);" 
           onclick="app.deleteSettingsCategory('${cat}')"></i>`;

      chip.innerHTML = `<span>${cat}</span> ${deleteBtn}`;
      container.appendChild(chip);
    });
  }

  addSettingsCategory() {
    const input = document.getElementById('new-category-input');
    const newCat = input.value.trim();
    if (!newCat) return;

    const categories = window.TodoDB.getCategories();
    if (categories.includes(newCat)) {
      this.showToast('Category already exists.');
      return;
    }

    categories.push(newCat);
    window.TodoDB.saveCategories(categories);
    window.TodoDB.addLog('Category Add', 'success', `Added category: ${newCat}`);
    
    input.value = '';
    this.renderCategoryOptions();
    this.renderSettingsCategories();
    this.playSynthSound('success');
    this.showToast(`Added category: ${newCat}`);
  }

  deleteSettingsCategory(catName) {
    if (confirm(`Remove the "${catName}" category? Tasks assigned to it will remain, but the category option will be removed.`)) {
      let categories = window.TodoDB.getCategories();
      categories = categories.filter(c => c !== catName);
      window.TodoDB.saveCategories(categories);
      window.TodoDB.addLog('Category Delete', 'success', `Removed category: ${catName}`);
      
      this.renderCategoryOptions();
      this.renderSettingsCategories();
      this.playSynthSound('delete');
      this.showToast(`Removed category: ${catName}`);
    }
  }

  // --- Simulated Cloud Sync Controllers (5.10) ---
  renderLogs() {
    const consoleLogs = document.getElementById('logs-console-window');
    if (!consoleLogs) return;
    
    consoleLogs.innerHTML = '';
    const logs = window.TodoDB.getLogs();

    logs.forEach(log => {
      const date = new Date(log.time);
      const timeStr = date.toLocaleTimeString('en-US', { hour12: false });
      
      const entry = document.createElement('div');
      entry.className = `log-entry ${log.status}`;
      entry.innerHTML = `
        <span class="log-time">[${timeStr}]</span>
        <span class="log-action">&lt;${log.action}&gt;</span>
        <span class="log-details">${log.details}</span>
      `;
      consoleLogs.appendChild(entry);
    });
  }

  runCloudSyncSimulation() {
    const btn = document.getElementById('trigger-sync-btn');
    const pBox = document.getElementById('sync-progress-container');
    const pBar = document.getElementById('sync-progress-bar-fill');
    const pLabel = document.getElementById('sync-progress-label');
    const pPercent = document.getElementById('sync-progress-percent');

    btn.disabled = true;
    pBox.classList.add('active');
    pBar.style.width = '0%';
    pPercent.innerText = '0%';
    pLabel.innerText = 'Connecting to Ayisha Cloud server...';

    window.TodoDB.simulateCloudSync(
      this.isOnline,
      (progress) => {
        pBar.style.width = `${progress}%`;
        pPercent.innerText = `${progress}%`;
        if (progress === 40) pLabel.innerText = 'Checking differences...';
        else if (progress === 80) pLabel.innerText = 'Uploading encrypted streams...';
      },
      (success, msg, unlockedBadges) => {
        btn.disabled = false;
        pBox.classList.remove('active');
        
        this.renderLogs();
        this.showToast(msg);
        
        if (success) {
          this.playSynthSound('success');
          this.updateStatsDashboard();
          if (unlockedBadges && unlockedBadges.length > 0) {
            this.triggerBadgeUnlockOverlay(unlockedBadges[0]);
          }
        } else {
          this.playSynthSound('delete');
        }
      }
    );
  }

  exportDatabaseBackup() {
    const dataStr = window.TodoDB.exportDB();
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `ayisha_todo_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    
    this.playSynthSound('success');
    this.showToast("Database backup downloaded! 💾");
    window.TodoDB.addLog('Backup Export', 'success', 'Saved backup file download.');
    this.renderLogs();
  }

  importDatabaseBackup(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target.result;
      const success = window.TodoDB.importDB(content);
      
      if (success) {
        this.updateStatsDashboard();
        this.renderTasksFeed();
        this.renderCategoryDistribution();
        this.renderUpcomingDeadlines();
        this.renderCategoryOptions();
        
        this.playSynthSound('success');
        this.showToast("Database restored successfully! 🎉");
      } else {
        this.playSynthSound('delete');
        this.showToast("Restore failed. Invalid backup file structure.");
      }
      this.renderLogs();
    };
    reader.readAsText(file);
  }

  // --- Time Skip Simulator Hook ---
  runTimeSkipSimulation() {
    const input = document.getElementById('time-skip-days-input');
    const days = parseInt(input.value);
    
    if (isNaN(days) || days <= 0) {
      this.showToast('Please enter a valid count of days.');
      return;
    }

    const result = window.TodoDB.simulateTimeSkip(days);
    
    // UI update
    this.updateStatsDashboard();
    this.renderTasksFeed();
    this.renderCategoryDistribution();
    this.renderUpcomingDeadlines();
    
    const resultsBox = document.getElementById('time-skip-results');
    resultsBox.style.display = 'block';
    resultsBox.innerHTML = `
      <div style="font-weight: bold; color: var(--medium-priority); margin-bottom: 0.5rem;">Simulation Success:</div>
      <div>• Time skipped: <b>${days} days</b> backward</div>
      <div>• Completed tasks reset: <b>${result.resets}</b> recurring task(s)</div>
      <div>• Active daily streak: <b>${result.newStreak} days</b></div>
    `;

    this.playSynthSound('success');
    this.showToast(`Simulated time skipped forward by ${days} days.`);
  }

  // --- Reminder poll checker (Speech & Alert popup) ---
  checkUpcomingReminders() {
    const tasks = window.TodoDB.getTasks().filter(t => !t.completed && t.dueDate);
    const now = new Date();

    tasks.forEach(task => {
      // Skip if task already warned about
      if (this.remindedTaskIds.has(task.id)) return;

      const dueDateTime = new Date(task.dueDate + 'T' + (task.dueTime || '00:00'));
      const diffMs = dueDateTime - now;
      const diffMins = Math.round(diffMs / (1000 * 60));

      let shouldAlert = false;
      let reasonText = '';

      if (task.reminder === '0' && diffMins <= 0 && diffMins > -3) {
        shouldAlert = true;
        reasonText = `is due now!`;
      } else if (task.reminder !== 'none') {
        const triggerMins = parseInt(task.reminder);
        if (diffMins > 0 && diffMins <= triggerMins) {
          shouldAlert = true;
          reasonText = `is due in ${diffMins} minutes!`;
        }
      }

      if (shouldAlert) {
        this.remindedTaskIds.add(task.id);
        
        // Push a browser visual alert
        this.showToast(`Reminder: "${task.title}" ${reasonText}`);
        
        // Voice synthesizer alert
        this.triggerSpeechSynthesis(`Reminder. The task, ${task.title}, ${reasonText}`);
        
        // Play synthesizer alert
        this.playSynthSound('unlock');
      }
    });
  }
}

// Instantiate and expose globally
window.app = new TodoApp();
window.addEventListener('DOMContentLoaded', () => window.app.init());
