// 1. Core app state.
let remainingTime = 600; 
let timerId;



// 2. DOM references.

// Screens and containers
const configScreen = document.getElementById('config-screen');
const timerScreen = document.getElementById('timer-container');

// Timer controls and elements
const timerDisplay = document.getElementById('timer-display');
const startDraftButton = document.getElementById('start-draft-button');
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



// 3. Functions

// Helpers

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
}

// Data and config

function loadDefaultProfile() {
    const profile = defaultProfiles.wizardsStandard;
    packsInput.value = profile.packs;
    picksPerPackInput.value = profile.picksPerPack;
    firstPickTimeInput.value = profile.firstPickTime;
    pickDecrementInput.value = profile.pickDecrement;
    deckReviewTimeInput.value = profile.deckReviewTime;
}

// Timer logic

function updateTimer() {
    if (remainingTime <= 0) {
        clearInterval(timerId);
        timerDisplay.innerText = "TIME!";
        return;
    }
    
    remainingTime--;
    timerDisplay.innerText = formatTime(remainingTime);
}

timerDisplay.innerText = formatTime(remainingTime);

// App flow

function showTimerScreen() {
    configScreen.style.display = 'none'; // Oculta la pantalla de configuración
    timerScreen.style.display = 'block'; // Muestra la pantalla del temporizador
}

function showConfigScreen() {
    timerScreen.style.display = 'none'; // Oculta la pantalla del temporizador
    configScreen.style.display = 'block'; // Muestra la pantalla de configuración
}

// Actions

function startDraft() {
    // 1. Read values from config form.
    const numPacks = parseInt(packsInput.value);
    const picksPerPack = parseInt(picksPerPackInput.value);
    const firstPickTime = parseInt(firstPickTimeInput.value);
    const pickDecrement = parseInt(pickDecrementInput.value);
    const reviewTime = parseInt(deckReviewTimeInput.value);

    // Debug console.log(`Packs: ${numPacks}, Pick 1 Time: ${firstPickTime}, Decrement: ${pickDecrement}`);

    if (!timerId) { // Check if the timer is not already running
        timerId = setInterval(updateTimer, 1000);
    }
    showTimerScreen();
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
    showConfigScreen();
}

// Initialization

startDraftButton.addEventListener('click', startDraft);
startButton.addEventListener('click', startDraft);
pauseButton.addEventListener('click', pause);
resetButton.addEventListener('click', reset);
wizardsProfileButton.addEventListener('click', loadDefaultProfile);