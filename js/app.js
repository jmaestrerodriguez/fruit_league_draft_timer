// 1. Core app state.

// 1. PHASE CONSTANTS
// These fixed values define the explicit states of the draft. Use ALL CAPS for constants.
const PHASE = {
    OPEN_PACK: 'OPEN_PACK',    // Open the booster pack
    COUNT_CARDS: 'COUNT_CARDS', // Count cards before selecting
    PASS_PACK: 'PASS_PACK',     // Pass the pack to the next player
    PICK: 'PICK', // Pick the card from the pack
    REVIEW: 'REVIEW', // Review the deck between packs
    FINISHED: 'FINISHED' // Draft is finised
};

// 2. MUTABLE TIMER STATE (Encapsulates the clock's real-time status)
// Use 'let' because its properties (remainingTime, timerId, isPaused) are constantly mutated.
let timerState = {
    remainingTime: 600, // Initial default time (e.g., 10 minutes)
    timerId: null,      // Stores the ID of the setInterval loop
    isPaused: false,    // Tracks the pause/resume state
};

// 3. DRAFT CONFIGURATIONS (Default values - will be overwritten by user input)
// This serves as a container for the input values until they are read by startDraft().
// Use 'const' for the structure itself.
const DRAFT_CONFIG_DEFAULTS = { 
    totalPacks: 3,
    picksPerPack: 15,
    firstPickTime: 70,   // seconds
    pickDecrement: 5,    // seconds
    firstDeckReviewTime: 60,      // seconds
    deckReviewIncrement: 30,  // seconds
    openPackTime: 10,     // Time to open the pack
    countCardsTime: 5,      // Time to count cards
    passPackTime: 5         // Time to pass the pack
};

// This will store the draft configuration to use.
let currentDraftConfig = {}; // 

// 4. TIMELINE/EVENT QUEUE (The structural core of the draft flow)
// These variables are reassigned or incremented during the draft's lifecycle.
let timelineState = {
    draftTimeline: [], // The pre-calculated array of all draft events (the Source of Truth).
    timelineIndex: 0  // The index pointing to the currently active event in the array.
} 

// 2. DOM references.

// Screens and containers
const configScreen = document.getElementById('config-screen');
const timerScreen = document.getElementById('timer-container');

// Timer controls and displays
const startDraftButton = document.getElementById('start-draft-button');
const prevPhaseButton = document.getElementById('prev-phase-button');
const pauseButton = document.getElementById('pause-button');
const resetButton = document.getElementById('reset-button');
const nextPhaseButton = document.getElementById('next-phase-button');
const nextPickButton = document.getElementById('next-pick-button');
const prevPickButton = document.getElementById('prev-pick-button');
const nextPackButton = document.getElementById('next-pack-button');
const prevPackButton = document.getElementById('prev-pack-button');


const timerDisplay = document.getElementById('timer-display');
const phaseDisplay = document.getElementById('phase-display');
const packStatusText = document.getElementById('pack-status-text');
const pickStatusText = document.getElementById('pick-status-text');

// Draft config control and variables
const profileSelector = document.getElementById('profile-selector');

const totalPacksInput = document.getElementById('packs');
const picksPerPackInput = document.getElementById('picks');
const firstPickTimeInput = document.getElementById('pick-1-time');
const pickDecrementInput = document.getElementById('pick-decrement');
const firstDeckReviewTimeInput = document.getElementById('first-review-time');
const deckReviewIncrementInput = document.getElementById('review-increment');
const openPackTimeInput = document.getElementById('open-pack-time');
const countCardsTimeInput = document.getElementById('count-cards-time');
const passPackTimeInput = document.getElementById('pass-pack-time');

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

/**
 * Loads the predefined configuration data from the defaultProfiles object
 * and populates the input fields in the configuration form based on the selection.
 */
function loadSelectedProfile() {
    const selectedKey = profileSelector.value;

    // Check if the user selected the placeholder option (which has an empty value)
    if (!selectedKey) {
        return;
    }

    // Access the profile using the selected key (e.g., 'wizardsStandard')
    const profile = defaultProfiles[selectedKey];

    // Map the profile data to the form inputs

    totalPacksInput.value = profile.totalPacks;
    picksPerPackInput.value = profile.picksPerPack;
    firstPickTimeInput.value = profile.firstPickTime;
    pickDecrementInput.value = profile.pickDecrement;
    firstDeckReviewTimeInput.value = profile.firstDeckReviewTime;
    deckReviewIncrementInput.value = profile.deckReviewIncrement;
    openPackTimeInput.value = profile.openPackTime;
    countCardsTimeInput.value = profile.countCardsTime;
    passPackTimeInput.value = profile.passPackTime;
}

// Timer logic

function calculatePickTime(currentPickNumber, firstPickTime, pickDecrement) {
    const time = firstPickTime - (currentPickNumber - 1) * pickDecrement;
    return Math.max(3, time); // truncate minimum pick time to 3 seconds to prevent 0 and negative durations
}

/**
 * Generates the complete, ordered sequence (timeline) of all draft phases.
 * @param {number} totalPacks The total number of packs for the draft.
 * @param {number} picksPerPack The number of picks per pack.
 * @param {number} firstPickTime The time for the very first pick.
 * @param {number} pickDecrement The time to subtract from each subsequent pick.
 * @param {number} firstDeckReviewTime The time for the first deck review phase.
 * @param {number} deckReviewTime The time to add to each subsequent deck review phase.
 * @param {number} openPackTime The time to open the pack.
 * @param {number} countCardsTime The time to count the cards.
 * @param {number} passPackTime The time to pass the pack.
 * @returns {Array<Object>} The full sequence of draft events.
 */
function generateDraftTimeline(totalPacks, picksPerPack, firstPickTime, pickDecrement, firstDeckReviewTime, deckReviewIncrement,openPackTime, countCardsTime, passPackTime) {
    const timeline = [];

    // --- TEMPORARY CONSTANTS for new short phases (Can be moved to inputs later) ---

    // Loop through each pack
    for (let currentPack = 1; currentPack <= totalPacks; currentPack++) {
        
        // Add the OPEN_PACK event to the timeline
        timeline.push({
            phase: PHASE.OPEN_PACK,
            pack: currentPack,
            pick: 0,
            duration: openPackTime
        });

        // Loop through each pick (generating the PICK phase events)
        for (let currentPick = 1; currentPick <= picksPerPack; currentPick++) {

            // Add the COUNT_CARDS event to the timeline
            timeline.push({
                phase: PHASE.COUNT_CARDS,
                pack: currentPack,
                pick: currentPick,
                duration: countCardsTime // Uses the new constant
            });

            // Calculate the duration for the specific pick using the helper function
            const duration = calculatePickTime(currentPick, firstPickTime, pickDecrement);
            
            // Add the PICK event to the timeline
            timeline.push({
                phase: PHASE.PICK,
                pack: currentPack,
                pick: currentPick,
                duration: duration
            });

            // Add the PASS_PACK event to the timeline, if there are remaining cards in the pack
            if (currentPick < picksPerPack) {
                 timeline.push({
                    phase: PHASE.PASS_PACK,
                    pack: currentPack,
                    pick: currentPick, // The pick that just ended
                    duration: passPackTime // Uses the new constant
                    });
                }
            }
        if (currentPack < totalPacks) {
            
            // Calculate deck review time
            const currentReviewDuration = firstDeckReviewTime + (currentPack - 1) * deckReviewIncrement;
            
            // Add the REVIEW Phase Event after finishing each pack, except the last one, to the timeline
            timeline.push({
                phase: PHASE.REVIEW,
                pack: currentPack, 
                pick: picksPerPack, // Conceptual pick number when review starts
                duration: currentReviewDuration});
            }
    }
    
    // Add the final termination marker (This simplifies the handler logic) to the timeline
     timeline.push({
        phase: PHASE.FINISHED,
        pack: totalPacks,
        pick: picksPerPack,
        duration: 0 // Duration is zero since the draft is over
        });

    return timeline;
}

function updateTimer() {
    if (timerState.remainingTime <= 0) {
        // Call the State Machine handler when timer is over
        handlePhaseTransition();;
        return;
    }
    if (timerState.remainingTime === 1) {
        playBeep(440, 500);  // Time Up Sound (low pitch, long duration)
    } else if (timerState.remainingTime === 11) {
        playBeep(700, 100); // Soft warning (mid pitch, short tone)
    } else if (timerState.remainingTime === 6) {
        playBeep(900, 300); // High-priority alert (high pitch, longer tone)
    }

    timerState.remainingTime--;
    timerDisplay.innerText = formatTime(timerState.remainingTime);
}

/**
 * Updates the structured display (Phase, Pack, Pick lines) based on the current timeline event.
 * Reads the current state from the global timeline array.
 */
function updateStatusDisplay() {
    // 1. Get the current event object (Source of Truth)
    const currentEvent = timelineState.timeline[timelineState.index];
    
    // 2. Get the fixed total configuration
    const totalPacks = currentDraftConfig.totalPacks;
    const totalPicksPerPack = currentDraftConfig.picksPerPack;

    let phaseText = '';
    let packLineText = '';
    let pickLineText = ''; // Used for PICK phase details

    // --- Boundary and Finished State Check ---
    if (!currentEvent || currentEvent.phase === PHASE.FINISHED) {
         phaseDisplay.innerText = 'DRAFT COMPLETE!';
         packStatusText.innerText = ''; // Clear middle line
         pickStatusText.innerText = 'Press RESET to start a new draft.';
         return;
    }

    // 3. Determine status and structure based on the active PHASE
    switch (currentEvent.phase) {
        
        case PHASE.OPEN_PACK:
            phaseText = 'SETUP PHASE: OPEN PACK';
            packLineText = `Pack ${currentEvent.pack} of ${totalPacks}`;
            break;
        
        case PHASE.COUNT_CARDS:
            phaseText = 'SETUP PHASE: COUNT CARDS';
            packLineText = `Ready for Pick ${currentEvent.pick}`;
            break;

        case PHASE.PASS_PACK:
            phaseText = 'TRANSITION: PASS PACK';
            packLineText = `Pick ${currentEvent.pick} Done`;
            break;

        case PHASE.REVIEW:
            phaseText = 'DECK REVIEW';
            packLineText = `Pack ${currentEvent.pack} of ${totalPacks} Finished`;
            break;

        case PHASE.PICK:
            phaseText = 'CARD SELECTION';
            packLineText = `Pack ${currentEvent.pack} of ${totalPacks}`; // e.g., Pack 1 of 3
            pickLineText = `Pick ${currentEvent.pick} of ${totalPicksPerPack}`; // e.g., Pick 5 of 15
            break;
        
        default:
            phaseText = 'Initializing...';
            break;
    }

    // 4. Update the DOM elements based on the determined text
    phaseDisplay.innerText = phaseText;
    packStatusText.innerText = packLineText;
    
    // The Pick line is only complex during the PICK phase, otherwise it should be cleared or minimal.
    if (currentEvent.phase === PHASE.PICK) {
         pickStatusText.innerText = pickLineText;
    } else {
        // Clear the pick line during setup, review, etc.
        pickStatusText.innerText = ''; 
    }
}

/**
 * Executes the state transition logic when a timer runs out.
 * This function is the core of the FSM: it stops the current timer, 
 * advances the timeline index, and starts the next phase.
 */
function handlePhaseTransition() {
    // 1. Stop the current timer loop immediately (Crucial for clean transition)
    clearInterval(timerState.timerId);
    timerState.timerId = null;

    // 2. Advance the timeline index to the next event
    timelineState.index++; 
    
    // 3. Check if the timeline has completed (Index is out of bounds)
    if (timelineState.index >= timelineState.timeline.length) {
        // If the array is exhausted, the draft is logically over.
        return endDraft(); 
    }

    // 4. Get the next event (The Source of Truth for the new state/duration)
    const nextEvent = timelineState.timeline[timelineState.index];

    // 5. Check for the explicit FINISHED marker (Safety check)
    if (nextEvent.phase === PHASE.FINISHED) {
        return endDraft();
    }
    
    // 6. Start the timer for the new phase
    // The duration is pulled directly from the pre-calculated event data.
    startTimer(nextEvent.duration);

    // 7. Update the status display to show the new phase (Pack/Pick/Review)
    // This function will read the latest state from the timelineState.index.
    updateStatusDisplay();
}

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

/**
 * Initiates the draft process: reads user input, generates the full timeline, 
 * and starts the timer for the first event.
 */

function startDraft() {
    // 1. Read input values from the DOM
    const totalPacks = parseInt(totalPacksInput.value);
    const picksPerPack = parseInt(picksPerPackInput.value);
    const firstPickTime = parseInt(firstPickTimeInput.value);
    const pickDecrement = parseInt(pickDecrementInput.value);
    const firstDeckReviewTime = parseInt(firstDeckReviewTimeInput.value);
    const deckReviewIncrement = parseInt(deckReviewIncrementInput.value);
    const openPackTime = parseInt(openPackTimeInput.value);
    const countCardsTime = parseInt(countCardsTimeInput.value);
    const passPackTime = parseInt(passPackTimeInput.value); 

    // 1. INITIALIZE DRAFT CONFIG

    currentDraftConfig = {
        totalPacks: totalPacks,
        picksPerPack: picksPerPack,
        firstPickTime: firstPickTime, 
        pickDecrement: pickDecrement,
        firstDeckReviewTime: firstDeckReviewTime,
        deckReviewIncrement: deckReviewIncrement,
        openPackTime: openPackTime,
        countCardsTime: countCardsTime,
        passPackTime: passPackTime
    };

    // 3. GENERATE THE TIMELINE BASE ON INPUT CONFIG AND POINT TO FIRST ELEMENT

    timelineState = {
        timeline: generateDraftTimeline(
        totalPacks, picksPerPack, firstPickTime, pickDecrement, 
        firstDeckReviewTime, deckReviewIncrement,
        openPackTime, countCardsTime, passPackTime
    ), 
        index: 0,
    };

    // 4. GET THE FIRST EVENT'S DATA
    const initialEvent = timelineState.timeline[timelineState.index];

    // 5. START THE TIMER AND UPDATE DISPLAY
    // startTimer will set timerState.remainingTime and launch the clock loop.
    startTimer(initialEvent.duration); 
    
    // Switch the UI to the timer screen
    showTimerScreen();
}

// --- Function to toggle the state ---
function togglePause() {
    if (timerState.timerId) {
        // SCENARIO 1: Timer is running -> PAUSE

        // 1. Stop the interval loop. Do NOT reset timerState.remainingTime.
        clearInterval(timerState.timerId);
        timerState.timerId = null;

        // 2. Update the state.
        timerState.isPaused = true;

        // 3. Optional: Update the button text to prompt the user to resume.
        pauseButton.innerText = 'Resume';
        console.log(`Timer Paused at ${timerState.remainingTime}s.`);

    } else if (timerState.isPaused) {
        // SCENARIO 2: Timer is paused -> RESUME

        // 1. Resume the countdown using the exact time saved in timerState.remainingTime.
        // We call startTimer() which manages the setInterval for us.
        startTimer(timerState.remainingTime);

        // 2. Update the state.
        timerState.isPaused = false;

        // 3. Optional: Update the button text back to 'Pause'.
        pauseButton.innerText = 'Pause';
        console.log('Timer Resumed.');
    }
}

/**
 * Stops the current timer and advances to the next chronological event (Pick or Review).
 * This function will be triggered by a generic 'Next Step' button.
 */
function jumpToNextPhase() {
    // 1. Immediately stop the current timer (if running or paused)
    if (timerState.timerId) {
        clearInterval(timerState.timerId);
        timerState.timerId = null;
    }
    
    // 2. Clear pause state
    timerState.isPaused = false; 

    // 3. Find the index of the next chronological event (direction +1)
    // NOTE: This logic assumes a direct advance to the next element regardless of phase type.
    const nextIndex = timelineState.index + 1;

    // 4. Check boundaries
    if (nextIndex >= timelineState.timeline.length) {
        // Timeline completed, just end the draft.
        return endDraft(); 
    }
    
    // 5. Update the index and transition
    timelineState.index = nextIndex;
    
    // 6. Get the next event and start the timer
    const nextEvent = timelineState.timeline[timelineState.index];
    
    // Safety check for the final marker
    if (nextEvent.phase === PHASE.FINISHED) {
        return endDraft();
    }
    
    startTimer(nextEvent.duration);
    updateStatusDisplay();
}

/**
 * Forces the transition back to the previous event in the timeline.
 * This is tied to the 'Prev Step' button and reverses the state flow.
 */
function returnToPreviousPhase() {
    // 1. Stop the current timer (if running or paused)
    if (timerState.timerId) {
        clearInterval(timerState.timerId);
        timerState.timerId = null;
    }
    
    // 2. Clear pause state
    timerState.isPaused = false;
    
    // 3. Safety check: Cannot go back past the very start (index 0)
    if (timelineState.index <= 0) {
        console.warn("Timeline control: Cannot go back; already at the start of the draft.");
        // Optional: Update UI to show '0/0' or reset.
        return;
    }

    // 4. Set the index for REVERSAL:
    // We decrement by TWO steps. This is CRUCIAL because handlePhaseTransition() 
    // will immediately increment the index by one (index - 2 + 1 = index - 1).
    timelineState.index -= 2; 

    // 5. Trigger the FSM transition logic
    // This call advances the index to the target (N-1) and starts the timer.
    handlePhaseTransition();
    
    console.log("Timeline forcefully reverted/stepped back.");
}

/**
 * Searches the timeline array for the next or previous event of a specific phase type.
 * @param {string} targetPhase (Uses PHASE constants: PICK, REVIEW, FINISHED)
 * @param {number} direction The direction of the search (+1 for forward, -1 for backward).
 * @returns {number} The index of the target event, or -1 if the end is reached.
 */
function findEventIndex(targetPhase, direction) {
    // Start searching from the position immediately after/before the current index.
    const startIndex = timelineState.index + direction;
    
    // Check if the search is out of bounds (start or end of the array)
    if (startIndex < 0 || startIndex >= timelineState.timeline.length) {
        return -1; // End of timeline reached.
    }

    // Loop through the rest of the timeline in the specified direction
    for (let i = startIndex; i >= 0 && i < timelineState.timeline.length; i += direction) {
        
        const event = timelineState.timeline[i];

        // The logic for 'Next Pick' is slightly complex: 
        // We look for any PICK phase event.
        if (event.phase === targetPhase) {
            return i;
        }
    }
    return -1; // Target phase not found in the remaining timeline.
}



function endDraft() {
    // 1. Stops timer
    clearInterval(timerState.timerId);
    timerState.timerId = null;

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
    clearInterval(timerState.timerId);
    timerState.timerId = null;

    // 2. Set the global remaining time with the new calculated value. 
    // This is the variable that the updateTimer() function will decrement every second.
    timerState.remainingTime = durationInSeconds;

    // 3. Update the time and draft phase displays
    timerDisplay.innerText = formatTime(timerState.remainingTime);
    updateStatusDisplay();
    // TODO: Update the display with current Pack/Pick/Phase status.

    // 4. Start the countdown loop only if the duration is greater than zero
    if (timerState.remainingTime > 0) {
        // Calls the updateTimer() function every 1000ms (1 second)
        timerState.timerId = setInterval(updateTimer, 1000);
    }

    // Ensure the timer screen is visible
    showTimerScreen();
}

/**
 * Resets the entire application state, clearing the timer, the timeline,
 * and returning the user to the configuration screen.
 */
function reset() {
    // 1. TIMER LOOP CLEANUP (Stops the asynchronous countdown)
    clearInterval(timerState.timerId);
    timerState.timerId = null; 
    
    // 2. RESET MUTABLE TIMER STATE
    // Ensures the timer is not in a 'paused' state.
    timerState.isPaused = false;
    
    // 3. RESET FSM AND TIMELINE (Clears the history of the previous draft)
    // The timeline array must be emptied for the next draft.
    timelineState.timeline = []; 
    // The pointer must return to the start.
    timelineState.index = 0;      
    
    // 4. RESET DISPLAY AND REMAINING TIME
    // Sets the counter back to the official default time.
    timerState.remainingTime = DRAFT_CONFIG_DEFAULTS.firstPickTime;
    timerDisplay.innerText = formatTime(timerState.remainingTime);
    
    // 5. UI Transition
    showConfigScreen();
}

/**
 * Executes a state jump to the next/previous event of a specific phase type.
 * This is the unified function called by all jump buttons.
 * @param {string} targetPhase - The PHASE constant to search for (e.g., PHASE.COUNT_CARDS).
 * @param {number} direction - Search direction (+1 for forward, -1 for backward).
 */
function jumpToEvent(targetPhase, direction) {
    // 1. Find the target index using the search helper
    const targetIndex = findEventIndex(targetPhase, direction); 

    // 2. Boundary Check: If the target wasn't found (returns -1) or is out of bounds, end the draft.
    if (targetIndex === -1 || targetIndex >= timelineState.timeline.length) {
        console.warn(`Jump failed. Target phase ${targetPhase} not found in this direction.`);
        return endDraft(); 
    }

    // 3. State Cleanup: Stop the clock and clear pause state.
    if (timerState.timerId) { clearInterval(timerState.timerId); }
    timerState.timerId = null;
    timerState.isPaused = false; 

    // 4. CRITICAL INDEX MANIPULATION (The Symmetric Trick): 
    // We set the index to the position BEFORE the target. 
    // This is because handlePhaseTransition() will immediately execute an index++.
    // Target Index (N) -> Set Index to (N-1) -> Handler runs (N-1 + 1 = N)
    timelineState.index = targetIndex - 1; 

    // 5. Trigger FSM: Execute the transition logic.
    // This advances the index to the final target (N) and starts the timer.
    handlePhaseTransition();
    
    console.log(`Timeline jumped to index ${targetIndex}.`);
}

/**
 * Searches the timeline array for the next or previous event of a specific phase type.
 * This is the helper function for the advanced Jump/Skip controls.
 * @param {string} targetPhase - The PHASE constant to search for (e.g., PHASE.PICK).
 * @param {number} direction - Search direction (+1 for forward, -1 for backward).
 * @returns {number} The index of the target event, or -1 if the end is reached.
 */
function findEventIndex(targetPhase, direction) {
    // Start searching from the position immediately after/before the current index.
    // This ensures we don't return the current phase as the 'next' phase.
    const startIndex = timelineState.index + direction;
    
    // Loop through the timeline in the specified direction
    // The loop continues as long as 'i' stays within the array boundaries (0 to length - 1).
    for (let i = startIndex; i >= 0 && i < timelineState.timeline.length; i += direction) {
        
        const event = timelineState.timeline[i];

        // Check if the phase matches the target (e.g., PHASE.REVIEW)
        if (event.phase === targetPhase) {
            return i;
        }
        
        // Optional safety break: if we pass the array limits without a match, we exit.
        // This is mainly handled by the loop condition, but good for defensive coding.
    }
    
    // Target phase not found in the remaining timeline.
    return -1; 
}

// Initialization

startDraftButton.addEventListener('click', startDraft);
profileSelector.addEventListener('change', loadSelectedProfile); 

pauseButton.addEventListener('click', togglePause);
resetButton.addEventListener('click', reset);
nextPhaseButton.addEventListener('click', jumpToNextPhase);
prevPhaseButton.addEventListener('click', returnToPreviousPhase);
nextPickButton.addEventListener('click', () => jumpToEvent(PHASE.COUNT_CARDS, 1));
prevPickButton.addEventListener('click', () => jumpToEvent(PHASE.COUNT_CARDS, -1));
nextPackButton.addEventListener('click', () => jumpToEvent(PHASE.OPEN_PACK, 1));
prevPackButton.addEventListener('click', () => jumpToEvent(PHASE.OPEN_PACK, -1));