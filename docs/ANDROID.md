# Putting GītāVerse on Android

GītāVerse is a Progressive Web App (PWA). The same website installs as an app and works offline, so there is only one codebase to maintain.

## 1. Install from the browser (free, works today)

On an Android phone, open the site in Chrome, open the menu (⋮) and tap **Add to Home screen** or **Install app**. It opens full-screen with its own icon, and every page you have opened once keeps working offline. On iPhone, use Safari → Share → **Add to Home Screen**.

## 2. Publish on the Google Play Store (one-time $25 developer fee)

Play Store apps for PWAs are made as a *Trusted Web Activity* (TWA): a thin Android shell that shows the website full-screen. Updates to the website reach the app automatically.

1. Deploy the site to GitHub Pages first (see the README) and note its address, e.g. `https://<user>.github.io/gitaverse/`.
2. Go to [PWABuilder](https://www.pwabuilder.com), paste the address, and choose **Package for stores → Android**. Keep the default "Trusted Web Activity" option. Set the package id, e.g. `org.bhaktikutir.gitaverse`.
3. Download the package. It contains the `.aab` file for the Play Store, the signing key (keep it safe, you need it for every update) and an `assetlinks.json` file.
4. Upload `assetlinks.json` so the site proves it owns the app. GitHub Pages serves a project site under `/gitaverse/`, but Android looks for the file at the root of the domain (`https://<user>.github.io/.well-known/assetlinks.json`). Two ways to do that:
   - **Recommended:** use a custom domain for the site (e.g. `gita.bhaktikutir.org`) and add the file at `public/.well-known/assetlinks.json` in this repo.
   - Or create a repository named `<user>.github.io` and put the file there under `.well-known/`.
   Without this file the app still works but shows a browser address bar at the top.
5. Create the app in the [Google Play Console](https://play.google.com/console), upload the `.aab`, fill in the store listing, and submit for review.

The command-line alternative to PWABuilder is Google's [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap) (`npx @bubblewrap/cli init --manifest https://<site>/manifest.webmanifest`).

## Before publishing

- Get written approval for the store listing from the content's rights holders (vedabase.cc for the demo text, BBT for a public release).
- Use a store description that names Śrīla Prabhupāda as author and vedabase.cc as the text source.

## App icon

- `public/icon-512.png` and `public/icon-192.png`: the GītāVerse app icon (rounded, for browsers and install prompts).
- `public/icon-maskable-512.png`: full-bleed version with the design inside Android's safe zone, used for the home-screen icon. Use this file as the 512×512 Play Store icon.
- `public/apple-touch-icon.png`: iPhone home-screen icon.
- `public/favicon-32.png`, `public/favicon-48.png`, `public/gitaverse-mark.png`: the G mark for browser tabs and the site header.
