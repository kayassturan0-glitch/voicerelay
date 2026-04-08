# Aura Voice Relay

Render-ready WebSocket relay for Aura Client proximity voice chat.

## Deploy on Render

1. Push this repo to GitHub.
2. In Render, create a new Blueprint or Web Service.
3. If using Blueprint, select the repo and Render will read `voice-relay/render.yaml`.
4. The service path is:

`wss://aura-client-voice-relay.onrender.com/voice`

5. Health check:

`https://aura-client-voice-relay.onrender.com/health`

## Notes

- Range is controlled by `VOICE_RANGE`.
- The relay groups players by server address and dimension.
- Only players using Aura Client voice and connected to the same relay can hear each other.
