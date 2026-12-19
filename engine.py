"""Deterministic sprint forecasting. All values are person-days."""
from collections import Counter, defaultdict
from itertools import combinations

TEAM = {
    "Ravi Kumar": "Full stack",
    "Ananya Rao": "Backend",
    "Kiran Shah": "QA",
    "Dev Patel": "DevOps",
    "Meera Nair": "Frontend",
}
TYPES = ["Frontend", "Backend", "Integration", "QA", "DevOps"]
PRIORITIES = ['Low', 'Medium', 'High']


def seed():
    # Owner, type, estimate, priority, actuals for the four completed sprints,
    # reason for delay, four historical task names and the new task.
    rows = [
        (0, 0, 4, 0, [9, 7.5, 8, 7.5], "Design revisions",
         "Catalog grid|Account overview|Saved cards UI|Cart redesign|Checkout redesign"),
        (1, 2, 3, 2, [5, 4, 4.5, 4.5], "Payment API sandbox delays",
         "Payment sandbox setup|Payment API retries|Refund integration|Payout validation|Payment API integration"),
        (2, 3, 2, 2, [3.5, 3, 2.5, 3], "Unstable test fixtures",
         "Login regression|Order flow tests|Refund regression|Invoice tests|Checkout regression"),
        (3, 4, 2, 1, [2, 3, 2.25, 2.75], "Access approvals",
         "Staging logs|Secrets rotation|Runner upgrade|CDN rules|Production monitoring"),
        (4, 0, 2, 1, [2.5, 3.5, 3, 3], "Mobile layout fixes",
         "Profile form|Product filters|Order summary|Pricing table|Address picker"),
        (0, 1, 2, 2, [2.5, 2, 1.75, 1.75], "Review queue",
         "Token refresh|Cart endpoint|Address lookup|Login API|Session refresh"),
        (1, 1, 3, 2, [2.5, 3.5, 3, 3], "Schema changes",
         "Product query|Order webhooks|Tax rules|Invoice endpoint|Order status API"),
        (2, 3, 2, 1, [3.5, 3, 2.5, 3], "Device coverage",
         "Browser checks|Mobile smoke tests|Tablet tests|Accessibility checks|Payment edge cases"),
        (3, 4, 2, 0, [3, 2, 2.75, 2.25], "Runner capacity",
         "Cache setup|Build metrics|Preview deploys|CI cleanup|Build cache tuning"),
        (4, 0, 2, 1, [3.5, 3, 2.5, 3], "Design revisions",
         "Empty states|New icons|Status badges|Receipt layout|Order confirmation UI")
    ]
    tasks = []
    for s in range(1, 6):
        for owner, kind, est, priority, actuals, reason, titles in rows:
            a = actuals[s-1] if s <= 4 else None
            tasks.append(dict(id=len(tasks)+1, sprint=s, owner=list(TEAM)[owner],
                              kind=TYPES[kind], est=est, priority=PRIORITIES[priority],
                              title=titles.split('|')[s-1], actual=a,
                              reason=reason if a and a > est else "Within estimate" if a else ""))
    return dict(current=5, tasks=tasks, caps=[32, 31, 35, 33, 25], revision=1, cloud={})


def key(t):
    return t["owner"], t["kind"]


def profiles(tasks):
    groups = defaultdict(list)
    for t in tasks:
        if t["actual"] is not None:
            groups[key(t)].append(t)
    return [dict(owner=o, kind=k, count=len(group),
                 factor=sum(t["actual"] for t in group)/sum(t["est"] for t in group),
                 reasons=Counter(t["reason"] for t in group if t["actual"] > t["est"]).most_common(3))
            for (o, k), group in groups.items()]


def forecast(tasks, history, memory=True):
    ratios = {key(p): p["factor"] for p in profiles(history)} if memory else {}
    return [dict(t, factor=ratios.get(key(t)), adjusted=round(t["est"] * ratios.get(key(t), 1), 2))
            for t in tasks]


def recommend(tasks, excess):
    """Minimize priority first, then count, then unnecessary work removed."""
    if excess <= 0:
        return []
    chosen = []
    for priority in PRIORITIES:
        pool = sorted([t for t in tasks if t["priority"] == priority and t["actual"] is None],
                      key=lambda t: -t["adjusted"])
        for i, task in enumerate(pool, 1):
            if sum(t["adjusted"] for t in pool[:i]) + 1e-8 >= excess:
                if len(pool) <= 15:
                    sums = ((sum(t["adjusted"] for t in c), c) for c in combinations(pool, i))
                    subset = min((v for v in sums if v[0]+1e-8 >= excess), key=lambda v:v[0])[1]
                else:
                    subset = pool[:i]
                return chosen + [t["id"] for t in subset]
        chosen.extend(t["id"] for t in pool)
        excess -= sum(t["adjusted"] for t in pool)
    return chosen


def dashboard(db, memory=True):
    s = db["current"]
    history, stats = [], []
    for i in range(1, s):
        batch = forecast([t for t in db["tasks"] if t["sprint"] == i], history)
        total = sum(t["actual"] for t in batch)

        def accuracy(field):
            err = sum(abs(t[field]-t["actual"]) for t in batch)
            return round(100*max(0, 1-err/total), 1)

        stats.append(dict(sprint=i, actual=round(total, 2), capacity=db["caps"][i-1],
                          raw=accuracy("est"), calibrated=accuracy("adjusted")))
        history.extend(batch)
    current = forecast([t for t in db["tasks"] if t["sprint"] == s], history, memory)
    future = [t for t in db["tasks"] if t["sprint"] > s]
    for t in current:
        t["load"] = t["actual"] or t["adjusted"]
    cap = db["caps"][-1]
    load = round(sum(t["load"] for t in current), 2)
    closed = history + [t for t in current if t["actual"]]
    lessons = Counter(t["reason"] for t in closed if t["actual"] > t["est"])
    return dict(sprint=s, tasks=current, future=future, history=history, stats=stats,
                profiles=profiles(history), lessons=lessons.most_common(6),
                capacity=cap, load=load, raw=round(sum(t["est"] for t in current), 2),
                moves=recommend(current, round(load-cap, 2)), memory=memory, people=TEAM,
                types=TYPES, revision=db["revision"], cloud=db["cloud"])
