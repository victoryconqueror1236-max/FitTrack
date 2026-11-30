# FitTrack demo

A responsive static fitness-tracking demo for reviewing workouts, nutrition, goals and progress. It includes ten weeks of generated sample entries and stores changes in this browser with `localStorage`.

## Run locally

You can open `index.html` directly, or use Node.js and npm for a local static server:

```sh
npm start
```

Then open the URL printed by the server (usually `http://localhost:3000`).

The site loads Bootstrap and Chart.js from jsDelivr, so an internet connection is needed for styling, charts and the mobile navigation menu.

## Demo features

- Add workouts by date, split by cardio, strength and calisthenics minutes; optionally record a weigh-in.
- Add daily macros, calories and water, each shown in its appropriate unit.
- Add goals, toggle complete/in progress, and see progress percentages update.
- Review ten weeks of date-ordered weight, workout, nutrition, streak and weekly-adherence charts.
- Reset sample data from the Progress page.

The initial dataset is generated using dates relative to the day the app is first opened. Changes and goals persist in the current browser on the current device only. This static demo has no account, server, backup, multi-device sync or payment processing. Do not enter sensitive personal information.

## Suggested next improvements

1. Replace the generated sample history with a reviewed, clearly labelled demo dataset and add CSV export.
2. Add editing and deletion for individual logs, plus clearer empty/loading/error states.
3. Add accessible chart summaries and keyboard-friendly alternatives to visual-only trends.
4. Deploy this static milestone to a free host, then verify every page at phone and desktop sizes.
5. Before real user data, build the separate Node/Express API and Postgres schema; add authentication, per-user authorization, rate limiting, backups, privacy controls and HTTPS before deployment.
6. Treat health and nutrition guidance cautiously: include a privacy policy and a visible not-medical-advice notice before sharing the app publicly.

This project is a demonstration and does not provide medical advice.
