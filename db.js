/**
 * Ayisha TO-DO List - Database Utility
 * Handles LocalStorage storage, state management, gamification, and recurring task resets.
 */

class TodoDatabase {
  constructor() {
    this.STORAGE_KEYS = {
      TASKS: 'ayisha_tasks',
      TRASH: 'ayisha_trash',
      STATS: 'ayisha_stats',
      LOGS: 'ayisha_sync_logs',
      CATEGORIES: 'ayisha_categories'
    };

    this.defaultCategories = ['Work', 'Study', 'Personal', 'Health', 'Finance'];
    
    this.badgeDefinitions = [
      { id: 'first_step', name: 'First Step', desc: 'Complete your first task', icon: '🎯', points: 10 },
      { id: 'streak_3', name: 'On Fire (3d)', desc: 'Maintain a 3-day completion streak', icon: '🔥', points: 30 },
      { id: 'streak_7', name: 'Unstoppable (7d)', desc: 'Maintain a 7-day completion streak', icon: '⚡', points: 100 },
      { id: 'subtask_slayer', name: 'Subtask Slayer', desc: 'Complete a task with 3 or more subtasks', icon: '⚔️', points: 25 },
      { id: 'priority_champion', name: 'Priority Champion', desc: 'Complete 5 High Priority tasks', icon: '👑', points: 50 },
      { id: 'centurion', name: 'Centurion', desc: 'Reach 100 total task points', icon: '💯', points: 50 },
      { id: 'elite_planner', name: 'Elite Planner', desc: 'Reach 500 total task points', icon: '🏆', points: 150 },
      { id: 'clean_slate', name: 'Clean Slate', desc: 'Complete all pending tasks in your list', icon: '✨', points: 40 },
      { id: 'recycler', name: 'Green Planner', desc: 'Restore a deleted task from the trash bin', icon: '♻️', points: 15 },
      { id: 'cloud_sync', name: 'Cloud Pioneer', desc: 'Sync your tasks to the cloud', icon: '☁️', points: 20 }
    ];

    this.init();
  }

  init() {
    // Check and initialize tasks
    if (!localStorage.getItem(this.STORAGE_KEYS.TASKS)) {
      localStorage.setItem(this.STORAGE_KEYS.TASKS, JSON.stringify([]));
    }
    // Check and initialize trash
    if (!localStorage.getItem(this.STORAGE_KEYS.TRASH)) {
      localStorage.setItem(this.STORAGE_KEYS.TRASH, JSON.stringify([]));
    }
    // Check and initialize categories
    if (!localStorage.getItem(this.STORAGE_KEYS.CATEGORIES)) {
      localStorage.setItem(this.STORAGE_KEYS.CATEGORIES, JSON.stringify(this.defaultCategories));
    }
    // Check and initialize sync logs
    if (!localStorage.getItem(this.STORAGE_KEYS.LOGS)) {
      localStorage.setItem(this.STORAGE_KEYS.LOGS, JSON.stringify([
        { time: new Date().toISOString(), action: 'System Initialized', status: 'success', details: 'Local database created successfully.' }
      ]));
    }
    // Check and initialize stats
    if (!localStorage.getItem(this.STORAGE_KEYS.STATS)) {
      localStorage.setItem(this.STORAGE_KEYS.STATS, JSON.stringify({
        points: 0,
        streak: 0,
        longestStreak: 0,
        lastActiveDate: '',
        completedCount: 0,
        highPriorityCompleted: 0,
        badges: []
      }));
    }

    // Run startup checks (streak update and recurring tasks)
    this.updateStreakOnStartup();
    this.checkRecurringTasks();
  }

  // --- Helper Methods ---
  getTasks() {
    return JSON.parse(localStorage.getItem(this.STORAGE_KEYS.TASKS)) || [];
  }

  saveTasks(tasks) {
    localStorage.setItem(this.STORAGE_KEYS.TASKS, JSON.stringify(tasks));
  }

  getTrash() {
    return JSON.parse(localStorage.getItem(this.STORAGE_KEYS.TRASH)) || [];
  }

  saveTrash(trash) {
    localStorage.setItem(this.STORAGE_KEYS.TRASH, JSON.stringify(trash));
  }

  getStats() {
    return JSON.parse(localStorage.getItem(this.STORAGE_KEYS.STATS)) || {
      points: 0, streak: 0, longestStreak: 0, lastActiveDate: '', completedCount: 0, highPriorityCompleted: 0, badges: []
    };
  }

  saveStats(stats) {
    localStorage.setItem(this.STORAGE_KEYS.STATS, JSON.stringify(stats));
  }

  getCategories() {
    return JSON.parse(localStorage.getItem(this.STORAGE_KEYS.CATEGORIES)) || this.defaultCategories;
  }

  saveCategories(categories) {
    localStorage.setItem(this.STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
  }

  getLogs() {
    return JSON.parse(localStorage.getItem(this.STORAGE_KEYS.LOGS)) || [];
  }

  saveLogs(logs) {
    localStorage.setItem(this.STORAGE_KEYS.LOGS, JSON.stringify(logs));
  }

  addLog(action, status, details) {
    const logs = this.getLogs();
    logs.unshift({
      time: new Date().toISOString(),
      action,
      status,
      details
    });
    // Keep max 50 logs
    if (logs.length > 50) logs.pop();
    this.saveLogs(logs);
  }

  // --- Task Operations (5.1 - 5.4, 5.7) ---
  addTask(taskData) {
    const tasks = this.getTasks();
    const newTask = {
      id: 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      title: taskData.title || 'Untitled Task',
      description: taskData.description || '',
      dueDate: taskData.dueDate || '',
      dueTime: taskData.dueTime || '',
      priority: taskData.priority || 'medium', // low, medium, high
      category: taskData.category || 'Personal',
      reminder: taskData.reminder || 'none', // none, 5, 15, 30, 60
      completed: false,
      subtasks: taskData.subtasks ? taskData.subtasks.map(title => ({
        id: 'sub_' + Math.random().toString(36).substr(2, 9),
        title,
        completed: false
      })) : [],
      recurring: taskData.recurring || 'none', // none, daily, weekly, monthly
      lastResetDate: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString()
    };
    tasks.push(newTask);
    this.saveTasks(tasks);
    this.addLog('Add Task', 'success', `Created task: "${newTask.title}"`);
    return newTask;
  }

  updateTask(taskId, updatedFields) {
    const tasks = this.getTasks();
    const index = tasks.findIndex(t => t.id === taskId);
    if (index !== -1) {
      tasks[index] = { ...tasks[index], ...updatedFields };
      this.saveTasks(tasks);
      this.addLog('Update Task', 'success', `Updated task: "${tasks[index].title}"`);
      return tasks[index];
    }
    return null;
  }

  deleteTask(taskId) {
    const tasks = this.getTasks();
    const trash = this.getTrash();
    const taskIndex = tasks.findIndex(t => t.id === taskId);
    
    if (taskIndex !== -1) {
      const [deletedTask] = tasks.splice(taskIndex, 1);
      deletedTask.deletedAt = new Date().toISOString();
      trash.push(deletedTask);
      this.saveTasks(tasks);
      this.saveTrash(trash);
      this.addLog('Delete Task', 'success', `Moved "${deletedTask.title}" to trash.`);
      return true;
    }
    return false;
  }

  deleteTasks(taskIds) {
    let count = 0;
    taskIds.forEach(id => {
      if (this.deleteTask(id)) count++;
    });
    return count;
  }

  restoreTask(taskId) {
    const tasks = this.getTasks();
    const trash = this.getTrash();
    const trashIndex = trash.findIndex(t => t.id === taskId);

    if (trashIndex !== -1) {
      const [restoredTask] = trash.splice(trashIndex, 1);
      delete restoredTask.deletedAt;
      tasks.push(restoredTask);
      this.saveTasks(tasks);
      this.saveTrash(trash);
      
      this.addLog('Restore Task', 'success', `Restored "${restoredTask.title}" from trash.`);
      
      // Reward point/badge check for restore
      this.awardPoints(5, 'restored_task');
      this.checkBadgeUnlock('recycler');
      
      return restoredTask;
    }
    return null;
  }

  deletePermanently(taskId) {
    const trash = this.getTrash();
    const trashIndex = trash.findIndex(t => t.id === taskId);
    if (trashIndex !== -1) {
      const [removedTask] = trash.splice(trashIndex, 1);
      this.saveTrash(trash);
      this.addLog('Permanent Delete', 'success', `Permanently deleted "${removedTask.title}".`);
      return true;
    }
    return false;
  }

  emptyTrash() {
    const trash = this.getTrash();
    const count = trash.length;
    this.saveTrash([]);
    this.addLog('Empty Trash', 'success', `Permanently deleted ${count} tasks from trash.`);
    return count;
  }

  // --- Sub-task Management (5.5) ---
  toggleSubtask(taskId, subtaskId) {
    const tasks = this.getTasks();
    const taskIndex = tasks.findIndex(t => t.id === taskId);
    if (taskIndex !== -1) {
      const task = tasks[taskIndex];
      const subtask = task.subtasks.find(s => s.id === subtaskId);
      if (subtask) {
        subtask.completed = !subtask.completed;
        this.saveTasks(tasks);
        
        // Award minor points for subtask completion
        if (subtask.completed) {
          this.awardPoints(5, 'subtask_complete');
        } else {
          this.awardPoints(-5, 'subtask_incomplete');
        }
        
        this.addLog('Subtask Progress', 'success', `Toggled subtask "${subtask.title}" in "${task.title}".`);
        return task;
      }
    }
    return null;
  }

  addSubtask(taskId, title) {
    const tasks = this.getTasks();
    const taskIndex = tasks.findIndex(t => t.id === taskId);
    if (taskIndex !== -1) {
      const task = tasks[taskIndex];
      const newSub = {
        id: 'sub_' + Math.random().toString(36).substr(2, 9),
        title,
        completed: false
      };
      task.subtasks.push(newSub);
      this.saveTasks(tasks);
      this.addLog('Add Subtask', 'success', `Added subtask "${title}" to "${task.title}".`);
      return task;
    }
    return null;
  }

  deleteSubtask(taskId, subtaskId) {
    const tasks = this.getTasks();
    const taskIndex = tasks.findIndex(t => t.id === taskId);
    if (taskIndex !== -1) {
      const task = tasks[taskIndex];
      task.subtasks = task.subtasks.filter(s => s.id !== subtaskId);
      this.saveTasks(tasks);
      this.addLog('Delete Subtask', 'success', `Deleted subtask from "${task.title}".`);
      return task;
    }
    return null;
  }

  // --- Gamification & Completion Logic (5.6, 5.8, 5.9) ---
  toggleTaskCompletion(taskId) {
    const tasks = this.getTasks();
    const taskIndex = tasks.findIndex(t => t.id === taskId);
    
    if (taskIndex !== -1) {
      const task = tasks[taskIndex];
      task.completed = !task.completed;
      
      const stats = this.getStats();
      let pointsAwarded = 0;
      let notificationMsg = '';

      if (task.completed) {
        // Task completed points calculation based on priority
        let priorityPoints = 10; // medium
        if (task.priority === 'high') {
          priorityPoints = 20;
          stats.highPriorityCompleted += 1;
        } else if (task.priority === 'low') {
          priorityPoints = 5;
        }

        pointsAwarded = priorityPoints;
        stats.completedCount += 1;

        // Add 10 points bonus if all subtasks were completed (if there were any)
        if (task.subtasks.length > 0 && task.subtasks.every(s => s.completed)) {
          pointsAwarded += 10;
        }

        this.addLog('Task Completed', 'success', `Completed task: "${task.title}". Earned ${pointsAwarded} points.`);
        notificationMsg = `Completed "${task.title}"! +${pointsAwarded} pts.`;

        // Update active date and streak
        this.updateStreakOnTaskCompletion();

      } else {
        // Task marked incomplete - deduct points
        let priorityPoints = 10;
        if (task.priority === 'high') {
          priorityPoints = 20;
          stats.highPriorityCompleted = Math.max(0, stats.highPriorityCompleted - 1);
        } else if (task.priority === 'low') {
          priorityPoints = 5;
        }
        
        pointsAwarded = -priorityPoints;
        stats.completedCount = Math.max(0, stats.completedCount - 1);
        
        this.addLog('Task Incomplete', 'warning', `Marked task incomplete: "${task.title}". Deducted ${Math.abs(pointsAwarded)} points.`);
        notificationMsg = `Marked "${task.title}" incomplete. -${Math.abs(pointsAwarded)} pts.`;
      }

      this.saveTasks(tasks);
      this.saveStats(stats);
      this.awardPoints(pointsAwarded, 'task_toggle');
      
      // Perform badge unlock check and return details
      const newlyUnlockedBadges = this.checkAllBadgeUnlocks(task);

      return {
        task,
        pointsAwarded,
        notificationMsg,
        newlyUnlockedBadges
      };
    }
    return null;
  }

  awardPoints(amount, reason) {
    if (amount === 0) return;
    const stats = this.getStats();
    stats.points = Math.max(0, stats.points + amount);
    this.saveStats(stats);
  }

  // --- Streak Calculations ---
  updateStreakOnStartup() {
    const stats = this.getStats();
    const today = new Date().toISOString().split('T')[0];
    
    if (!stats.lastActiveDate) {
      return; // No completion yet, so streak is 0
    }

    const lastActive = new Date(stats.lastActiveDate);
    const currentDate = new Date(today);
    
    // Calculate difference in days
    const diffTime = Math.abs(currentDate - lastActive);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays > 1) {
      // Streak broken! (more than 1 day since last completion)
      const oldStreak = stats.streak;
      stats.streak = 0;
      this.saveStats(stats);
      if (oldStreak > 0) {
        this.addLog('Streak Reset', 'warning', `Streak broken. It has been ${diffDays} days since your last completion.`);
      }
    }
  }

  updateStreakOnTaskCompletion() {
    const stats = this.getStats();
    const today = new Date().toISOString().split('T')[0];

    if (stats.lastActiveDate === today) {
      // Already completed a task today, streak is maintained but not incremented
      return;
    }

    if (!stats.lastActiveDate) {
      // First task ever
      stats.streak = 1;
    } else {
      const lastActive = new Date(stats.lastActiveDate);
      const currentDate = new Date(today);
      const diffTime = Math.abs(currentDate - lastActive);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        // Consecutive day completion
        stats.streak += 1;
      } else if (diffDays > 1) {
        // Already reset on startup, set to 1
        stats.streak = 1;
      }
    }

    stats.lastActiveDate = today;
    if (stats.streak > stats.longestStreak) {
      stats.longestStreak = stats.streak;
    }
    
    this.saveStats(stats);
    this.addLog('Streak Active', 'success', `Daily completion streak is now ${stats.streak} day(s)!`);
  }

  // --- Gamification Badges ---
  checkAllBadgeUnlocks(lastCompletedTask = null) {
    const stats = this.getStats();
    const tasks = this.getTasks();
    const newlyUnlocked = [];

    this.badgeDefinitions.forEach(badge => {
      // Skip if already unlocked
      if (stats.badges.includes(badge.id)) return;

      let isEligible = false;

      switch(badge.id) {
        case 'first_step':
          isEligible = stats.completedCount >= 1;
          break;
        case 'streak_3':
          isEligible = stats.streak >= 3;
          break;
        case 'streak_7':
          isEligible = stats.streak >= 7;
          break;
        case 'subtask_slayer':
          if (lastCompletedTask && lastCompletedTask.completed) {
            isEligible = lastCompletedTask.subtasks.length >= 3 && lastCompletedTask.subtasks.every(s => s.completed);
          }
          break;
        case 'priority_champion':
          isEligible = stats.highPriorityCompleted >= 5;
          break;
        case 'centurion':
          isEligible = stats.points >= 100;
          break;
        case 'elite_planner':
          isEligible = stats.points >= 500;
          break;
        case 'clean_slate':
          isEligible = tasks.length > 0 && tasks.every(t => t.completed);
          break;
        case 'recycler':
          // Handled manually in restoreTask
          break;
        case 'cloud_sync':
          // Handled manually in sync triggers
          break;
      }

      if (isEligible) {
        this.unlockBadge(badge.id);
        newlyUnlocked.push(badge);
      }
    });

    return newlyUnlocked;
  }

  unlockBadge(badgeId) {
    const stats = this.getStats();
    if (!stats.badges.includes(badgeId)) {
      stats.badges.push(badgeId);
      const badgeInfo = this.badgeDefinitions.find(b => b.id === badgeId);
      const bonus = badgeInfo ? badgeInfo.points : 0;
      stats.points += bonus;
      this.saveStats(stats);
      this.addLog('Badge Unlocked', 'success', `Unlocked Badge: "${badgeInfo ? badgeInfo.name : badgeId}". Earned +${bonus} points!`);
      return true;
    }
    return false;
  }

  checkBadgeUnlock(badgeId) {
    const stats = this.getStats();
    if (!stats.badges.includes(badgeId)) {
      const unlocked = this.unlockBadge(badgeId);
      if (unlocked) {
        // Return details for alerts
        return [this.badgeDefinitions.find(b => b.id === badgeId)];
      }
    }
    return [];
  }

  // --- Routine Task Resets (5.8) ---
  checkRecurringTasks(forceReset = false) {
    const tasks = this.getTasks();
    const todayStr = new Date().toISOString().split('T')[0];
    const today = new Date(todayStr);
    let updated = false;
    let resetCount = 0;

    tasks.forEach(task => {
      if (task.recurring === 'none' || !task.completed) return;

      const lastReset = new Date(task.lastResetDate || task.createdAt.split('T')[0]);
      const diffTime = Math.abs(today - lastReset);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      let shouldReset = forceReset;

      if (!shouldReset) {
        if (task.recurring === 'daily' && diffDays >= 1) {
          shouldReset = true;
        } else if (task.recurring === 'weekly' && diffDays >= 7) {
          shouldReset = true;
        } else if (task.recurring === 'monthly' && diffDays >= 30) {
          shouldReset = true;
        }
      }

      if (shouldReset) {
        task.completed = false;
        task.lastResetDate = todayStr;
        
        // Reset subtasks if any
        if (task.subtasks) {
          task.subtasks.forEach(sub => sub.completed = false);
        }
        
        resetCount++;
        updated = true;
        this.addLog('Recurring Reset', 'success', `Automatically reset recurring task: "${task.title}" (${task.recurring}).`);
      }
    });

    if (updated) {
      this.saveTasks(tasks);
    }
    return resetCount;
  }

  // --- Time Skip Simulator for Testing Resets/Streaks ---
  simulateTimeSkip(days) {
    if (isNaN(days) || days <= 0) return;
    
    // 1. Shift task creation dates, lastResetDates, and due dates back
    const tasks = this.getTasks();
    const trash = this.getTrash();
    const stats = this.getStats();

    const shiftDateString = (dateStr, daysToShift) => {
      if (!dateStr) return '';
      const date = new Date(dateStr);
      date.setDate(date.getDate() - daysToShift);
      return date.toISOString().split('T')[0];
    };

    const shiftISOString = (isoStr, daysToShift) => {
      if (!isoStr) return '';
      const date = new Date(isoStr);
      date.setDate(date.getDate() - daysToShift);
      return date.toISOString();
    };

    // Update tasks dates
    tasks.forEach(task => {
      task.createdAt = shiftISOString(task.createdAt, days);
      task.lastResetDate = shiftDateString(task.lastResetDate, days);
      if (task.dueDate) {
        task.dueDate = shiftDateString(task.dueDate, days);
      }
    });
    this.saveTasks(tasks);

    // Update trash dates
    trash.forEach(task => {
      task.createdAt = shiftISOString(task.createdAt, days);
      task.deletedAt = shiftISOString(task.deletedAt, days);
      if (task.dueDate) {
        task.dueDate = shiftDateString(task.dueDate, days);
      }
    });
    this.saveTrash(trash);

    // Update stats active dates
    if (stats.lastActiveDate) {
      stats.lastActiveDate = shiftDateString(stats.lastActiveDate, days);
      this.saveStats(stats);
    }

    this.addLog('Time Skip Simulator', 'warning', `Simulated a time skip of ${days} day(s) backward to test recurring schedules.`);

    // Re-check startup variables with updated simulated dates
    this.updateStreakOnStartup();
    const resets = this.checkRecurringTasks(false);

    return {
      resets,
      newStreak: this.getStats().streak
    };
  }

  // --- Backup & Restore (5.10 Cloud Sync Simulation) ---
  exportDB() {
    const data = {
      tasks: this.getTasks(),
      trash: this.getTrash(),
      stats: this.getStats(),
      categories: this.getCategories(),
      logs: this.getLogs()
    };
    return JSON.stringify(data, null, 2);
  }

  importDB(jsonData) {
    try {
      const data = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;
      
      if (data.tasks) localStorage.setItem(this.STORAGE_KEYS.TASKS, JSON.stringify(data.tasks));
      if (data.trash) localStorage.setItem(this.STORAGE_KEYS.TRASH, JSON.stringify(data.trash));
      if (data.stats) localStorage.setItem(this.STORAGE_KEYS.STATS, JSON.stringify(data.stats));
      if (data.categories) localStorage.setItem(this.STORAGE_KEYS.CATEGORIES, JSON.stringify(data.categories));
      
      this.addLog('Database Import', 'success', 'Imported data state successfully.');
      
      // Update logs last
      if (data.logs) {
        const currentLogs = this.getLogs();
        const mergedLogs = [...data.logs, ...currentLogs];
        this.saveLogs(mergedLogs.slice(0, 50));
      }
      
      return true;
    } catch (e) {
      this.addLog('Database Import', 'error', 'Import failed: ' + e.message);
      return false;
    }
  }

  simulateCloudSync(isOnline, progressCallback, completionCallback) {
    if (!isOnline) {
      this.addLog('Cloud Sync Failure', 'error', 'Cannot sync. Device is offline.');
      completionCallback(false, 'Device is offline. Please connect to sync.');
      return;
    }

    this.addLog('Cloud Sync Initiated', 'success', 'Connecting to Ayisha Cloud server...');
    let progress = 0;
    
    const interval = setInterval(() => {
      progress += 20;
      progressCallback(progress);
      
      if (progress === 40) {
        this.addLog('Cloud Sync Progress', 'success', 'Comparing local differences with cloud database...');
      } else if (progress === 80) {
        this.addLog('Cloud Sync Progress', 'success', 'Uploading encrypted delta streams...');
      }
      
      if (progress >= 100) {
        clearInterval(interval);
        this.addLog('Cloud Sync Successful', 'success', 'Local data synced successfully with cloud backup.');
        
        // Award badge & points for first cloud sync
        const badgesUnlocked = this.checkBadgeUnlock('cloud_sync');
        completionCallback(true, 'Data synchronized successfully!', badgesUnlocked);
      }
    }, 400);
  }
}

// Attach TodoDatabase globally
window.TodoDB = new TodoDatabase();
