from flask import Flask, render_template, request, redirect, url_for
from datetime import date
import json
import os
import random

app = Flask(__name__)

DATA_FILE = os.path.join(os.path.dirname(__file__), "data.json")
QUOTES_FILE = os.path.join(os.path.dirname(__file__), "quotes.txt")

PALETTES = ["purple", "yellow", "blue"]

# Each palette's preview image, matching the actual filenames provided.
PALETTE_IMAGES = {
    "purple": "purppalete.png",
    "yellow": "yelpalete.png",
    "blue": "bluepalete.png",
}

# Timer presets shown on the home page: (label, study minutes, break minutes)
PRESETS = [
    ("Pomodoro", 25, 5),
    ("Extended Focus", 40, 8),
    ("Extended Focus", 60, 10),
    ("Extended Focus", 120, 15),
]


def load_data():
    """Read the saved app data from data.json."""
    with open(DATA_FILE, "r") as f:
        return json.load(f)


def save_data(data):
    """Write the app data back to data.json."""
    with open(DATA_FILE, "w") as f:
        json.dump(data, f, indent=2)


def load_random_quote():
    """Read quotes.txt and return one random line from it."""
    with open(QUOTES_FILE, "r") as f:
        quotes = [line.strip() for line in f if line.strip()]
    if not quotes:
        return "Keep going, you've got this."
    return random.choice(quotes)


def get_active_goals(goals):
    """Return the text of every goal that isn't marked done yet and isn't empty."""
    return [goal["text"] for goal in goals if not goal["done"] and goal["text"]]


def add_goal_from_concepts(data, concepts_text):
    """
    Turns the "concepts to work on" text from the reflection page into
    a new goal. If any goal slot is empty, it's used. If every slot is
    already full, the goal with the oldest created_date is replaced,
    so the goal list always favours what's been set most recently.
    """
    today = date.today().isoformat()
    goals = data["goals"]

    # First choice: an empty slot, nothing gets overwritten
    for goal in goals:
        if not goal["text"]:
            goal["text"] = concepts_text
            goal["done"] = False
            goal["completed_date"] = None
            goal["created_date"] = today
            return data

    # No empty slot, replace whichever goal has the oldest created_date.
    oldest_goal = min(goals, key=lambda g: g.get("created_date") or "0001-01-01")
    oldest_goal["text"] = concepts_text
    oldest_goal["done"] = False
    oldest_goal["completed_date"] = None
    oldest_goal["created_date"] = today
    return data


def update_streak(data):
    """
    Updates the streak count based on when the user last completed a
    study session. Called when the reflection form is submitted.

    - If their last session was yesterday, the streak goes up by 1,
    - If their last session was any earlier than yesterday (or there's
      no record at all), the streak resets to 1, starting fresh today.
    """
    today = date.today().isoformat()
    last_active = data.get("last_active_date")

    if last_active == today:
        pass  
    elif last_active is None:
        data["streak_days"] = 1
    else:
        last_date = date.fromisoformat(last_active)
        days_since = (date.today() - last_date).days
        if days_since == 1:
            data["streak_days"] += 1
        else:
            data["streak_days"] = 1

    data["last_active_date"] = today
    return data


def get_week_key(day=None):
    """
    Returns a string like "2026-W34" identifying which calendar week a
    date falls in (Monday to Sunday). Two dates in the same week
    always produce the same key, which is what lets add_study_minutes()
    below tell whether it's still the same week or a new one has started.
    """
    day = day or date.today()
    year, week, _ = day.isocalendar()
    return f"{year}-W{week}"


def add_study_minutes(data, minutes):
    """
    Adds completed study minutes to the weekly total. If the stored
    total is from a previous week, it resets to 0 first, so the number
    always reflects only the current week's studying.
    """
    current_week = get_week_key()
    if data.get("current_week") != current_week:
        data["weekly_minutes"] = 0
        data["current_week"] = current_week
    data["weekly_minutes"] += minutes
    return data


def clear_stale_completed_goals(data):
    """
    Goals ticked done stay visible (as a small confirmation) for the
    rest of the day they were completed. Called every time the home
    page loads: any goal that was marked done on an earlier day gets
    wiped clean, freeing up that slot for a new goal.
    """
    today = date.today().isoformat()
    changed = False
    for goal in data["goals"]:
        if goal["done"] and goal.get("completed_date") and goal["completed_date"] != today:
            goal["text"] = ""
            goal["done"] = False
            goal["completed_date"] = None
            changed = True
    if changed:
        save_data(data)
    return data


@app.route("/")
def home():
    """Home page: shows streak, weekly time, goals, palette and timer presets."""
    data = load_data()
    data = clear_stale_completed_goals(data)
    return render_template(
        "home.html",
        streak_days=data["streak_days"],
        weekly_minutes=data["weekly_minutes"],
        goals=data["goals"],
        palettes=PALETTES,
        palette_images=PALETTE_IMAGES,
        selected_palette=data["selected_palette"],
        presets=PRESETS,
    )


@app.route("/select-palette/<palette_name>")
def select_palette(palette_name):
    """Called when the user taps 'Select' under a colour swatch."""
    if palette_name in PALETTES:
        data = load_data()
        data["selected_palette"] = palette_name
        save_data(data)
    return redirect(url_for("home"))


@app.route("/edit-goal/<int:goal_id>", methods=["POST"])
def edit_goal(goal_id):
    """Called when the user submits new text for one of the goal slots."""
    new_text = request.form.get("goal_text", "").strip()
    data = load_data()
    if 0 <= goal_id < len(data["goals"]):
        data["goals"][goal_id]["text"] = new_text
        data["goals"][goal_id]["done"] = False
        data["goals"][goal_id]["completed_date"] = None
        data["goals"][goal_id]["created_date"] = date.today().isoformat() if new_text else None
        save_data(data)
    return redirect(url_for("home"))


@app.route("/toggle-goal/<int:goal_id>")
def toggle_goal(goal_id):
    """Called when the user taps the tick/cross icon to mark a goal done or not done."""
    data = load_data()
    if 0 <= goal_id < len(data["goals"]):
        goal = data["goals"][goal_id]
        goal["done"] = not goal["done"]
        goal["completed_date"] = date.today().isoformat() if goal["done"] else None
        save_data(data)
    return redirect(url_for("home"))


@app.route("/start-timer/<int:study_minutes>/<int:break_minutes>")
def start_timer(study_minutes, break_minutes):
    """
    Called when the user taps START on a preset.
    Saves the chosen duration, then sends them to the timer page.
    """
    data = load_data()
    data["timer_minutes"] = study_minutes
    data["break_minutes"] = break_minutes
    save_data(data)
    return redirect(url_for("timer_page"))


@app.route("/timer")
def timer_page():
    """Timer page: shows the countdown, the active goals, and a motivational quote."""
    data = load_data()
    return render_template(
        "timer.html",
        study_minutes=data["timer_minutes"],
        break_minutes=data["break_minutes"],
        active_goals=get_active_goals(data["goals"]),
        quote=load_random_quote(),
        selected_palette=data["selected_palette"],
    )


@app.route("/log-study-minutes", methods=["POST"])
def log_study_minutes():
    """
    Called by timer.js the moment a study block naturally counts down
    to zero. Only fires for completed study time, never for breaks,
    and never if the user exits partway through, since it's the
    countdown reaching 0 itself that triggers this, not any button.
    """
    minutes = request.json.get("minutes", 0) if request.is_json else int(request.form.get("minutes", 0))
    data = load_data()
    data = add_study_minutes(data, minutes)
    save_data(data)
    return {"weekly_minutes": data["weekly_minutes"]}


@app.route("/reflection")
def reflection_page():
    """Session reflection page: rate the session and note concepts to work on."""
    data = load_data()
    return render_template(
        "reflection.html",
        selected_palette=data["selected_palette"],
        last_rating=data["last_reflection"]["rating"],
        last_concepts=data["last_reflection"]["concepts"],
    )


@app.route("/submit-reflection", methods=["POST"])
def submit_reflection():
    """Called when the user taps Accept on the reflection page."""
    rating = request.form.get("rating", 0)
    concepts = request.form.get("concepts", "").strip()
    data = load_data()
    data["last_reflection"]["rating"] = int(rating) if rating else 0
    data["last_reflection"]["concepts"] = concepts
    data = update_streak(data)
    if concepts:
        data = add_goal_from_concepts(data, concepts)
    save_data(data)
    return redirect(url_for("home"))


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)