// 1. Core app state.
let remainingTime = 600;
let timerId;
let isPaused = false;
const PHASE = {
    PICK: 'PICK',
    REVIEW: 'REVIEW',
    FINISHED: 'FINISHED'
};
let draftState = {
    currentPack: 1,
    currentPick: 1,
    totalPacks: 0,
    picksPerPack: 0,
    currentPhase: PHASE.PICK,
    draftState: true,
};



// 2. DOM references.

// Screens and containers
const configScreen = document.getElementById('config-screen');
const timerScreen = document.getElementById('timer-container');

// Timer controls and displays
const startDraftButton = document.getElementById('start-draft-button');
const pauseButton = document.getElementById('pause-button');
const resetButton = document.getElementById('reset-button');

const timerDisplay = document.getElementById('timer-display');
const statusDisplay = document.getElementById('status-display');

// Config form variables
const totalPacksInput = document.getElementById('packs');
const picksPerPackInput = document.getElementById('picks');
const firstPickTimeInput = document.getElementById('pick-1-time');
const pickDecrementInput = document.getElementById('pick-decrement');
const deckReviewTimeInput = document.getElementById('review-time');
const wizardsProfileButton = document.getElementById('wizards-profile-button');
const testProfileButton = document.getElementById('test-profile-button');

// 3. Functions

// Helpers

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
}

/**
 * Generates a simple audio tone (beep) using the Web Audio API.
 * This function requires no external sound files and is PWA-safe.
 * @param {number} frequency Tone frequency in Hz (e.g., 440).
 * @param {number} duration Tone duration in milliseconds (e.g., 200).
 */
function playBeep(frequency = 440, duration = 200) {
    // 1. Create the Audio Context
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();

    // 2. Resume context on user interaction (modern browser requirement)
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    // 3. Connect the signal chain: Oscillator -> Gain -> Speakers
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    // 4. Configure and play the tone
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);

    // Start the sound and stop it after the specified duration
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration / 1000);
}

// Data and config

function loadDefaultProfile() {
    const profile = defaultProfiles.wizardsStandard;
    totalPacksInput.value = profile.totalPacks;
    picksPerPackInput.value = profile.picksPerPack;
    firstPickTimeInput.value = profile.firstPickTime;
    pickDecrementInput.value = profile.pickDecrement;
    deckReviewTimeInput.value = profile.deckReviewTime;
}

function loadTestProfile() {
    const profile = defaultProfiles.testConfig;
    totalPacksInput.value = profile.totalPacks;
    picksPerPackInput.value = profile.picksPerPack;
    firstPickTimeInput.value = profile.firstPickTime;
    pickDecrementInput.value = profile.pickDecrement;
    deckReviewTimeInput.value = profile.deckReviewTime;
}

// Timer logic

function calculatePickTime(currentPickNumber, firstPickTime, pickDecrement) {
    const time = firstPickTime - (currentPickNumber - 1) * pickDecrement;
    return Math.max(0, time);
}

function updateTimer() {
    if (remainingTime <= 0) {
        // Call the State Machine handler when timer is over
        handlePhaseTransition();;
        return;
    }
    if (remainingTime === 1) {
        playBeep(440, 500);  // Time Up Sound (low pitch, long duration)
    } else if (remainingTime === 11) {
        playBeep(700, 100); // Soft warning (mid pitch, short tone)
    } else if (remainingTime === 6) {
        playBeep(900, 300); // High-priority alert (high pitch, longer tone)
    }

    remainingTime--;
    timerDisplay.innerText = formatTime(remainingTime);
}

function updateStatusDisplay() {
    let statusText = '';

    switch (draftState.currentPhase) {

        case PHASE.PICK:
            statusText = `Pack ${draftState.currentPack} Pick ${draftState.currentPick}`;
            break;

        case PHASE.REVIEW:
            statusText = `Pack ${draftState.currentPack} Review`;
            break;

        case PHASE.FINISHED:
            statusText = 'DRAFT COMPLETE!';
            break;

        default:
            statusText = 'Ready to Start';
            break;
    }

    statusDisplay.innerText = statusText;
}


function handlePhaseTransition() {
    // 1. Stop the timer.
    clearInterval(timerId);
    timerId = null;

    // 2. Read essential configs.
    const config = {
        firstPickTime: parseInt(firstPickTimeInput.value),
        pickDecrement: parseInt(pickDecrementInput.value),
        reviewTime: parseInt(deckReviewTimeInput.value),
    };

    let durationInSeconds = 0; // Store next timer duration.

    switch (draftState.currentPhase) {

        case PHASE.PICK:
            if (draftState.currentPick < draftState.picksPerPack) {
                // A. Next pick (pick_phase -> pick_phase)
                draftState.currentPick++;
                durationInSeconds = calculatePickTime(draftState.currentPick, config.firstPickTime, config.pickDecrement);

            } else {
                // B. Pack finished, go to review (pick_phase -> review)
                draftState.currentPhase = PHASE.REVIEW;
                durationInSeconds = config.reviewTime;
            }
            break;

        case PHASE.REVIEW:
            if (draftState.currentPack < draftState.totalPacks) {
                // D. Finish review, go to next pack (review -> pick_phase)
                draftState.currentPack++;
                draftState.currentPick = 1;
                draftState.currentPhase = PHASE.PICK;

                // Set timer duration.
                durationInSeconds = calculatePickTime(draftState.currentPick, config.firstPickTime, config.pickDecrement);
            } else {
                // E. Last review, draft over.
                draftState.currentPhase = PHASE.FINISHED;
                endDraft();
                return;
            }
            break;
        default:
            break;

            return;
    }

    console.log("ESTADO FINAL DECIDIDO:", {
        pack: draftState.currentPack,
        pick: draftState.currentPick,
        phase: draftState.currentPhase,
        nextTime: durationInSeconds
    });

    // 3. Start timer
    startTimer(durationInSeconds);
}

timerDisplay.innerText = formatTime(remainingTime);

// App flow
// 2-screen logic
function showTimerScreen() {
    configScreen.style.display = 'none';
    timerScreen.style.display = 'block';
}

function showConfigScreen() {
    timerScreen.style.display = 'none';
    configScreen.style.display = 'block';
}

// Actions

function startDraft() {
    // Read values from config form.
    const totalPacks = parseInt(totalPacksInput.value);
    const picksPerPack = parseInt(picksPerPackInput.value);
    const firstPickTime = parseInt(firstPickTimeInput.value);
    const pickDecrement = parseInt(pickDecrementInput.value);
    const reviewTime = parseInt(deckReviewTimeInput.value);

    // Reset draft progress
    draftState.currentPack = 1;
    draftState.currentPick = 1;
    draftState.totalPacks = totalPacks;
    draftState.picksPerPack = picksPerPack;
    draftState.isReviewPhase = false;
    draftState.isPaused = false;

    // Calculate first pick time
    const initialTime = calculatePickTime(draftState.currentPick, firstPickTime, pickDecrement);

    // Launch the timer
    startTimer(initialTime);
}

// --- Function to toggle the state ---
function togglePause() {
    if (timerId) {
        // SCENARIO 1: Timer is running -> PAUSE

        // 1. Stop the interval loop. Do NOT reset remainingTime.
        clearInterval(timerId);
        timerId = null;

        // 2. Update the state.
        draftState.isPaused = true;

        // 3. Optional: Update the button text to prompt the user to resume.
        pauseButton.innerText = 'Resume';
        console.log(`Timer Paused at ${remainingTime}s.`);

    } else if (draftState.isPaused) {
        // SCENARIO 2: Timer is paused -> RESUME

        // 1. Resume the countdown using the exact time saved in remainingTime.
        // We call startTimer() which manages the setInterval for us.
        startTimer(remainingTime);

        // 2. Update the state.
        isPaused = false;

        // 3. Optional: Update the button text back to 'Pause'.
        pauseButton.innerText = 'Pause';
        console.log('Timer Resumed.');
    }
}

function endDraft() {
    // 1. Stops timer
    clearInterval(timerId);
    timerId = null;

    // 2. Display message
    timerDisplay.innerText = "DRAFT COMPLETE!";

    // Waiting for user input
}

/**
 * Starts the timer with the specified duration.
 * This is the single entry point for launching the countdown loop (setInterval).
 * It receives the calculated time from the state machine logic.
 * @param {number} durationInSeconds The time limit for the current phase (Pick or Review).
 */
function startTimer(durationInSeconds) {
    // 1. Clear any previous timer to ensure only one loop is running
    clearInterval(timerId);
    timerId = null;

    // 2. Set the global remaining time with the new calculated value. 
    // This is the variable that the updateTimer() function will decrement every second.
    remainingTime = durationInSeconds;

    // 3. Update the time and draft phase displays
    timerDisplay.innerText = formatTime(remainingTime);
    updateStatusDisplay();
    // TODO: Update the display with current Pack/Pick/Phase status.

    // 4. Start the countdown loop only if the duration is greater than zero
    if (remainingTime > 0) {
        // Calls the updateTimer() function every 1000ms (1 second)
        timerId = setInterval(updateTimer, 1000);
    }

    // Ensure the timer screen is visible
    showTimerScreen();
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
pauseButton.addEventListener('click', togglePause);
resetButton.addEventListener('click', reset);
wizardsProfileButton.addEventListener('click', loadDefaultProfile);
testProfileButton.addEventListener('click', loadTestProfile);