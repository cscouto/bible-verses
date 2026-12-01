# Store listing for version 2.0.0

Create version 2.0.0 in App Store Connect first. The iOS build is 2.0.0 (1). The Android release is 2.0.0 with version code 6.

## Where the app stands (1 Dec 2026, United States App Store)

| Search | Place |
|---|---|
| bible verse for today | 1 |
| bible verse of the day | not in the first 174 |
| daily bible verse | not in the first 189 |
| bible verses | not in the first 184 |
| verse of the day | not in the first 174 |
| versículo do dia (Brazil) | 78 |
| biblia versiculo del dia (Mexico) | not in the first 192 |

The app is found only for its own name. The name, subtitle and keywords below add the words that people type. They do not repeat a word, because the App Store reads the three fields together. "For", "of" and "the" count for nothing, so the new name keeps place 1 for "bible verse for today".

The listing has only English today. Portuguese and Spanish are new, and the app now has text and translations in these languages.

## App Store

### App Information (App Store Connect → Bible Verse for Today → General → App Information)

Add the languages with the language menu at the top right: Portuguese (Brazil) and Spanish (Mexico).

| Field | English (U.S.) | Portuguese (Brazil) | Spanish (Mexico) |
|---|---|---|---|
| Name (max 30) | `Bible Verse of the Day - Today` | `Versículo do Dia - Bíblia Hoje` | `Versículo del Día - Biblia Hoy` |
| Subtitle (max 30) | `Daily Scripture & KJV Reminder` | `Palavra de Deus a cada manhã` | `Palabra de Dios cada mañana` |

| Field | Value |
|---|---|
| Primary category | Lifestyle → change to Reference. The large Bible apps are in Reference. |
| Secondary category | Lifestyle |

### iOS App 2.0.0 (one time for each language)

| Field | English (U.S.) |
|---|---|
| Keywords (max 100) | `devotional,prayer,holy,god,jesus,christian,faith,psalms,proverbs,gospel,inspirational,quotes,morning` |

| Field | Portuguese (Brazil) |
|---|---|
| Keywords (max 100) | `sagrada,almeida,devocional,oração,salmos,provérbios,jesus,fé,evangelho,cristão,diário,lembrete,paz` |

| Field | Spanish (Mexico) |
|---|---|
| Keywords (max 100) | `santa,reina,valera,devocional,oración,salmos,proverbios,jesús,fe,evangelio,cristiano,diario,lectura` |

Promotional Text, Description and What's New: see `description.md`.

### Screenshots (iOS App 2.0.0 → Previews and Screenshots)

Each language has its own folder: `screenshots/en`, `screenshots/pt`, `screenshots/es`. The folders in a language and the pixel sizes are the same as in the My Dream Book and Unit Converter repositories.

| Slot | Folder | Pixels |
|---|---|---|
| iPhone 6.9" Display | `screenshots/<language>/iphone` | 1320 × 2868 |
| iPhone 6.5" Display | `screenshots/<language>/iphone-face-id-large` | 1284 × 2778 |
| iPhone 6.3" Display | `screenshots/<language>/iphone-medium` | 1206 × 2622 |

Upload the six images of a folder in the order of their numbers. The app is for iPhone only, so there are no iPad images.

### Header and Search Results (iOS App 2.0.0 → Product Page Information → Header and Search Results)

| Tab | File |
|---|---|
| Header | `creative/universal.png` (5244 × 2950) or `creative/header.png` (3840 × 1646). The slot takes one of them. |
| Search Results | `creative/search-results.png` (3840 × 2560) |

Look at the Preview after each upload: the title must stay in view in all orientations. The files in `creative/guides` show the area that Apple does not crop. Do not upload them.

### App Privacy

The app shows Google ads, as before, and it does not ask to track. The App Privacy answers do not change with this version.

## Google Play

Where: Play Console → My Bible Verses → Grow → Store presence → Main store listing. Add Portuguese (Brazil) and Spanish (Latin America) under "Manage translations".

| Field | English (United States) | Portuguese (Brazil) | Spanish (Latin America) |
|---|---|---|---|
| App name (max 30) | `Bible Verse of the Day - Today` | `Versículo do Dia - Bíblia Hoje` | `Versículo del Día - Biblia Hoy` |
| Short description | See `description.md` | See `description.md` | See `description.md` |
| Full description | See `description.md` | See `description.md` | See `description.md` |
| Phone screenshots | `screenshots/en/google-play` | `screenshots/pt/google-play` | `screenshots/es/google-play` |

| Field | Value |
|---|---|
| App icon | `creative/google-play-icon.png` (512 × 512) |
| Feature graphic | `creative/google-play-feature.png` (1024 × 500) |
| Category | Books & Reference |

## To make the images again

Start the bundler (`npm start`) and install a debug build on the iPhone 17 Pro Max simulator. Then:

```bash
AppStore/capture.sh
```

```bash
swift AppStore/compose.swift
```
