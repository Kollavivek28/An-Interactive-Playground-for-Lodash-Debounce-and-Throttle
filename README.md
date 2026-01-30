# Debounce vs Throttle Playground

An interactive React + TypeScript playground that visualizes raw input events versus debounced/throttled executions using Lodash. The UI includes a control panel, event log, and live chart to clearly show timing behavior.

## Features

- Control panel with input, mode selector, delay slider, and reset.
- Logs raw keystrokes and executed calls with timestamps.
- Real-time visualization of event timing.
- `window.getChartData()` exposure for verification.
- Dockerized for consistent evaluation.

## Requirements Covered

- `data-testid` attributes for control panel, log panel, visualization panel, input, mode radios, delay slider/label, reset button, and log entries.
- Debounce and throttle behavior driven by Lodash.
- Chart data available via `window.getChartData()`.
- Reset clears input, logs, and chart data.
- Dockerfile, `docker-compose.yml`, and `.env.example`.

## Local Development

```bash
npm install
npm run dev
```

The app runs at `http://localhost:5173` by default.

## Docker

```bash
docker-compose up --build -d
```

The container serves the production build at `http://localhost:3000`.

## Environment Variables

Copy `.env.example` to `.env` and adjust as needed.

## Verification Helpers

Open the browser console and run:

```js
window.getChartData()
```

The function returns `{ rawEvents, executedEvents }` for automated checks.
"# An-Interactive-Playground-for-Lodash-Debounce-and-Throttle" 
