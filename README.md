# Turbulence engine

World forecast of turbulence at cruising altitude, calculated from the open NOAA GFS weather model and refreshed every 6 hours.

**Not for flight planning or navigation.** This is general information for passengers. Pilots and dispatchers use official products.

## Website
https://stygone.github.io/turbulence-engine/ (moving to https://turbulence-forecast.pages.dev/) shows the forecast for any flight, in English, Polish, German, Spanish and French. `site/` holds the page, `build-site.js` builds it.

## Data
The newest forecast is on the [`data`](../../tree/data) branch: `index.json` plus one file per time step (every 3 hours, 48 hours ahead).
Each `.bin.gz` holds one byte per point (value / 250 = score from 0 to 1): flight levels 300, 340 and 380, rows from 90°N to 90°S, columns from 0°E to 359°E, 1° apart.

The score ranks places from calm to rough. It is **not** the chance that your flight will be bumpy.

## How well does it work?
First check: 4,620 pilot reports over North America, 20 to 25 December 2026, forecasts 9 to 18 hours ahead, each day scored by a model that had not seen it. Telling moderate or stronger turbulence from calm air: AUC 0.82 (0.5 is guessing, 1 is perfect).
Not covered: thunderstorms and mountain waves. Other regions and seasons are not well tested yet. `validate.js` repeats the comparison.

## Sources
Weather model: NOAA/NCEP Global Forecast System. Pilot reports: NOAA Aviation Weather Center. Not affiliated with or endorsed by NOAA.
