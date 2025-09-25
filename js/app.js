let remainingTime = 600; 
let timerId;

const timerDisplay = document.getElementById('timer-display');
const startButton = document.getElementById('start-button');
const pauseButton = document.getElementById('pause-button');
const resetButton = document.getElementById('reset-button');

// Config form variables
const packsInput = document.getElementById('packs');
const picksPerPackInput = document.getElementById('picks');
const firstPickTimeInput = document.getElementById('pick-1-time');
const pickDecrementInput = document.getElementById('pick-decrement');
const deckReviewTimeInput = document.getElementById('review-time');
const wizardsProfileButton = document.getElementById('wizards-profile-button');

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
}

function loadDefaultProfile() {
    const profile = defaultProfiles.wizardsStandard;
    packsInput.value = profile.packs;
    picksPerPackInput.value = profile.picksPerPack;
    firstPickTimeInput.value = profile.firstPickTime;
    pickDecrementInput.value = profile.pickDecrement;
    deckReviewTimeInput.value = profile.deckReviewTime;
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
wizardsProfileButton.addEventListener('click', loadDefaultProfile);

// Display the initial time
timerDisplay.innerText = formatTime(remainingTime);