"""Smart speaker router (Option 1: public content only, no personal data, no account link).

Crisis phrases are checked first and answered with numbers, no chat and no auto-dial.
The same function can sit behind an Alexa Skill, a Google Action or a local OpenVoiceOS skill.
"""
from engine import CRISIS

CRISIS_WORDS = ("help right now", "unsafe", "kill myself", "end it", "hurt myself", "suicid", "emergency")

# Public feed, same for everyone. Example entries: replace with the organisations' real, linked content.
FEED = [
    {"title": "10-minute breathing programme", "source": "Mind", "tags": {"relax", "calm"}},
    {"title": "Understanding worry podcast", "source": "NHS Talking Therapies", "tags": {"podcast", "worry"}},
    {"title": "Gentle movement session", "source": "Sport in Mind", "tags": {"activity", "relax"}},
]


def respond(utterance: str) -> dict:
    u = utterance.lower()
    if any(w in u for w in CRISIS_WORDS):
        return {"speak": f"You are not alone. {CRISIS}", "play": None, "store": False}
    if "new" in u or "what programmes" in u:
        names = "; ".join(f"{i + 1}, {f['title']} from {f['source']}" for i, f in enumerate(FEED))
        return {"speak": f"There are {len(FEED)} today: {names}. Say 1, 2 or 3.", "play": None, "store": False}
    want = "podcast" if "podcast" in u else "relax"
    item = next(f for f in FEED if want in f["tags"])
    return {"speak": f"Here is {item['title']} from {item['source']}. Say stop at any time. "
                     f"If you need help right now, Samaritans is 116 123.",
            "play": item["title"], "store": False}
