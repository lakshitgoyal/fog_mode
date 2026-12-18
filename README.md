# Fog Mode

A calm, mobile-first web app that helps commuters taking two trains home see whether a late first train puts their connection at risk.

## Run locally

```bash
npm install
npm run dev
```

To build a static bundle for **AWS Amplify Hosting**:

```bash
npm run build
```

The output in `dist/` is fully static and requires no server or login. A generated local commuter ID is stored in `localStorage` so trips persist across refreshes.

## How the connection logic works

All status rules live in `evaluateConnection()` inside `src/services/trainService.ts`:

- **Expected arrival**: `Leg 1 scheduled arrival + delayMinutes`
- **Ready to board**: `Expected arrival + transfer buffer (5–30 min)`
- **Margin**: `Leg 2 scheduled departure − Ready to board`

Statuses (always rendered with color, icon, and plain text):

| Status | Rule |
| --- | --- |
| **Safe** | Margin is **10 minutes or more** |
| **Tight** | Margin is **between 0 and 9 minutes** |
| **At risk** | Expected arrival + transfer buffer is **later than Leg 2 departure** (negative margin). Displays the next catchable alternative service. |
| **Unknown** | Feed data is **missing or older than 10 minutes**. Never defaults to Safe. |

## Demo controls

On the trip dashboard:

- **Simulate delay**: add `+5`, `+15`, or `+30` minutes to Leg 1 without real train data.
- **Test stale data / Test missing**: verify the grey **Unknown** state.
- **Reset demo**: restores the pre-filled sample commute (`New Delhi → Ghaziabad → onward`) and clears simulated delays.

## Alerts

Turning on **Send me alerts** stores an email preference locally and only triggers a notification when the connection status **changes** (e.g. `Safe → Tight`, `Tight → At risk`), never on repeated refreshes.

## Where to plug in real train data

Every API-like call is isolated in **one file**: `src/services/trainService.ts`.

To point Fog Mode at **AWS API Gateway + Lambda + DynamoDB**:

1. Add `VITE_API_BASE_URL` to your environment configuration.
2. Replace `getTrainStatus(trainId)` with a `fetch()` to `GET /trains/{trainId}/status` returning `{ trainId, delayMinutes, platform, lastUpdated, isStale }`.
3. Replace `getAlternativeServices(...)` with `GET /departures?station=...&after=...`.
4. Replace `listSavedTrips`, `saveTrip`, and `deleteTrip` with DynamoDB-backed endpoints under `/users/{userId}/trips`.
5. Move `notifyIfStatusChanged` to a Lambda trigger using Amazon SES so status-change emails are dispatched in the background.
