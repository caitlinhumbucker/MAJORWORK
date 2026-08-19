/*
Timer page logic
-----------------
Python (in timer.html) hands the study/break minutes to this file
through the hidden #timer-data div. From there, this is all plain
JavaScript running in the browser: it counts down every second,
updates the clock, and automatically swaps between "study" and
"break" mode when the countdown hits zero.

There's no Pause or Skip button, and no on-screen "Study Time" /
"Break Time" label, the timer just runs quietly from the moment
the page loads until you tap Exit.
*/

// Read the minutes Python saved into the page's data attributes
const timerData = document.getElementById("timer-data");
const studyMinutes = parseInt(timerData.dataset.studyMinutes, 10);
const breakMinutes = parseInt(timerData.dataset.breakMinutes, 10);

// Grab the clock element we need to update
const clockDisplay = document.getElementById("timer-clock");

// State that changes as the timer runs
let mode = "study";                    // either "study" or "break", tracked internally
let secondsLeft = studyMinutes * 60;   // countdown starts in study mode

// Turns a total number of seconds into a "HH:MM:SS" string
function formatTime(totalSeconds) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    // padStart adds a leading 0 so it always shows as e.g. "05" not "5"
    return (
        String(hours).padStart(2, "0") + ":" +
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0")
    );
}

// Refreshes the clock on screen to match the current state
function updateDisplay() {
    clockDisplay.textContent = formatTime(secondsLeft);
}

// Swaps between study and break mode and resets the countdown
function switchMode() {
    mode = mode === "study" ? "break" : "study";
    secondsLeft = (mode === "study" ? studyMinutes : breakMinutes) * 60;
    updateDisplay();
}

// Tells the backend a full study block just finished, so it can add
// those minutes to the weekly total. Only called right when a STUDY
// countdown reaches zero naturally, never for breaks, and never if
// the user exits partway through (there's no button tied to this,
// only the countdown hitting 0 triggers it).
function logStudyMinutes(minutes) {
    fetch("/log-study-minutes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ minutes: minutes }),
    }).catch(function (error) {
        // If this fails (e.g. no connection), the countdown still
        // carries on as normal, it just won't have logged that block
        console.error("Couldn't log study minutes:", error);
    });
}

// Runs once every second, forever, from page load until the user exits
function tick() {
    secondsLeft = secondsLeft - 1;
    if (secondsLeft < 0) {
        if (mode === "study") {
            logStudyMinutes(studyMinutes); // a full study block just completed
        }
        switchMode();   // time's up, flip to the other mode automatically
        return;
    }
    updateDisplay();
}

// Show the correct starting number, then start counting down immediately.
// setInterval calls tick() every 1000ms (1 second) for as long as the page stays open.
updateDisplay();
setInterval(tick, 1000);