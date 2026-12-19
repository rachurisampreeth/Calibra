# Calibra

A sprint planner for a five-person engineering team. Calibra uses the team's completed tasks to forecast effort, show recurring delays and suggest work to defer. The sample data is synthetic. Its accuracy trend is a demonstration, not a performance claim.

## Run on your laptop

Use Python 3.11 or 3.12. Extract the ZIP, open a terminal inside the folder containing app.py, and run these commands.

```sh
python -m venv .venv
# macOS or Linux
source .venv/bin/activate
# On Windows PowerShell, use .venv\Scripts\Activate.ps1 instead
python -m pip install -r requirements.txt
python app.py
```

Open http://127.0.0.1:3000 in your browser. No API keys are required. All fonts and frontend assets are bundled. After installing dependencies the local workflow works offline. The interactive FastAPI reference is at /docs. Run tests with `python -m unittest -v`.

## Start here

Click **Get started** for the planner. The Calibra logo takes you home. Drag the 90,000-point knot, try the two other shapes with the arrows or pause the motion. Tap **PLAN WITH** to drop the letters and toss one before they return. Scroll through **SPRINT** for the live sprint number, or skip ahead with **How it works**.

Drag **Cali**, the little robot, or the chat header with a mouse, pen or touch. The positions are saved in this browser. Press arrow keys to move the focused robot or header. Press Home or the reset icon in the header to return both to their default positions. Escape closes the chat.

The robot opens **Cali**. Choose **Show interactions** for shortcuts, or ask about the tunnel, spiral, saved tasks, layers, timeline or chat controls. These interface questions are answered in the browser. Try “Will we fit?”, “What should move?” or “Why is Ravi’s frontend estimate higher?” The /api/help endpoint uses local rules and a fresh snapshot of SQLite for each answer. It supports planning questions and product help, has no write access and sends no chat text to external AI services. Messages live only in the current browser tab.

## Present the demo
 
A silent, captioned recording is bundled in static/walkthrough.mp4. You can also download it from Demo options.

1. Select **Get started** and open **Demo options → Reset demo data** before rehearsal if the plan has changed. This replaces local changes. Switch Memory off.
2. **0–12 seconds** — “Three of our last four sprints went over capacity. This plan looks fine. We have 25 person-days available and the team estimates 24.”
3. **12–25 seconds** — Turn Memory on. “With exactly the same ten tasks, our forecast jumps to 34.5 days. That's 38% more than we have.”
4. **25–40 seconds** — Open **Checkout redesign**. “Ravi's four recent frontend tasks took 32 days against 16 estimated. Design revisions came up every time. That's why we forecast eight days for this four-day task.” Close it.
5. **40–50 seconds** — Choose **Review 2 suggested moves**, then **Move 2 to Sprint 6**. “Two low-priority tasks free 10.5 days. That leaves the team a day of breathing room.” You can restore either task under Next sprint.
6. **50–65 seconds** — Choose **History**. “On this example team, forecasts improved from 62.2% accuracy to 95.6%. Every completed sprint becomes evidence for the next plan.”

For a live input, add a task for Ravi with an estimate of 2 days. Change Frontend to Backend in the form. The forecast changes from 4 days to 2 before you submit. To teach Calibra a new pattern, log an actual and reason on a task, then close or defer the remaining work and finish the sprint. A new sprint starts with the deferred work.

## What the planner calculates

- Task memory stores the submitted name, assignee, type, estimate, priority, actual and reason. A reason is required for a late task.
- Person memory groups finished sprints by assignee and task type. The multiplier is total actual effort divided by total original effort. The estimate times that multiplier is rounded to hundredths of a day. Without history, or with Memory off, the original estimate is used. Closed tasks use the actual time in either mode. The toggle leaves history intact.
- Team lessons count reasons on late tasks. Repeated blockers appear with mitigation advice in task details. The Memory page includes newly logged work. Forecast multipliers update only at sprint boundaries so a plan can be evaluated against its original assumptions.
- Capacity is pooled person-days. Suggested moves use open tasks in increasing priority order. Within a priority level the planner minimizes task count, then excess effort moved (greedy for groups larger than 15). It does not account for dependencies, individual schedules or parallel work.
- History uses a walk-forward evaluation. For each sprint, only earlier sprints inform its forecasts. Accuracy equals 100 times max(0, 1 − sum of absolute task errors / sum of actual days). The chart always shows historical comparisons. The initial four calibrated scores are 62.2%, 81.2%, 89.3% and 95.6%.

## Optional Hindsight Cloud and Groq

The demo defaults to local SQLite. Cloud calls are explicit so rehearsals do not consume credits or send data. For Hindsight, create a dedicated demo bank. Use its exact ID and the API base URL supplied by your provider, without /v1/default. Set these environment variables **on the server** before launching the app.

| Variable | Use |
| --- | --- |
| HINDSIGHT_BASE_URL | Hindsight API origin, including https |
| HINDSIGHT_API_KEY | Hindsight access token |
| HINDSIGHT_BANK_ID | Your demo bank ID, defaults to calibra-demo |
| GROQ_API_KEY | Optional, enables task explanations |
| GROQ_MODEL | Optional, defaults to openai/gpt-oss-120b |
| CALIBRA_DB | Optional local database path |

Use shell environment variables, for example `export HINDSIGHT_BANK_ID=calibra-demo` on macOS/Linux or `$env:HINDSIGHT_BANK_ID="calibra-demo"` on PowerShell. Do not put keys in frontend code or commit them. There is no automatic .env loader.

1. With memory on, use **Memory → Sync and reflect** after logging or finishing work. This uploads all closed tasks including names, notes, and person profiles in batches. Hindsight retains the documents, reflects on team blockers and stores a lesson. The reflection appears on the Memory page. It may take time to index. Retry if the service is still processing.
2. Open an active task and choose **Recall from Hindsight** for matching evidence tagged with the assignee and type. Cloud evidence adds context to the local calculation. A local reset leaves remote documents intact. Use a fresh bank for a different dataset.
3. With a Groq key, **Explain with Groq** sends that task and matching historical tasks to Groq for wording only. Review generated advice before presenting it. Neither service controls arithmetic.

The cloud adapter follows the [Hindsight REST specification](https://hindsight.ai/oss/openapi.json). Automated tests mock external services. Verify provider credentials, quotas and bank access before claiming a live cloud demo.

## Files and limitations

- app.py handles FastAPI, validated changes and SQLite persistence. engine.py contains the sample tasks, forecast and scheduling logic. services.py contains optional integrations. static/ holds the browser app and its locally bundled fonts and licenses.
- This is a single shared demo workspace for one server process. There is no login or tenant separation. Keep it local or behind an authenticated preview. Reset affects all users of the same database.
- The source download includes only the allowlisted project files. Your database and secrets are excluded.

## Design references

Open **Demo options → Design references** to visit the four original Instagram reels and the type reference. Calibra uses its own code for the interactions, with no embedded videos, tracking scripts or external assets from Instagram.

- [Controls and transitions, David Feldman](https://www.instagram.com/share/EKmCb-doS) inspired the memory switch, sliding navigation indicator, expanding task search and subtle pull on Add task.
- [Interface motion, David Feldman](https://www.instagram.com/share/GimD1Gfq3) inspired the circular theme change, rolling forecast, team avatar fan and confirmation checkmark.
- [UI and UX tips, David Feldman](https://www.instagram.com/share/GGDdhmQn8) informed the chart reveal, dialog focus, and immediate button feedback.
- [Interactive website effects, Ryan Naghibzadeh](https://www.instagram.com/share/P6_s77fC5) inspired the gauge segments moving away from the pointer and the short particle burst when moving work brings a sprint back within capacity.

To try the effects, hover over the team or the gauge on desktop, switch Memory off and on, then review the suggested moves. The theme control remembers your choice on this device. The app respects the system preference for reduced motion.

- [Shahed’s display type reference](https://www.instagram.com/share/H5028U_-G) shows four styles. The post provides samples without redistributable font files. Calibra uses Anton for the heavy condensed title, Big Shoulders Display for narrow lettering, slanted Orbitron for angular type and Modak for rounded lettering. Bodoni Moda Italic, Space Grotesk and Inter complete the type system.

## Where to try the interactions

Open **Demo options → Interaction guide** for links to each view. The same guide is available through Cali.

| View | What to try |
| --- | --- |
| Landing page | Scatter particles on the knot, drop and toss the headline letters, zoom through the cutout and flick past the flexible cards. |
| Sprint plan | Toggle memory to roll the gauge digits, open **See layers** and drag the rings apart. Sweep over the accuracy chart for a blueprint lens showing original and calibrated accuracy. |
| Task list | Expand search, save tasks with the liquid hearts, and choose **Saved**. Drag the filter handles to reorder, or tap a handle to move a task up. Swipe left to remove a bookmark. Hold the clear button for about one second to remove all bookmarks. The tasks stay in the plan. |
| Suggested moves | Defer the recommended tasks. Hover or tap the stack of confirmations to see what moved. |
| Memory | Drag the task tunnel, or click the gallery and turn the mouse wheel. Press Escape to return to ordinary page scrolling. Switch to **Spiral** and select a card. The arrows and arrow keys also browse tasks. Open **View actuals** for the estimate, logged effort and notes. |
| History | Use the perspective timeline and rotating score cards to compare sprints. Swipe the cards, select an adjacent score or use the arrows. Open the center score for all its tasks. |
| Throughout | Try the theme wipe, animated tab indicator, expanding dialogs and download progress. Set reduced motion on your device for a quieter view. |

The effects are integrated into planning, history and memory. The implementation uses local HTML, CSS, SVG and Canvas, with the team's task data in place of the reference photos. Bookmarks and positions are browser preferences. They do not change the shared team database. A clean install starts with sample data. The source download excludes the live SQLite database, API keys and browser preferences.
