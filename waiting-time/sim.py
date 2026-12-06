"""Waiting list simulation: the same service run without and with the allocation engine.

A MODEL, not a measurement. Every number below is an assumption you can change; the result only
holds under those assumptions. Replace them with a real service's published figures where known.

Each week: new referrals arrive, appointment slots are offered to the longest waiting person
who is reachable, some booked appointments are cancelled late. Without the engine a late
cancellation leaves the slot empty; with it, a share of those slots go to the next person.
Referrals missing contact details wait to be fixed: slowly without the engine, flagged at
intake with it. Standard library only. Run: python3 sim.py
"""
from __future__ import annotations

import random
import statistics
from dataclasses import dataclass

# name: (late cancellation rate, share of cancelled slots the engine refills,
#        share of referrals missing contact details,
#        weeks to fix missing contact without engine, with engine)
SCENARIOS = {
    "low":    (0.05, 0.30, 0.03, 3, 1),
    "middle": (0.10, 0.50, 0.05, 4, 1),
    "high":   (0.15, 0.70, 0.08, 6, 1),
}
ARRIVALS = 100      # referrals per week (example)
SLOTS = 102         # appointment slots per week (example: capacity just above demand)
BACKLOG = 600       # people already waiting at the start (example)
WEEKS = 52
WARMUP = 12         # weeks ignored before measuring
RUNS = 30           # repeated runs with different random seeds


@dataclass
class Person:
    referred: int       # week referred
    ready: int          # first week they can be contacted


def run(cancel: float, refill: float, missing: float, fix_weeks: int, engine: bool, seed: int):
    rng = random.Random(seed)
    fix = 1 if engine else fix_weeks
    refill = refill if engine else 0.0
    queue = [Person(-rng.randint(0, 30), 0) for _ in range(BACKLOG)]
    waits = []
    for week in range(WEEKS):
        for _ in range(rng.choices([ARRIVALS - 5, ARRIVALS, ARRIVALS + 5])[0]):
            queue.append(Person(week, week + (fix if rng.random() < missing else 0)))
        queue.sort(key=lambda p: p.referred)                      # longest waiting first
        ready = [p for p in queue if p.ready <= week]
        booked = ready[:SLOTS]
        for p in booked:
            queue.remove(p)
        for p in booked:
            if rng.random() < cancel:                            # late cancellation
                queue.append(p)                                  # they keep their place
                if rng.random() < refill:                        # engine offers the slot on
                    nxt = next((q for q in sorted(queue, key=lambda q: q.referred)
                                if q.ready <= week and q is not p), None)
                    if nxt:
                        queue.remove(nxt)
                        if week >= WARMUP:
                            waits.append(week - nxt.referred)
            elif week >= WARMUP:
                waits.append(week - p.referred)
    return waits, len(queue)


def summarise(name: str, engine: bool) -> dict:
    c, r, m, f, _ = SCENARIOS[name]
    all_w, ends = [], []
    for s in range(RUNS):
        w, end = run(c, r, m, f, engine, seed=s)
        all_w += w
        ends.append(end)
    n = len(all_w)
    return {"seen_per_run": n / RUNS, "median_weeks": statistics.median(all_w),
            "within_6": 100 * sum(x <= 6 for x in all_w) / n,
            "within_18": 100 * sum(x <= 18 for x in all_w) / n,
            "list_at_end": statistics.mean(ends)}


def svg(rows) -> str:
    w, h, bar = 520, 260, 50
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" font-family="Arial" font-size="12">',
           '<text x="10" y="18" font-size="14">Median wait in weeks: without vs with the engine (model)</text>']
    top = max(max(a["median_weeks"], b["median_weeks"]) for _, a, b in rows) or 1
    for i, (name, a, b) in enumerate(rows):
        x = 40 + i * 160
        for j, (val, col) in enumerate(((a["median_weeks"], "#9aa5b1"), (b["median_weeks"], "#1f6feb"))):
            bh = 170 * val / top
            out.append(f'<rect x="{x + j * (bar + 6)}" y="{220 - bh}" width="{bar}" height="{bh}" fill="{col}"/>')
            out.append(f'<text x="{x + j * (bar + 6) + bar / 2}" y="{214 - bh}" text-anchor="middle">{val:.1f}</text>')
        out.append(f'<text x="{x + bar + 3}" y="238" text-anchor="middle">{name}</text>')
    out.append('<rect x="360" y="30" width="12" height="12" fill="#9aa5b1"/><text x="378" y="40">without engine</text>')
    out.append('<rect x="360" y="48" width="12" height="12" fill="#1f6feb"/><text x="378" y="58">with engine</text>')
    out.append(f'<text x="10" y="{h - 4}" font-size="10">Example assumptions, not real service data. See RESULTS.md.</text></svg>')
    return "\n".join(out)


def main():
    rows = [(n, summarise(n, False), summarise(n, True)) for n in SCENARIOS]
    lines = ["# Simulation results (model, example assumptions)", "",
             f"{ARRIVALS} referrals and {SLOTS} slots a week, {BACKLOG} already waiting, "
             f"{WEEKS} weeks, first {WARMUP} ignored, {RUNS} runs averaged.", "",
             "| Scenario | Cancel | Refill | Missing contact | Fix weeks (without/with) |",
             "|---|---|---|---|---|"]
    for n, (c, r, m, f, fe) in SCENARIOS.items():
        lines.append(f"| {n} | {c:.0%} | {r:.0%} | {m:.0%} | {f} / {fe} |")
    lines += ["", "| Scenario | Engine | Seen (weeks 13-52) | Median wait (weeks) | Within 6 weeks | Within 18 weeks | Waiting at end |",
              "|---|---|---|---|---|---|---|"]
    for n, a, b in rows:
        for label, s in (("without", a), ("with", b)):
            lines.append(f"| {n} | {label} | {s['seen_per_run']:.0f} | {s['median_weeks']:.1f} | "
                         f"{s['within_6']:.1f}% | {s['within_18']:.1f}% | {s['list_at_end']:.0f} |")
    n, a, b = rows[1]
    lines += ["", f"Quotable line (middle scenario): under these stated assumptions, the model shows the "
                  f"median wait moving from {a['median_weeks']:.1f} to {b['median_weeks']:.1f} weeks and "
                  f"{b['seen_per_run'] - a['seen_per_run']:.0f} more people seen over 40 weeks, because cancelled "
                  f"slots are refilled and missing contact details are flagged at referral.",
              "", "This is a model. A service can replace the assumptions with its own figures."]
    open("RESULTS.md", "w").write("\n".join(lines) + "\n")
    open("results.svg", "w").write(svg(rows))
    print("\n".join(lines))


if __name__ == "__main__":
    main()
