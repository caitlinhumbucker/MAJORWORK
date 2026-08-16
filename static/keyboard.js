
const KEY_ROWS = [
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
    ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
    ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
    ["z", "x", "c", "v", "b", "n", "m", ",", ".", "'"],
];

let currentInput = null;

function buildKeyboard() {
    const keyboard = document.getElementById("onscreen-keyboard");
    if (!keyboard) return;

    KEY_ROWS.forEach(function (row) {
        const rowDiv = document.createElement("div");
        rowDiv.className = "keyboard-row";

        row.forEach(function (char) {
            const key = document.createElement("button");
            key.type = "button";
            key.className = "keyboard-key";
            key.textContent = char;
            key.addEventListener("mousedown", function (e) {
                e.preventDefault();
                insertAtCursor(char);
            });
            rowDiv.appendChild(key);
        });

        keyboard.appendChild(rowDiv);
    });

    const bottomRow = document.createElement("div");
    bottomRow.className = "keyboard-row";

    const spaceKey = document.createElement("button");
    spaceKey.type = "button";
    spaceKey.className = "keyboard-key keyboard-key-space";
    spaceKey.textContent = "space";
    spaceKey.addEventListener("mousedown", function (e) {
        e.preventDefault();
        insertAtCursor(" ");
    });

    const backspaceKey = document.createElement("button");
    backspaceKey.type = "button";
    backspaceKey.className = "keyboard-key keyboard-key-wide";
    backspaceKey.textContent = "\u232B";
    backspaceKey.addEventListener("mousedown", function (e) {
        e.preventDefault();
        deleteAtCursor();
    });

    const hideKey = document.createElement("button");
    hideKey.type = "button";
    hideKey.className = "keyboard-key keyboard-key-wide";
    hideKey.textContent = "Hide";
    hideKey.addEventListener("mousedown", function (e) {
        e.preventDefault();
        hideKeyboard();
    });

    bottomRow.appendChild(backspaceKey);
    bottomRow.appendChild(spaceKey);
    bottomRow.appendChild(hideKey);
    keyboard.appendChild(bottomRow);
}

function insertAtCursor(char) {
    if (!currentInput) return;
    const start = currentInput.selectionStart;
    const end = currentInput.selectionEnd;
    const value = currentInput.value;
    currentInput.value = value.slice(0, start) + char + value.slice(end);
    currentInput.selectionStart = currentInput.selectionEnd = start + char.length;
    currentInput.focus();
}

function deleteAtCursor() {
    if (!currentInput) return;
    const start = currentInput.selectionStart;
    const end = currentInput.selectionEnd;
    const value = currentInput.value;
    if (start === end && start > 0) {
        currentInput.value = value.slice(0, start - 1) + value.slice(end);
        currentInput.selectionStart = currentInput.selectionEnd = start - 1;
    } else {
        currentInput.value = value.slice(0, start) + value.slice(end);
        currentInput.selectionStart = currentInput.selectionEnd = start;
    }
    currentInput.focus();
}

function showKeyboard(inputElement) {
    currentInput = inputElement;
    document.getElementById("onscreen-keyboard").classList.add("keyboard-visible");
}

function hideKeyboard() {
    currentInput = null;
    document.getElementById("onscreen-keyboard").classList.remove("keyboard-visible");
}

function setupInputListeners() {
    const fields = document.querySelectorAll("input[type='text'], textarea");
    fields.forEach(function (field) {
        field.addEventListener("focus", function () {
            showKeyboard(field);
        });
    });

    document.addEventListener("mousedown", function (e) {
        const keyboard = document.getElementById("onscreen-keyboard");
        const isField = e.target.matches("input[type='text'], textarea");
        const isKeyboard = keyboard.contains(e.target);
        if (!isField && !isKeyboard) {
            hideKeyboard();
        }
    });
}

buildKeyboard();
setupInputListeners();