// ==================== POMODORO TIMER ====================
class PomodoroTimer {
    constructor() {
        // default values (minutes -> seconds)
        this.focusTime = 25 * 60; // 25 minutes in seconds
        this.breakTime = 5 * 60;  // 5 minutes in seconds

        // if settings exist in localStorage, apply them
        try {
            const s = JSON.parse(localStorage.getItem('calmSettings') || '{}');
            if (s && s.pomodoroFocus) this.focusTime = Number(s.pomodoroFocus) * 60;
            if (s && s.pomodoroBreak) this.breakTime = Number(s.pomodoroBreak) * 60;
        } catch (e) {
            // ignore parse errors
        }

        this.timeLeft = this.focusTime;
        this.isRunning = false;
        this.isBreak = false;
        this.interval = null;
        
        this.display = document.getElementById('timerDisplay');
        this.button = document.getElementById('timerBtn');
        this.timerContainer = document.getElementById('pomodoroTimer');
        
        // Optional Today page elements
        this.todayDisplay = document.getElementById('todayTimerDisplay');
        this.todayButton = document.getElementById('todayTimerBtn');
        this.todayReset = document.getElementById('todayTimerReset');
        this.todayCard = document.getElementById('todayPomodoroCard');
        this.todayMode = document.getElementById('todayPomodoroMode');
        this.todayRing = document.querySelector('#todayPomodoro .ring');
        if (this.todayRing) {
            const r = this.todayRing.r.baseVal.value; // circle r attribute
            this.todayRingCirc = 2 * Math.PI * r;
            this.todayRing.style.strokeDasharray = this.todayRingCirc;
            this.todayRing.style.strokeDashoffset = 0;
        }

        this.button && this.button.addEventListener('click', () => this.toggle());
        this.todayButton && this.todayButton.addEventListener('click', () => this.toggle());
        this.todayReset && this.todayReset.addEventListener('click', () => this.reset());

        this.loadState();
        // ensure display reflects ring after loading state
        this.updateDisplay();
    }

    // allow runtime updates from settings UI
    setDurations(focusMinutes, breakMinutes) {
        this.focusTime = Number(focusMinutes) * 60;
        this.breakTime = Number(breakMinutes) * 60;
        // if timer is idle, reset displayed time to focus duration
        if (!this.isRunning && !this.isBreak) {
            this.timeLeft = this.focusTime;
        } else if (this.isBreak && !this.isRunning) {
            this.timeLeft = this.breakTime;
        }
        this.updateDisplay();
        this.saveState();
    }
    
    toggle() {
        if (this.isRunning) {
            this.pause();
        } else {
            this.start();
        }
    }
    
    start() {
        this.isRunning = true;
        // Update UI immediately
        this.updateDisplay();
        
        this.interval = setInterval(() => {
            this.timeLeft--;
            this.updateDisplay();
            this.saveState();
            
            if (this.timeLeft <= 0) {
                this.complete();
            }
        }, 1000);
    }
    
    pause() {
        this.isRunning = false;
        clearInterval(this.interval);
        this.saveState();
        this.updateDisplay();
    }
    
    complete() {
        this.pause();
        
        if (this.isBreak) {
            // Break is over, back to focus
            this.showNotification('Ready to focus again? 💪', 'Time to get back to work!');
            this.isBreak = false;
            this.timeLeft = this.focusTime;
            this.timerContainer && this.timerContainer.classList.remove('break-mode');
            this.todayCard && this.todayCard.classList.remove('break-mode');
        } else {
            // Focus is over, time for break
            this.showNotification('Time for a break! 🌱', 'You earned it!');
            this.isBreak = true;
            this.timeLeft = this.breakTime;
            this.timerContainer && this.timerContainer.classList.add('break-mode');
            this.todayCard && this.todayCard.classList.add('break-mode');
        }
        
        this.updateDisplay();
        this.saveState();
        
        // Auto-start next session (optional)
        // this.start();
    }

    reset() {
        this.pause();
        this.isBreak = false;
        this.timeLeft = this.focusTime;
        this.updateDisplay();
        this.saveState();
        this.timerContainer && this.timerContainer.classList.remove('break-mode');
        this.todayCard && this.todayCard.classList.remove('break-mode');
    }

    updateDisplay() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;

        if (this.display) {
            this.display.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }

        // Update focus page status
        const focusStatus = document.getElementById('focusTimerStatus');
        if (focusStatus) {
            if (this.isRunning) {
                focusStatus.textContent = this.isBreak ? 'Break time' : 'Focus mode';
            } else {
                focusStatus.textContent = 'Paused';
            }
        }

        // Update today display and buttons if present
        if (this.todayDisplay) {
            this.todayDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }

        const btnText = this.isRunning ? 'Pause' : 'Start';
        if (this.button) this.button.textContent = btnText;
        if (this.todayButton) this.todayButton.textContent = btnText;

        if (this.todayMode) {
            this.todayMode.textContent = this.isBreak ? 'Break' : 'Focus';
        }

        // Update the center sub-label inside the pomodoro card
        const todayCenterSub = document.querySelector('#todayPomodoro .pomodoro-sub');
        if (todayCenterSub) {
            todayCenterSub.textContent = this.isBreak ? 'BREAK TIME' : 'FOCUS TIME';
        }

        // Update ring progress if available
        if (this.todayRing && this.todayRingCirc) {
            const total = this.isBreak ? this.breakTime : this.focusTime;
            const elapsed = Math.max(0, total - this.timeLeft);
            const progress = total > 0 ? (elapsed / total) : 0;
            const offset = this.todayRingCirc * progress;
            this.todayRing.style.strokeDashoffset = offset;
            // color based on mode
            this.todayRing.style.stroke = this.isBreak ? '#E67E22' : '#34495E';
        }
    }
    
    showNotification(title, body) {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(title, { body, icon: '🌱' });
        }
    }
    
    saveState() {
        const state = {
            timeLeft: this.timeLeft,
            isRunning: this.isRunning,
            isBreak: this.isBreak,
            lastUpdate: Date.now()
        };
        localStorage.setItem('calmTimer', JSON.stringify(state));
    }
    
    loadState() {
        const saved = localStorage.getItem('calmTimer');
        if (saved) {
            const state = JSON.parse(saved);
            
            // Calculate time passed since last update
            const timePassed = Math.floor((Date.now() - state.lastUpdate) / 1000);
            
            this.timeLeft = Math.max(0, state.timeLeft - timePassed);
            this.isBreak = state.isBreak;
            
            if (this.isBreak) {
                this.timerContainer.classList.add('break-mode');
            }
            
            // Don't auto-resume
            this.isRunning = false;
        }
        
        this.updateDisplay();
    }
}

// Initialize timer when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.pomodoroTimer = new PomodoroTimer();
});