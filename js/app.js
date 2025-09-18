let remainingTime = 600; 
let timerId;

const timerDisplay = document.getElementById('timer-display');
const startButton = document.getElementById('start-button');
const pauseButton = document.getElementById('pause-button');
const resetButton = document.getElementById('reset-button');

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
}

function updateTimer() {
    if (remainingTime <= 0) {
        clearInterval(timerId);
        timerDisplay.innerText = "TIME!";
        return;
    }
    
    remainingTime--;
    timerDisplay.innerText = formatTime(remainingTime);
}

function start() {
    if (!timerId) { // Check if the timer is not already running
        timerId = setInterval(updateTimer, 1000);
    }
}

function pause() {
    if (timerId) { // Check if the timer is running
        clearInterval(timerId);
        timerId = null; // Clear the timer ID
    }
}

function reset() {
    clearInterval(timerId);
    timerId = null;
    remainingTime = 600;
    timerDisplay.innerText = formatTime(remainingTime);
}

// Event listeners to handle button clicks
startButton.addEventListener('click', start);
pauseButton.addEventListener('click', pause);
resetButton.addEventListener('click', reset);

// Display the initial time
timerDisplay.innerText = formatTime(remainingTime);