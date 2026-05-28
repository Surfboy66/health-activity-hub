# Health Activity Hub Mobile App

This is the first iPhone-friendly module for the wider Health Activity Hub.

## What it does

- Records weight, blood pressure, and heart rate with the date and time measured.
- Records daily activities such as walking, running, swimming, cycling, gym, and other sessions.
- Records activity duration, distance, intensity, and larger session notes for reps, sets, swim sets, routes, or other details.
- Shows today's summary, history, coloured activity charts, and daily/weekly/monthly/yearly trends.
- Stores data locally in the browser.
- Exports JSON for the future hub and CSV for spreadsheet review.
- Works as a progressive web app on iPhone once hosted on GitHub Pages, Cloudflare Pages, Netlify, or another static host.

## Local preview

Open `index.html` in a browser, or serve the folder with any static web server.

## Static hosting

This app is static. It can be published directly from the folder root:

- Build command: leave blank
- Publish directory/source folder: `.`
- GitHub Pages source: `main` branch, `/root`

## Privacy note

The first version keeps health data on the device where it is entered. Cloud sync, accounts, and a central health database should be added deliberately as a later module.
