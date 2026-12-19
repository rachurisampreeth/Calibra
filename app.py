"""Calibra single-team demo. Run from the project directory with python app.py."""
import io
import re
import json
import os
from pathlib import Path
import sqlite3
import threading
import zipfile

import httpx
from fastapi import FastAPI, HTTPException, Response
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

from engine import TEAM, TYPES, PRIORITIES, dashboard, key, seed
import services

ROOT = Path(__file__).resolve().parent
DB = os.getenv("CALIBRA_DB", str(ROOT/"calibra.sqlite3"))
app = FastAPI(title="Calibra")
app.mount("/static", StaticFiles(directory=ROOT/"static"))
lock = threading.Lock()


def load():
    with sqlite3.connect(DB) as conn:
        conn.execute("CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY, body TEXT)")
        row = conn.execute("SELECT body FROM workspace WHERE id=1").fetchone()
        if row:
            return json.loads(row[0])
        state = seed()
        conn.execute("INSERT INTO workspace VALUES (1,?)", (json.dumps(state),))
        return state


def save(state):
    with sqlite3.connect(DB) as conn:
        conn.execute("UPDATE workspace SET body=? WHERE id=1", (json.dumps(state),))


@app.get("/")
def home():
    return FileResponse(ROOT/"static/index.html")


@app.get("/source.zip")
def source():
    # Allowlist prevents local task data, keys and logs from being exported.
    files = ["app.py","engine.py","services.py","requirements.txt","README.md","test_app.py",
             "static/index.html","static/app.js","static/style.css","static/inter.woff2",
             "static/Inter-license.txt","static/walkthrough.mp4",".gitignore",
             "static/studio.js","static/studio.css","static/anton.woff2","static/anton.txt",
             "static/bodoni.woff2","static/bodonimoda.txt","static/space.woff2","static/spacegrotesk.txt",
             "static/modak.woff2","static/modak.txt","static/orbitron.woff2","static/orbitron.txt",
             "static/big-shoulders-display.woff2","static/bigshoulders.txt"]
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name in files:
            z.write(ROOT/name, "calibra/"+name)
    return Response(buf.getvalue(), media_type="application/zip",
                    headers={"Content-Disposition":'attachment; filename="Calibra.zip"'})


@app.get("/api/plan")
def plan(memory: bool = True):
    with lock:
        return {**dashboard(load(),memory), "services":services.available()}


class Change(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, allow_inf_nan=False, extra="forbid")
    revision: int
    memory: bool = True
    id: int | None = None
    title: str = Field("", max_length=85)
    owner: str = ""
    kind: str = ""
    priority: str = "Medium"
    days: float | None = Field(None, ge=0.01, le=10000, multiple_of=0.01)
    reason: str = Field("", max_length=200)


def check(condition, message, code=400):
    if not condition:
        raise HTTPException(code, message)


@app.post("/api/change/{action}")
def change(action: str, body: Change):
    with lock:
        state = load()
        check(state["revision"] == body.revision, "Plan changed. Refresh and try again.", 409)
        tasks, s = state["tasks"], state["current"]
        task = next((t for t in tasks if t["id"] == body.id), None)
        if action == "reset":
            state = seed()
        elif action == "capacity":
            check(body.days, "Enter a capacity.")
            state["caps"][-1] = body.days
        elif action == "add":
            check(body.title and body.days and body.owner in TEAM and body.kind in TYPES and
                  body.priority in PRIORITIES, "Check task details.")
            tasks.append(dict(id=len(tasks)+1, sprint=s, owner=body.owner, kind=body.kind, est=body.days,
                              priority=body.priority, title=body.title, actual=None, reason=""))
        elif action in ("close","defer","restore"):
            check(task and not task["actual"] and task["sprint"] == s+(action=="restore"), "Task unavailable.")
            if action == "close":
                check(body.days and (body.reason or body.days <= task["est"]), "Enter a reason for the delay.")
                task.update(actual=body.days, reason=body.reason or "Within estimate")
            else:
                task["sprint"] = s if action=="restore" else s+1
        elif action == "move":
            moves = dashboard(state,body.memory)["moves"]
            check(moves, "No moves needed.")
            for t in tasks:
                if t["id"] in moves:
                    t["sprint"] = s+1
        elif action == "finish":
            pending = [t for t in tasks if t["sprint"]==s]
            check(pending and all(t["actual"] for t in pending), "Log all actuals first.")
            state["current"] += 1
            state["caps"].append(state["caps"][-1])
        else:
            raise HTTPException(404, "Unknown action.")
        state["revision"] = body.revision+1
        save(state)
        return {"ok": True}


@app.post("/api/agent/{action}")
def agent(action: str, body: Change):
    with lock:
        state = load()
    check(state["revision"] == body.revision, "Refresh before using the agent.", 409)
    check(action in ("sync","recall","explain") and body.memory, "Enable memory first.")
    check(services.available()["groq" if action=="explain" else "hindsight"], "Service not configured.")
    try:
        if action == "sync":
            result = services.retain_and_reflect(state)
            with lock:
                check(load()["revision"] == body.revision, "Plan changed. Sync again.", 409)
                state["cloud"] = result
                save(state)
            return result
        d = dashboard(state)
        t = next((t for t in d["tasks"] if t["id"] == body.id),None)
        check(t, "Unknown task.")
        if action == "recall":
            return services.recall(t)
        return services.explain(t,[h for h in d["history"] if key(h)==key(t)])
    except (httpx.HTTPError, ValueError, KeyError, IndexError):
        raise HTTPException(502,"Service unavailable or still processing. Local forecasts remain available.")


class Question(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    message: str = Field(min_length=1, max_length=450)
    memory: bool = True


def assist(message, d):
    """Read-only, local responses computed from the same snapshot as the planner."""
    q = message.casefold()
    words = set(re.findall(r"[a-z]+", q))
    def wants(options):
        return bool(words.intersection(options.split()))
    def say(text, route="plan"):
        return {"answer": text, "route": route, "sprint": d["sprint"]}
    def days(value):
        return f"{value:.2f}".rstrip("0").rstrip(".") + (" day" if value == 1 else " days")
    cap, load = d["capacity"], d["load"]
    gap = round(load-cap, 2)
    if wants("download source zip code video demo"):
        return say("In the planner, open Demo options to download the ZIP or the captioned walkthrough. The ZIP includes the code, setup instructions and tests.")
    if wants("add create new enter") and not wants("capacity"):
        return say("Choose Add task. Enter the name, owner, type and days. Try a two-day task for Ravi, then switch Frontend to Backend to see the forecast change.")
    if wants("close actual log finish complete actuals"):
        return say("Open a task and choose Log actual time. Give a reason if it ran late. Close or defer every remaining task, then select Finish sprint. The new ratios take effect next sprint.")
    if wants("change edit update set") and wants("capacity"):
        return say("Use Edit capacity above the gauge. Enter total available person-days after time off and meetings. Current capacity is "+days(cap)+".")
    if wants("restore undo"):
        return say(f"Open Next sprint, choose a task and restore it to Sprint {d['sprint']}. There are {len(d['future'])} tasks there.")
    if wants("move moves defer postpone cut reduce shift drop remove fix"):
        moves = [t for t in d["tasks"] if t["id"] in d["moves"]]
        if not moves:
            return say("The plan fits. No tasks need to move." if gap<=0 else "Logged time alone exceeds capacity. No open tasks can be deferred.")
        amount=sum(t["load"] for t in moves)
        names=", ".join(t["title"] for t in moves)
        return say(f"I'd move {names} to Sprint {d['sprint']+1}. That frees {days(amount)} and leaves {days(round(load-amount,2))} of work against {days(cap)} available. Review the suggestion in the planner before moving anything.")
    if wants("accurate accuracy history chart improvement"):
        first,last=d["stats"][0],d["stats"][-1]
        return say(f"Calibrated accuracy was {first['calibrated']}% in Sprint 1 and {last['calibrated']}% in Sprint {last['sprint']}. Each forecast uses only older sprints. The score subtracts total absolute task error divided by actual effort from 100%.","history")
    owner=next((o for o in TEAM if o.split()[0].casefold() in words),None)
    kind=next((k for k in TYPES if k.casefold() in words),None)
    selected=next((t for t in d["tasks"] if t["title"].casefold() in q and len(t["title"])>3),None)
    if selected:
        t=selected
        return say(f"{t['owner']} owns {t['title']}. The original estimate is {days(t['est'])}. "+(f"Logged effort was {days(t['actual'])}. {t['reason']}" if t["actual"] else f"The current forecast is {days(t['load'])}. Open the task to see the evidence."))
    if owner or kind:
        group=[p for p in d["profiles"] if (not owner or p["owner"]==owner) and (not kind or p["kind"]==kind)]
        if not group:
            return say("There's no matching history. Calibra keeps the original estimate.")
        lines=[]
        for p in group:
            text=f"{p['owner']} · {p['kind']} took {p['factor']:.2f}× the estimated effort across {p['count']} tasks."
            if p["reasons"]:
                text+=" Most frequent delay was "+p["reasons"][0][0]+"."
            lines.append(text)
        return say(("Memory is off, so these patterns aren't applied. " if not d["memory"] else "")+" ".join(lines),"memory")
    if wants("blockers delays blocker reasons risks"):
        return say("The most frequent logged delays are "+", ".join(f"{k} ({n} tasks)" for k,n in d["lessons"][:3])+".","memory")
    if wants("memory remember learn learns hindsight cloud calibration calculated estimate estimates"):
        return say(f"Memory is {'on' if d['memory'] else 'off'}. For each person and task type, Calibra divides total actual days by estimated days from finished sprints. With memory on it multiplies each new estimate by that ratio. Without matches it keeps the original. This demo uses local SQLite.","memory")
    if wants("plan sprint load capacity over overload overloaded fit days time why forecast risk schedule status work"):
        status=f"{days(gap)} over capacity ({gap/cap:.0%} over)" if gap>0 else f"within capacity with {days(-gap)} left"
        return say(f"Sprint {d['sprint']} has {days(cap)} available. The original plan is {days(d['raw'])}. With memory {'on' if d['memory'] else 'off'}, the forecast including any logged time is {days(load)}. That's {status}."+(" Ask which tasks to move." if gap>0 else ""))
    return say("I can check the current sprint, explain a teammate’s forecast or guide you through Calibra. Try “Why is Ravi’s frontend estimate higher?” or “How do I add a task?”")


@app.post("/api/help")
def help_chat(body: Question):
    with lock:
        snapshot = load()
    return assist(body.message, dashboard(snapshot, body.memory))


if __name__=="__main__":
    import uvicorn
    uvicorn.run(app,host="127.0.0.1",port=3000)

