# Jai Parshuram community application

## Run on your computer

1. Install Node.js 22 or newer.
2. Extract the ZIP and open a terminal inside `jai-parshuram-app`.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the localhost address printed in the terminal.

## Production preview

Run `npm run build`, followed by `npm run preview`.

The downloadable bundle uses a standalone Vite configuration with React and
Tailwind plugins. It does not require the Figma preview environment.

## Phase-1 demo scope

Records and preferences are stored in your browser's localStorage, not on a
shared server. OTP authentication is a simulation; use code `123456`. No real
SMS is sent. Admin tools demonstrate UI interactions, not secure permissions.
Seva searches local sample records, not an external AI provider.

PWA service workers require HTTPS or localhost. Offline use requires an
initial online visit. Google Fonts requires internet on first load.

The source ZIP download is supplied in the hosted preview. The exported
project does not include another copy of its own ZIP.
