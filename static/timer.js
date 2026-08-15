/*
Timer page logic
-----------------
Python (in timer.html) hands the study/break minutes to this file
through the hidden #timer-data div. From there, this is all plain
JavaScript running in the browser: it counts down every second,
updates the page, and automatically swaps between "study" and
"break" mode when the countdown hits zero.

There's no Pause or Skip button, the timer just runs from the moment
the page loads until you tap Exit.
*/

const timerData = document.getElementById("timer-data");
const studyMinutes = parseInt(timerData.dataset.studyMinutes, 10);
const breakMinutes = parseInt(timerData.dataset.breakMinutes, 10);

const clockDisplay = document.getElementById("timer-clock");
const modeLabel = document.getElementById("timer-mode-label");

let mode = "study";
let secondsLeft = studyMinutes * 60;

function formatTime(totalSeconds) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return (
        String(hours).padStart(2, "0") + ":" +
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0")
    );
}

function updateDisplay() {
    clockDisplay.textContent = formatTime(secondsLeft);
    modeLabel.textContent = mode === "study" ? "Study Time" : "Break Time";
}

function switchMode() {
    mode = mode === "study" ? "break" : "study";
    secondsLeft = (mode === "study" ? studyMinutes : breakMinutes) * 60;
    updateDisplay();
}

function tick() {
    secondsLeft = secondsLeft - 1;
    if (secondsLeft < 0) {
        switchMode();
        return;
    }
    updateDisplay();
}

updateDisplay();
setInterval(tick, 1000);