const timer = document.getElementById('timer');
const timerSeconds = document.getElementById('timerSeconds');
const timeSlider = document.getElementById('timeSlider');
const startBtn = document.getElementById('startBtn');
const resetBtn = document.getElementById('resetBtn');
const endSound = document.getElementById('endSound');
const modal = document.getElementById('modal');
const modalCloseBtn = document.getElementById('modalCloseBtn');
const historyBtn = document.getElementById('historyBtn');
const historyModal = document.getElementById('historyModal');
const historyCloseBtn = document.getElementById('historyCloseBtn');
const historyList = document.getElementById('historyList');
const downloadExcelBtn = document.getElementById('downloadExcelBtn');
const downloadTxtBtn = document.getElementById('downloadTxtBtn');

const progressCircle = document.querySelector('.progress-ring-circle');
const progressCircleBg = document.querySelector('.progress-ring-circle-bg');
const presetButtons = document.querySelectorAll('.preset-btn');

const sedentaryToggle = document.getElementById('sedentaryToggle');
const sedentaryModal = document.getElementById('sedentaryModal');
const sedentaryCloseBtn = document.getElementById('sedentaryCloseBtn');

const soundToggle = document.getElementById('soundToggle');
const popupToggle = document.getElementById('popupToggle');

const todayMinutesEl = document.getElementById('todayMinutes');
const weekMinutesEl = document.getElementById('weekMinutes');
const monthMinutesEl = document.getElementById('monthMinutes');
const totalPomodorosEl = document.getElementById('totalPomodoros');
const streakDaysEl = document.getElementById('streakDays');

let timeLeft;
let totalTime;
let isRunning = false;
let intervalId = null;

let sessionHistory = JSON.parse(localStorage.getItem('pomodoroHistory')) || [];

let isSedentaryReminderEnabled = true;
let isSoundReminderEnabled = true;
let isPopupReminderEnabled = true;
let sedentaryInterval = 50 * 60 * 1000;
let sedentaryTimerId = null;
let lastActivityTime = Date.now();

let barChart = null;
let lineChart = null;

const radius = 130;
const circumference = 2 * Math.PI * radius;

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function formatTimeMain(seconds) {
    const mins = Math.floor(seconds / 60);
    return `${mins.toString().padStart(2, '0')}`;
}

function formatTimeSeconds(seconds) {
    const secs = seconds % 60;
    return `${secs.toString().padStart(2, '0')}`;
}

function formatDate(date) {
    return `${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getDate().toString().padStart(2, '0')}/${date.getFullYear()}`;
}

function getDateKey(date) {
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
}

function isSameDay(date1, date2) {
    return date1.getFullYear() === date2.getFullYear() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getDate() === date2.getDate();
}

function isThisWeek(date) {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);
    
    return date >= startOfWeek && date <= endOfWeek;
}

function isThisMonth(date) {
    const now = new Date();
    return date.getFullYear() === now.getFullYear() &&
           date.getMonth() === now.getMonth();
}

function parseDate(dateStr) {
    const parts = dateStr.split('/');
    const month = parseInt(parts[0], 10) - 1;
    const day = parseInt(parts[1], 10);
    const year = parseInt(parts[2], 10);
    return new Date(year, month, day);
}

function calculateStreakDays() {
    if (sessionHistory.length === 0) return 0;
    
    const datesMap = new Map();
    sessionHistory.forEach(session => {
        const date = parseDate(session.date);
        const key = getDateKey(date);
        datesMap.set(key, true);
    });
    
    const uniqueDates = Array.from(datesMap.keys()).sort().reverse();
    
    if (uniqueDates.length === 0) return 0;
    
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const todayKey = getDateKey(today);
    const yesterdayKey = getDateKey(yesterday);
    
    if (uniqueDates[0] !== todayKey && uniqueDates[0] !== yesterdayKey) {
        return 0;
    }
    
    let streak = 0;
    let checkDate = new Date(today);
    
    for (let i = 0; i < 365; i++) {
        const key = getDateKey(checkDate);
        if (datesMap.has(key)) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
        } else {
            break;
        }
    }
    
    return streak;
}

function updateDashboardStats() {
    const now = new Date();
    let todayMinutes = 0;
    let weekMinutes = 0;
    let monthMinutes = 0;
    
    sessionHistory.forEach(session => {
        const date = parseDate(session.date);
        const duration = parseInt(session.duration, 10) || 0;
        
        if (isSameDay(date, now)) {
            todayMinutes += duration;
        }
        if (isThisWeek(date)) {
            weekMinutes += duration;
        }
        if (isThisMonth(date)) {
            monthMinutes += duration;
        }
    });
    
    todayMinutesEl.textContent = todayMinutes;
    weekMinutesEl.textContent = weekMinutes;
    monthMinutesEl.textContent = monthMinutes;
    totalPomodorosEl.textContent = sessionHistory.length;
    streakDaysEl.textContent = calculateStreakDays();
}

function getLast7DaysData() {
    const labels = [];
    const minutesData = [];
    const sessionsData = [];
    
    const now = new Date();
    const dateMap = new Map();
    
    for (let i = 6; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(now.getDate() - i);
        const key = getDateKey(date);
        const label = `${date.getMonth() + 1}/${date.getDate()}`;
        
        labels.push(label);
        dateMap.set(key, { minutes: 0, sessions: 0 });
    }
    
    sessionHistory.forEach(session => {
        const date = parseDate(session.date);
        const key = getDateKey(date);
        
        if (dateMap.has(key)) {
            const duration = parseInt(session.duration, 10) || 0;
            dateMap.get(key).minutes += duration;
            dateMap.get(key).sessions += 1;
        }
    });
    
    const nowDate = new Date();
    for (let i = 6; i >= 0; i--) {
        const date = new Date(nowDate);
        date.setDate(nowDate.getDate() - i);
        const key = getDateKey(date);
        
        if (dateMap.has(key)) {
            minutesData.push(dateMap.get(key).minutes);
            sessionsData.push(dateMap.get(key).sessions);
        } else {
            minutesData.push(0);
            sessionsData.push(0);
        }
    }
    
    return { labels, minutesData, sessionsData };
}

function initCharts() {
    if (barChart) {
        barChart.destroy();
        barChart = null;
    }
    if (lineChart) {
        lineChart.destroy();
        lineChart = null;
    }
    
    const data = getLast7DaysData();
    
    const barCtx = document.getElementById('barChart').getContext('2d');
    barChart = new Chart(barCtx, {
        type: 'bar',
        data: {
            labels: data.labels,
            datasets: [{
                label: 'Focus Minutes',
                data: data.minutesData,
                backgroundColor: 'rgba(255, 255, 255, 0.3)',
                borderColor: 'rgba(255, 255, 255, 0.6)',
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: 'rgba(255, 255, 255, 0.7)',
                        font: {
                            family: 'Montserrat'
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.5)',
                        font: {
                            family: 'Montserrat'
                        }
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                },
                x: {
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.5)',
                        font: {
                            family: 'Montserrat'
                        }
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                }
            }
        }
    });
    
    const lineCtx = document.getElementById('lineChart').getContext('2d');
    lineChart = new Chart(lineCtx, {
        type: 'line',
        data: {
            labels: data.labels,
            datasets: [{
                label: 'Pomodoros Completed',
                data: data.sessionsData,
                fill: true,
                backgroundColor: 'rgba(100, 200, 150, 0.2)',
                borderColor: 'rgba(100, 200, 150, 0.8)',
                borderWidth: 2,
                tension: 0.4,
                pointBackgroundColor: 'rgba(100, 200, 150, 1)',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: 'rgba(255, 255, 255, 0.7)',
                        font: {
                            family: 'Montserrat'
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1,
                        color: 'rgba(255, 255, 255, 0.5)',
                        font: {
                            family: 'Montserrat'
                        }
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                },
                x: {
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.5)',
                        font: {
                            family: 'Montserrat'
                        }
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                }
            }
        }
    });
}

function updateCharts() {
    const data = getLast7DaysData();
    
    if (barChart) {
        barChart.data.labels = data.labels;
        barChart.data.datasets[0].data = data.minutesData;
        barChart.update();
    }
    
    if (lineChart) {
        lineChart.data.labels = data.labels;
        lineChart.data.datasets[0].data = data.sessionsData;
        lineChart.update();
    }
}

function initProgressRing() {
    progressCircle.style.strokeDasharray = `${circumference} ${circumference}`;
    progressCircle.style.strokeDashoffset = 0;
}

function updateProgressRing() {
    if (!totalTime || totalTime === 0) return;
    
    const progress = timeLeft / totalTime;
    const offset = circumference * progress;
    
    progressCircle.style.strokeDashoffset = offset;
    
    if (progress < 0.25) {
        progressCircle.style.stroke = 'rgba(255, 100, 100, 0.9)';
    } else if (progress < 0.5) {
        progressCircle.style.stroke = 'rgba(255, 200, 100, 0.9)';
    } else {
        progressCircle.style.stroke = 'rgba(255, 255, 255, 0.9)';
    }
}

function updateTimerDisplay() {
    timer.textContent = formatTimeMain(timeLeft);
    timerSeconds.textContent = formatTimeSeconds(timeLeft);
    updateProgressRing();
}

function updateTimeFromSlider() {
    timeLeft = timeSlider.value * 60;
    totalTime = timeLeft;
    updateTimerDisplay();
    updatePresetButtons(parseInt(timeSlider.value));
}

function updatePresetButtons(minutes) {
    presetButtons.forEach(btn => {
        const btnMinutes = parseInt(btn.dataset.minutes);
        if (btnMinutes === minutes) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

function setPresetTime(minutes) {
    if (isRunning) return;
    
    timeSlider.value = minutes;
    updateTimeFromSlider();
}

function saveToLocalStorage() {
    localStorage.setItem('pomodoroHistory', JSON.stringify(sessionHistory));
}

function addToHistory(duration) {
    const now = new Date();
    sessionHistory.push({
        date: formatDate(now),
        time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        duration: duration
    });
    saveToLocalStorage();
    updateDashboardStats();
    updateCharts();
}

function displayHistory() {
    historyList.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Duration</th>
                </tr>
            </thead>
            <tbody>
                ${sessionHistory.map(session => `
                    <tr>
                        <td>${session.date}</td>
                        <td>${session.time}</td>
                        <td>${session.duration} min</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    historyModal.style.display = 'flex';
}

function startTimer() {
    if (!isRunning) {
        isRunning = true;
        startBtn.textContent = 'Pause';
        timeSlider.disabled = true;
        
        presetButtons.forEach(btn => {
            btn.disabled = true;
            btn.style.opacity = '0.5';
            btn.style.cursor = 'not-allowed';
        });
        
        intervalId = setInterval(() => {
            if (timeLeft > 0) {
                timeLeft--;
                updateTimerDisplay();
                updateLastActivity();
            } else {
                clearInterval(intervalId);
                isRunning = false;
                startBtn.textContent = 'Start';
                timeSlider.disabled = false;
                
                presetButtons.forEach(btn => {
                    btn.disabled = false;
                    btn.style.opacity = '1';
                    btn.style.cursor = 'pointer';
                });
                
                addToHistory(timeSlider.value);
                
                if (isSoundReminderEnabled) {
                    endSound.play();
                }
                
                if (isPopupReminderEnabled) {
                    modal.style.display = 'flex';
                }
            }
        }, 1000);
    } else {
        clearInterval(intervalId);
        isRunning = false;
        startBtn.textContent = 'Resume';
    }
}

function resetTimer() {
    clearInterval(intervalId);
    isRunning = false;
    startBtn.textContent = 'Start';
    timeSlider.disabled = false;
    
    presetButtons.forEach(btn => {
        btn.disabled = false;
        btn.style.opacity = '1';
        btn.style.cursor = 'pointer';
    });
    
    updateTimeFromSlider();
}

function downloadExcel() {
    downloadFile('csv', 'text/csv;charset=utf-8;');
}

function downloadTxt() {
    downloadFile('txt', 'text/plain;charset=utf-8;');
}

function downloadFile(extension, mimeType) {
    const headers = ['Date', 'Time', 'Duration (minutes)'];
    let content;
    
    if (extension === 'csv') {
        content = [
            headers.join(','),
            ...sessionHistory.map(session => 
                `"${session.date}","${session.time}","${session.duration}"`
            )
        ].join('\n');
    } else {
        content = [
            headers.join('\t'),
            ...sessionHistory.map(session => 
                `${session.date}\t${session.time}\t${session.duration}`
            )
        ].join('\n');
    }

    const blob = new Blob([content], { type: mimeType });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `pomodoro-history-${formatDate(new Date())}.${extension}`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function clearHistory() {
    if (confirm('Are you sure you want to clear all history?')) {
        sessionHistory = [];
        saveToLocalStorage();
        updateDashboardStats();
        updateCharts();
        displayHistory();
    }
}

function updateLastActivity() {
    lastActivityTime = Date.now();
}

function checkSedentary() {
    if (!isSedentaryReminderEnabled) return;
    
    const timeSinceLastActivity = Date.now() - lastActivityTime;
    
    if (timeSinceLastActivity >= sedentaryInterval) {
        triggerSedentaryReminder();
    }
}

function triggerSedentaryReminder() {
    if (isRunning) return;
    
    if (isSoundReminderEnabled) {
        endSound.play();
    }
    
    if (isPopupReminderEnabled) {
        sedentaryModal.style.display = 'flex';
    }
}

function resetSedentaryTimer() {
    updateLastActivity();
}

function toggleSedentaryReminder(enabled) {
    isSedentaryReminderEnabled = enabled;
    
    if (sedentaryTimerId) {
        clearInterval(sedentaryTimerId);
        sedentaryTimerId = null;
    }
    
    if (enabled) {
        sedentaryTimerId = setInterval(checkSedentary, 60000);
    }
}

modalCloseBtn.addEventListener('click', () => {
    modal.style.display = 'none';
    endSound.pause();
    endSound.currentTime = 0;
});

historyCloseBtn.addEventListener('click', () => {
    historyModal.style.display = 'none';
});

historyBtn.addEventListener('click', displayHistory);

downloadExcelBtn.addEventListener('click', downloadExcel);
downloadTxtBtn.addEventListener('click', downloadTxt);

historyCloseBtn.insertAdjacentHTML('beforebegin', `
    <button id="clearHistoryBtn">Clear History</button>
`);

const clearHistoryBtn = document.getElementById('clearHistoryBtn');
clearHistoryBtn.addEventListener('click', clearHistory);

sedentaryCloseBtn.addEventListener('click', () => {
    sedentaryModal.style.display = 'none';
    endSound.pause();
    endSound.currentTime = 0;
    resetSedentaryTimer();
});

sedentaryToggle.addEventListener('change', (e) => {
    toggleSedentaryReminder(e.target.checked);
});

soundToggle.addEventListener('change', (e) => {
    isSoundReminderEnabled = e.target.checked;
});

popupToggle.addEventListener('change', (e) => {
    isPopupReminderEnabled = e.target.checked;
});

presetButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        const minutes = parseInt(btn.dataset.minutes);
        setPresetTime(minutes);
    });
});

document.addEventListener('click', resetSedentaryTimer);
document.addEventListener('keydown', resetSedentaryTimer);
document.addEventListener('mousemove', resetSedentaryTimer);

document.addEventListener('DOMContentLoaded', () => {
    initProgressRing();
    updateTimeFromSlider();
    updateDashboardStats();
    initCharts();
    toggleSedentaryReminder(sedentaryToggle.checked);
    
    isSoundReminderEnabled = soundToggle.checked;
    isPopupReminderEnabled = popupToggle.checked;
});

timeSlider.addEventListener('input', updateTimeFromSlider);
startBtn.addEventListener('click', startTimer);
resetBtn.addEventListener('click', resetTimer);
