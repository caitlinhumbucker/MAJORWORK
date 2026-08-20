/*
Timer page logic

Python sends the study and break durations to this file through
the hidden #timer-data div.

- Counts down the study timer
- Switches to the break timer when study time ends
- Shows "YOU DESERVE A BREAK" during the break
- Switches back to study time when the break ends
- Logs completed study time
*/

const timerData = document.getElementById("timer-data");
const studyMinutes = parseInt(timerData.dataset.studyMinutes, 10);
const breakMinutes = parseInt(timerData.dataset.breakMinutes, 10);

const clockDisplay = document.getElementById("timer-clock");
const modeLabel = document.getElementById("timer-mode");
const messageDisplay = document.getElementById("timer-message");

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
    if (mode === "study") {
        modeLabel.textContent = "STUDY TIME";
        messageDisplay.textContent = messageDisplay.dataset.quote;
    } else {
        modeLabel.textContent = "BREAK TIME";
        messageDisplay.textContent = "YOU DESERVE A BREAK";
    }
}


// Switch between study mode and break mode
function switchMode() {
    if (mode === "study") {
        mode = "break";
        secondsLeft = breakMinutes * 60;
    } else {
        mode = "study";
        secondsLeft = studyMinutes * 60;
    }

    updateDisplay();
}

function logStudyMinutes(minutes) {
    fetch("/log-study-minutes", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            minutes: minutes
        }),
    }).catch(function(error) {
        console.error("Couldn't log study minutes:", error);
    });
}

function tick() {
    secondsLeft = secondsLeft - 1;
    if (secondsLeft < 0) {
        if (mode === "study") {
            logStudyMinutes(studyMinutes);
        }
        switchMode();
        return;
    }
    updateDisplay();
}

messageDisplay.dataset.quote = messageDisplay.textContent;
updateDisplay();
setInterval(tick, 1000);

