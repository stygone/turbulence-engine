# Turbulence engine

World forecast of turbulence at cruising altitude, calculated from the open NOAA GFS weather model and refreshed every 6 hours.

**Not for flight planning or navigation.** This is general information for passengers. Pilots and dispatchers use official products.

## Website
https://turbulence-forecast.pages.dev/ shows the forecast for any flight, in English, Polish, German, Spanish and French. `site/` holds the page, `build-site.js` builds it.

The [free widget](https://turbulence-forecast.pages.dev/turbulence-widget/) shows the bumpiest flights of the day or one route on any other website: one line of code, no account, no cookies.

## Data
The newest forecast is on the [`data`](../../tree/data) branch: `index.json` plus one file per time step (every 3 hours for two days, then every 6 hours, more than four days ahead).
Each `.bin.gz` holds one byte per point (value / 250 = score from 0 to 1): flight levels 300, 340 and 380, rows from 90°N to 90°S, columns from 0°E to 359°E, 1° apart.

The score ranks places from calm to rough. It is **not** the chance that your flight will be bumpy.

`s###.bin.gz` holds thunderstorm areas on the same grid, one byte per point (value / 250 = chance that an airport there reports thunder within 45 minutes).

## The model
`model.js` works out about 80 measures of wind, stability, humidity, clouds and terrain from GFS and hands them to two sets of decision trees: `model-turbulence.json`, learned from 217,000 pilot reports of 2025 and 2026, and `model-storms.json`, learned from a million airport weather reports. `research/` holds the scripts that collected the data and tested the result.

## How well does it work?
Tested on 63 days, August to December 2026, that the model had not seen: 33,897 pilot reports, mostly over North America. Telling moderate or stronger turbulence from calm air: AUC 0.83, 0.80, 0.78 and 0.75 one to four days ahead (0.5 is guessing, 1 is perfect). Outside North America 0.79 to 0.72, with few reports.
Thunder at airports worldwide on 49 days, April to December 2026: AUC 0.90, 0.89, 0.88 and 0.86.
Not covered: climb and landing, single storms. `validate.js` repeats the turbulence test every Monday.

## Sources
Weather model: NOAA/NCEP Global Forecast System. Pilot reports: NOAA Aviation Weather Center; past pilot and airport reports: Iowa Environmental Mesonet of Iowa State University. Not affiliated with or endorsed by NOAA.
