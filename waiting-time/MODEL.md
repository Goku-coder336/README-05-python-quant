# Waiting Time is the Product: review and full model

Prepared 6 December 2026. The LoI is due 17 December 2026 (07:59 GMT on 18 December). Code in this folder: `engine.py` (allocation loop, holds, cancelled-slot refill, human approval, hash-chained audit log, optional local LLM reword with a guard), `speaker.py` (crisis-first speaker router, public content only), `test_engine.py` (5 passing tests). Run `python3 -m pytest -q`.

## 1. Honest verdict first

The idea is good, but the brief is trying to be five projects at once: a waiting companion, an allocation engine, a transport planner, a smart speaker product and a federated data commons, across the UK and Europe. A reviewer reading that in an LoI sees scope creep from a 0-2 year applicant with no partner. Cut it to one sentence you can prove in 12 months:

> Open, human-approved software that tells people on public waiting lists why they are waiting and what they can do meanwhile, and shows the service, in public aggregate numbers, where its list is stalling. NHS Talking Therapies first.

Everything else (transport, speakers, councils, Europe, the commons) goes in a short "where this could go" line. I would score the current brief 6.5/10 for Mozilla, not 8.5: the main gaps are no partner, no users and no feedback, and a personal "why are you waiting" that public data cannot deliver.

## 2. Does it already exist?

Check each of these yourself before writing the LoI; I have not verified current details.

- NHS My Planned Care (NHS England) already publishes estimated waits by provider and specialty, and has "while you wait" information and links to support. This is the closest overlap with parts 1 and 2. Your claim "nobody is working on waiting" will not survive a reviewer who knows it. Reframe: My Planned Care gives averages by hospital; you give a person-level explanation and a service-level lag view, open source and run by the service itself.
- The NHS App shows some hospital waiting information and handles booking and cancelling. e-RS handles referral. They get you into the list; they do not explain your place or fill cancellations across services.
- Commercial patient engagement vendors (for example DrDoctor) already sell waiting-list validation, patient messaging and cancelled-slot refill to trusts. The open, self-hosted, auditable version is your gap, not the function itself.
- Many ICBs run "waiting well" programmes. Talking Therapies services already send waiting-list wellbeing content. Navigator's value is pulling that together for the person, not inventing it.

What is genuinely new or hidden: (1) the lag report, published as aggregate reasons a list stalls (missing contact details, untriaged referrals, empty cancelled slots); (2) doing it with open, local models inside the organisation with a tamper-evident audit log; (3) the rule that AI only rewords facts the rules already produced. Lead with these.

## 3. Weak points to fix or own

- "Why are you waiting: your rank" needs patient-level data from the provider's system. The prototype cannot show this with public data, so say plainly that it runs on synthetic referrals until a service partners.
- "England average 15.6 weeks": RTT statistics publish the median wait and the percentage within 18 weeks. Check whether 15.6 is a mean you calculated, and label it.
- Clinical safety: any tool deployed in the NHS needs a clinical safety case under DCB0129 (manufacturer) and DCB0160 (deploying organisation). PHQ-9 and GAD-7 with automated scoring or advice could fall under MHRA software as a medical device rules. Keep questionnaires as "fill in and take to your appointment", no interpretation.
- Location tension: Fellowship based in Kerala, project about UK and EU public services, Graduate visa ending 12 January 2027. A reviewer will ask how you build partnerships with UK services from India. Answer it in one line (remote open-source work, public data, UK partners already contacted) or reconsider the framing.
- The Adalat AI comparison invites "so it is a copy". Either drop it or keep it to half a sentence.
- Alexa: crisis handling on a commercial assistant is fragile and voice recordings go to Amazon by default. Read numbers out, never offer to dial, never ask for a condition. Treat the speaker as month 9+ work, not LoI content.
- Transport: real value for missed appointments, but it is a separate product. One example sentence in the LoI at most.

## 4. Mozilla fit

Strengths: sovereign AI with small open models run locally; public infrastructure; data protection by design; a working prototype; a clear human-in-the-loop rule. Weaknesses: no institutional partner, no evidence of need from people waiting, very broad scope, solo builder with limited experience, unclear maintenance after the fellowship. A reviewer says yes when the problem is specific, the prototype is real, the 12-month output is concrete (an open toolkit any Talking Therapies service could run) and there is one letter of interest. A reviewer says no to a five-country, five-product vision.

## 5. Architecture

```
            PUBLIC (no personal data)                     INSIDE ONE SERVICE (its own server, UK/EU)
 RTT + Talking Therapies stats ─┐                   Referrals (PAS/EPR export) ─┐
 ONS inactivity, BODS/Darwin ───┼─> Navigator web   Slots + cancellations ──────┤
 Programme/podcast feed ────────┘   (Streamlit)                                  v
            │                          ▲      Rules engine (Python/SQL): hold, match, refill
            v                          │                                         │
   Speaker skill (Option 1)            │         Draft messages (template) ──> local LLM reword
   public feed only                    │         (Ollama/vLLM, Llama/Mistral/Qwen 7-8B, guarded)
                                       │                                         │
                                       │         Named staff approve ──> send via existing channel
                                       │                                         │
                                       └──── aggregate lag report <── hash-chained audit log
```

Data flow rule: identifiers never leave the service box. Only counts by reason, service and week go to the public side, with small-number suppression (hide any count under 5) before publishing.

## 6. Components

- Allocation loop (built in `engine.py`): intake check (held if untriaged or no phone); match by human-set urgency, then longest wait, then service, language, mode and location; cancellation returns the slot to the pool and the next run refills it; every draft needs a named approver; every step goes to the audit log.
- LLM role: rewords a template that already holds every fact. The guard rejects any reword that drops a number or the crisis line and falls back to the template. Later: answer staff questions from the service's own documents with citations (local retrieval). Never triage, diagnose or prioritise.
- LLM choice: Llama 3.1 8B via Ollama for the prototype; Mistral 7B or Qwen 2.5 7B as alternatives; vLLM when there are many staff users. Licences: check Llama's community licence terms; Mistral 7B and Qwen 2.5 7B are Apache 2.0, which is cleaner for public bodies.
- While you wait layer: per service, a curated list of programmes, podcasts, activities and paperwork (questionnaires to bring, GP letter, sick leave calculator), each with source and date checked.
- Audit log: append-only, each row hashes the previous one; `verify()` detects edits. Publish the daily head hash so outsiders can confirm nothing was rewritten.
- GDPR: lawful basis sits with the service (public task); DPIA before any real data; data minimisation (the engine needs referral date, urgency, service, location, language, contact flag); no processors outside UK/EU; retention set by the service.
- Speaker (built as `speaker.py`): Option 1 only, public feed, crisis phrases answered first with numbers, nothing stored by your code. Option 2 (OpenVoiceOS or Home Assistant voice) as the sovereign version later. Do not build account linking.
- Transport: later module joining public BODS and Darwin delay data to appointment location for "leave by" advice; aggregate route reliability near clinics as a lag signal.

## 7. Proof plan (12 months, small steps)

1. Months 1-2: engine and Navigator page on synthetic data; Talking Therapies ICB data joined to the 42-ICB table; publish code with tests.
2. Months 3-4: 10-15 people who have waited, plus two charities, test the while-you-wait layer; publish what changed.
3. Months 5-8: one service runs the engine on its own server in shadow mode (drafts only, no sending), compare to what staff actually did.
4. Months 9-12: lag report published with that service; open toolkit and setup guide; speaker Option 1 if there is time.

Measures: share of cancelled slots refilled in shadow mode, count of held referrals by reason, staff time per message, and what people waiting say helped.

## 8. LoI-ready summary

When you join a public waiting list, you disappear. You do not know why you are waiting, nothing useful happens while you wait, and the service cannot easily see where its list is stalling. I am building open software that runs inside the service itself: simple rules match people to free and cancelled appointments, a small open language model running on the service's own computers only rewords messages that staff approve, and every step goes into a tamper-evident log. People get a plain-English update and a set of programmes, podcasts and paperwork to use while they wait; the service gets a public, aggregate view of why its list is stalling. I have a working prototype on public NHS data and synthetic referrals. Over the fellowship I want to test it with people who are waiting and with one NHS Talking Therapies service, and publish it as a toolkit any public service can run without sending data to a private company.

Two-liner: Public services book you in, then you disappear. This open tool, run by the service itself, tells you why you are waiting, helps you use that time, and shows the service where its list is stalling.

(Rewrite this in your own words before submitting; Mozilla asks for your own voice.)

## 9. Next 12 days (to 17 December)

- 7-8 Dec: check the overlaps in section 2; fix the 15.6 weeks label; connect the Talking Therapies loader.
- 9-10 Dec: add an "Allocation" page to Navigator that runs `engine.py` on the fake referrals and shows drafts, the approve button, the lag report and the audit verify result.
- 11-12 Dec: ask 5-10 people and two charities for a short written comment on the while-you-wait page (feedback only).
- 13 Dec: film a 2-minute demo: one held referral, one cancelled slot refilled, one approval, the lag report.
- 14-16 Dec: write the LoI in your own words from section 8, disclose AI help, settle the Kerala/UK line, check you can receive USD.
- 17 Dec: submit. Do not build the speaker, transport or council modules before then.
