# Utsella voice agent (ElevenLabs)

Agent "Utsella enquiries (Kochi)", id `agent_5201m93d37xqe72t5tnwcs59e00f`, created 5 Dec 2026 in the connected ElevenLabs account. Prompt: `agent-prompt.txt`.

- English voice only. ElevenLabs agents do not support Malayalam yet (checked 5 Dec 2026); Malayalam callers are logged for a call back in Malayalam.
- Never books, takes payment or invents listings.

Owner steps (in the ElevenLabs dashboard, not in chat):
1. Phone numbers: import a Twilio or Indian SIP number and assign this agent.
2. Agent > Tools > add system tool "Transfer to number" with your phone, condition: urgent calls (event within 48 hours, vendor no-show or cancellation, payment or safety problem).
3. Once the site is public, Claude adds the webhook tools `search_listings` (POST /api/voice/search) and `save_enquiry` (POST /api/voice/enquiry), with header `x-utsella-voice-key` = VOICE_WEBHOOK_SECRET set in Vercel.
