# My Bible Verses

A Bible verse for each day, on a page that turns. iOS and Android, built with Expo.

Store name: Bible Verse for Today. Bundle identifier and Android package: `com.cscouto.mybibleverses`.

## Run

```bash
npm install
```

```bash
npm start
```

```bash
npm run ios
```

```bash
npm run android
```

The `ios` and `android` folders are made by `npx expo prebuild`. Change `app.json` and the files in `assets`, not the native projects. `pod install` needs `LANG=en_US.UTF-8`.

## Verses

`tools/references.txt` is the list of passages. `npm run verses` gets the text of each translation from bible-api.com and writes `src/data`. The translations are in the public domain.

The verse of a day is the same in the app and in the notification: `indexForDate` in `src/verses.ts`.

## Daily notification

`src/plan.ts` makes one notification for each of the next 60 days, each with the verse of its day. `src/reminders.ts` keeps the pending notifications equal to that plan. The app does this at each start, when it comes to the front, and when the time or the translation changes.

## Widget

`modules/verse-widget` is a local Expo module with the home-screen widget of the verse of the day.

- `widget` has the SwiftUI code of the iOS widget. `app.plugin.js` adds the widget target to the Xcode project at each prebuild.
- `android` has the Android widget and the native half of `shareTranslation`. Expo links it; it needs no plugin.
- `ios` has the iOS half of `shareTranslation`.

The widget has the verses of `src/data` in its own bundle and uses the rule of `indexForDate`, so it changes at midnight without the app. `src/settings.ts` gives it the translation: through the app group `group.com.cscouto.mybibleverses` on iOS and through shared preferences on Android. A device build for iOS needs that app group in the provisioning profiles of the app and of `com.cscouto.mybibleverses.widget`.

## Brand and store

```bash
swift tools/brand.swift
```

draws the icons into `assets`. The store text and images are in `AppStore`; see `AppStore/listing-2.0.0.md`.

## Tests

```bash
npm test
```
