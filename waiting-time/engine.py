"""Public Allocation Engine: the smallest provable core of "Waiting Time is the Product".

Rules do the deciding, a human approves, the LLM (optional) only rewords a fixed draft.
Fake data only. Urgency is set by a human and never by this code or by any model.
"""
from __future__ import annotations

import hashlib
import json
import sqlite3
from dataclasses import dataclass, field
from datetime import date, datetime, timezone

URGENCY_ORDER = {"urgent": 0, "soon": 1, "routine": 2}
CRISIS = ("Samaritans 116 123 (free, 24 hours). Text SHOUT to 85258. "
          "NHS 111, choose the mental health option. In an emergency call 999.")


@dataclass
class Referral:
    id: str
    service: str            # e.g. "talking-therapies", "rtt-msk"
    urgency: str | None     # set by a human triager; None means not yet triaged
    referred_on: date
    location: str
    language: str = "en"
    phone: str | None = None
    modes: tuple = ("in-person", "video")


@dataclass
class Slot:
    id: str
    service: str
    when: datetime
    location: str           # "remote" for video
    language: str = "en"
    mode: str = "in-person"
    cancelled_from: str | None = None


@dataclass
class Draft:
    referral_id: str
    slot_id: str | None
    status: str             # "proposed" | "held"
    reason: str
    message: str
    approved_by: str | None = None
    explain: dict = field(default_factory=dict)


class AuditLog:
    """Append-only, hash-chained log in SQLite: each row carries the hash of the one before."""

    def __init__(self, path: str = ":memory:"):
        self.db = sqlite3.connect(path)
        self.db.execute("create table if not exists audit(n integer primary key, ts text, "
                        "actor text, action text, payload text, prev text, hash text)")

    def write(self, actor: str, action: str, payload: dict) -> str:
        row = self.db.execute("select hash from audit order by n desc limit 1").fetchone()
        prev = row[0] if row else "genesis"
        ts = datetime.now(timezone.utc).isoformat()
        body = json.dumps(payload, sort_keys=True, default=str)
        h = hashlib.sha256(f"{prev}|{ts}|{actor}|{action}|{body}".encode()).hexdigest()
        self.db.execute("insert into audit(ts,actor,action,payload,prev,hash) values(?,?,?,?,?,?)",
                        (ts, actor, action, body, prev, h))
        self.db.commit()
        return h

    def verify(self) -> bool:
        prev = "genesis"
        for ts, actor, action, body, p, h in self.db.execute(
                "select ts,actor,action,payload,prev,hash from audit order by n"):
            if p != prev or h != hashlib.sha256(f"{p}|{ts}|{actor}|{action}|{body}".encode()).hexdigest():
                return False
            prev = h
        return True


def _fits(r: Referral, s: Slot) -> bool:
    return (r.service == s.service and r.language == s.language and s.mode in r.modes
            and (s.location == "remote" or s.location == r.location))


def match(referrals: list[Referral], slots: list[Slot], today: date, log: AuditLog) -> list[Draft]:
    """Urgent first, then longest waiting. Missing phone or no human triage means held, with a reason."""
    drafts, free = [], sorted(slots, key=lambda s: s.when)
    queue = sorted(referrals, key=lambda r: (URGENCY_ORDER.get(r.urgency, 9), r.referred_on))
    for r in queue:
        weeks = (today - r.referred_on).days // 7
        if r.urgency is None:
            d = Draft(r.id, None, "held", "not yet triaged by a clinician", "")
        elif not r.phone:
            d = Draft(r.id, None, "held", "missing phone number: admin to call or write", "")
        else:
            slot = next((s for s in free if _fits(r, s)), None)
            if slot is None:
                d = Draft(r.id, None, "held", "no matching slot yet", "")
            else:
                free.remove(slot)
                d = Draft(r.id, slot.id, "proposed",
                          "filled a cancelled slot" if slot.cancelled_from else "next matching slot", "")
                d.explain["slot_when"] = slot.when
                d.explain["mode"] = slot.mode
        d.explain.update(weeks=weeks, urgency=r.urgency, service=r.service)
        d.message = template_message(d)
        log.write("engine", "draft", {"referral": r.id, "slot": d.slot_id, "status": d.status,
                                      "reason": d.reason})
        drafts.append(d)
    return drafts


def template_message(d: Draft) -> str:
    """Plain-English update built only from known facts. An LLM may reword this, never add to it."""
    e = d.explain
    if d.status == "proposed":
        when = e["slot_when"].strftime("%A %d %B at %H:%M")
        core = (f"You have been waiting {e['weeks']} weeks. We can offer you an appointment on {when} "
                f"({e['mode']}). This came up because {d.reason}.")
    else:
        core = (f"You have been waiting {e['weeks']} weeks. We cannot offer a time yet because: "
                f"{d.reason}. While you wait, you can use the programmes and questionnaires in Navigator.")
    return f"{core}\nIf you need help right now: {CRISIS}"


def approve(d: Draft, staff_id: str, log: AuditLog) -> Draft:
    if not staff_id:
        raise ValueError("a named member of staff must approve")
    d.approved_by = staff_id
    log.write(staff_id, "approve", {"referral": d.referral_id, "slot": d.slot_id})
    return d


def cancel(slot: Slot, referral_id: str, log: AuditLog) -> Slot:
    """A cancellation frees the slot back into the pool for the next match run."""
    log.write("engine", "cancel", {"slot": slot.id, "from": referral_id})
    return Slot(slot.id, slot.service, slot.when, slot.location, slot.language, slot.mode, referral_id)


def lag_report(drafts: list[Draft]) -> dict:
    """Aggregate only: counts by reason. No identifiers leave this function."""
    out: dict[str, int] = {}
    for d in drafts:
        out[d.reason] = out.get(d.reason, 0) + 1
    return out


def llm_reword(text: str, model: str = "llama3.1:8b", host: str = "http://localhost:11434") -> str:
    """Optional local reword via Ollama. Falls back to the template if the model is absent
    or if the reply drops any number or the crisis line (a cheap guard against invention)."""
    import re
    import urllib.request
    prompt = ("Rewrite this message in warmer plain English. Keep every number, date and phone "
              "number exactly. Add no new facts or advice.\n\n" + text)
    try:
        req = urllib.request.Request(f"{host}/api/generate", method="POST",
                                     data=json.dumps({"model": model, "prompt": prompt, "stream": False}).encode())
        out = json.loads(urllib.request.urlopen(req, timeout=30).read())["response"].strip()
    except Exception:
        return text
    nums = set(re.findall(r"\d+", text))
    return out if nums <= set(re.findall(r"\d+", out)) and "116 123" in out else text
