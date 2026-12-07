# Snowbound 3D — browser game

A standalone, original 3D downhill browser racer inspired by the snowy arcade-racing genre. It is not a 1:1 copy of Snow Rider 3D and does not use its proprietary code, artwork, branding, or levels.

## Run locally

Requires Node.js 18+.

```bash
npm install
```

Set the admin key before starting the server.

PowerShell:
```powershell
$env:ADMIN_KEY="itspeanutbuttersSnowrider"
npm start
```

macOS/Linux:
```bash
ADMIN_KEY="itspeanutbuttersSnowrider" npm start
```

Open http://localhost:3000. The game loads Three.js and Socket.IO from public CDNs, so the browser needs internet access.

## Make it a public website

This project is a full-stack website: the same Node server serves the browser game and Socket.IO multiplayer. It cannot be made public merely by uploading the HTML file to a static host.

### Deploy on Render

1. Create a GitHub repository and upload this project.
2. Create a Render account and choose **New → Web Service**.
3. Connect the repository. Render can detect `render.yaml`; otherwise use:
   - Build command: `npm install`
   - Start command: `npm start`
4. Add an environment variable named `ADMIN_KEY` with your chosen private key.
5. Deploy. Render will give you a public `https://...onrender.com` address.
6. Open that address and share it with friends.

The included `render.yaml` is a deployment blueprint. The `Dockerfile` can also be used on compatible Node/Docker hosts. Choose a host that supports persistent WebSocket connections.

## Multiplayer

- Quick match joins an available public room or creates one.
- Create room makes a private room; the room code appears in the confirmation toast.
- Join room accepts that code.
- Room limit: 8 riders.
- Opponent sleds are shown in the local 3D scene and the room standings update as players send state.

## Admin

Press `Ctrl + Shift + '` while connected to the multiplayer server, then enter the admin key. The server validates the key; it is not hard-coded into the client. The requested key can be set through the `ADMIN_KEY` environment variable, but change it before public deployment.

Server-supported admin actions currently include force-start signal and kicking another player in your room. Some stat and cosmetic controls remain local prototype controls.

## Current limitations

This is a feature-complete *prototype foundation*, not a production competitive game. Movement and collisions are simulated in each browser; player position and score are client-reported, so cheating is possible. High-score persistence, authoritative physics/scoring, matchmaking queue management, account identity, anti-cheat, moderation audit logs, and production-grade admin roles still need a dedicated backend implementation. The original game's exact maps, assets, code, and branding are not included.
