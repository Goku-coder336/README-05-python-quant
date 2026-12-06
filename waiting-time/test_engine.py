from datetime import date, datetime

import pytest

from engine import AuditLog, Referral, Slot, approve, cancel, lag_report, match
from speaker import respond

TODAY = date(2026, 12, 6)


def fixture():
    refs = [
        Referral("R1", "tt", "routine", date(2026, 7, 1), "Reading", phone="x"),
        Referral("R2", "tt", "urgent", date(2026, 11, 20), "Reading", phone="x"),
        Referral("R3", "tt", "routine", date(2026, 6, 1), "Reading", phone=None),
        Referral("R4", "tt", None, date(2026, 5, 1), "Reading", phone="x"),
        Referral("R5", "tt", "routine", date(2026, 8, 1), "Newbury", phone="x", modes=("in-person",)),
    ]
    slots = [Slot("S1", "tt", datetime(2026, 12, 9, 10), "Reading"),
             Slot("S2", "tt", datetime(2026, 12, 10, 14), "remote", mode="video")]
    return refs, slots


def test_urgent_first_then_longest_wait_and_holds():
    log = AuditLog()
    refs, slots = fixture()
    d = {x.referral_id: x for x in match(refs, slots, TODAY, log)}
    assert d["R2"].slot_id == "S1"          # urgent beats longer wait
    assert d["R1"].slot_id == "S2"          # next longest routine with a phone
    assert "phone" in d["R3"].reason        # held, not skipped silently
    assert "triaged" in d["R4"].reason      # engine never sets urgency
    assert d["R5"].status == "held"
    assert all("116 123" in x.message for x in d.values())
    assert log.verify()


def test_cancelled_slot_goes_to_next_person():
    log = AuditLog()
    refs, slots = fixture()
    freed = cancel(slots[0], "R2", log)
    d = {x.referral_id: x for x in match(refs[:1], [freed], TODAY, log)}
    assert d["R1"].slot_id == "S1" and d["R1"].reason == "filled a cancelled slot"


def test_approval_needs_named_staff_and_log_detects_tampering():
    log = AuditLog()
    refs, slots = fixture()
    drafts = match(refs, slots, TODAY, log)
    with pytest.raises(ValueError):
        approve(drafts[0], "", log)
    approve(drafts[0], "staff-07", log)
    assert log.verify()
    log.db.execute("update audit set payload='{}' where n=1")
    assert not log.verify()


def test_lag_report_is_aggregate_only():
    refs, slots = fixture()
    rep = lag_report(match(refs, slots, TODAY, AuditLog()))
    assert "R3" not in str(rep) and sum(rep.values()) == 5


def test_speaker_crisis_first_and_stores_nothing():
    r = respond("I feel unsafe")
    assert "116 123" in r["speak"] and r["play"] is None and r["store"] is False
    assert respond("help me relax")["play"]
