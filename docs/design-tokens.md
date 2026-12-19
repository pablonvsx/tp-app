# tp: design tokens

Visual identity "Midnight Crimson". The theme code (`src/theme/tokens.ts`) uses these names and values. Related documents: [specification](specification.md) and [screens](screens.md).

## Principles

- Dark theme first. The light theme is secondary.
- Violet is the main brand color. Crimson is a rare brand accent.
- **Brand crimson never appears on data.** Data colors have fixed meanings across all screens.
- Color is never the only signal for state: pair it with text, icon or shape where it matters (for example, an outline for an incomplete day).

## Color tokens, dark theme

| Token | Value | Use |
|---|---|---|
| `background` | `#0B0D17` | App background |
| `surface` | `#12162A` | Cards |
| `surfaceRaised` | `#1A1F3A` | Sheets, inputs, chips |
| `border` | `#2A3055` | Dividers and outlines |
| `text` | `#E8EAF6` | Primary text |
| `textSecondary` | `#A3A9C9` | Captions and secondary text |
| `primary` | `#6D4AFF` | Buttons and filled elements (white text on it) |
| `primarySoft` | `#A38BFF` | Links, active tab, icons |
| `onPrimary` | `#FFFFFF` | Text on filled primary and accent elements |
| `accent` | `#C81E3C` | Brand accent only (logo, rare highlights) |
| `accentSoft` | `#FF5A6E` | Accent text and logo core |

## Color tokens, light theme

Same names and meanings as the dark set. All text, data and category colors have at least 4.5:1 on `surface`, checked by `tests/theme/contrast.test.ts`.

| Token | Value | Token | Value |
|---|---|---|---|
| `background` | `#F6F7FB` | `done` | `#047857` |
| `surface` | `#FFFFFF` | `notDone` | `#B91C1C` |
| `surfaceRaised` | `#EDEFF7` | `neutral` | `#5B6178` |
| `border` | `#D5D9E8` | `deficit` | `#1D4ED8` |
| `text` | `#12152B` | `surplus` | `#C2410C` |
| `textSecondary` | `#4C5273` | `attention` | `#8A5A00` |
| `primary` | `#5B3FE0` | `categoryViolet` | `#6D3FD9` |
| `primarySoft` | `#4B2FD0` | `categorySky` | `#0369A1` |
| `onPrimary` | `#FFFFFF` | `categoryAmber` | `#96500A` |
| `accent` | `#C81E3C` | `categoryPink` | `#BE185D` |
| `accentSoft` | `#B3122E` | `categoryCyan` | `#0E7490` |
| `categoryOrchid` | `#A21CAF` | `categorySand` | `#66622A` |
| `categoryClay` | `#95532B` | `categoryRose` | `#984560` |
| `categoryGold` | `#746300` | | |

The dim layer behind a pop-up is the `scrim` token: `rgba(11, 13, 23, 0.85)` in the dark theme and `rgba(18, 21, 43, 0.45)` in the light one.

The theme is chosen in Settings: light, dark or system. The launch screen stays dark in both, as part of the brand.

## Data colors (same meaning in every screen)

| Token | Value | Meaning |
|---|---|---|
| `done` | `#34D399` | Habit done, meal quality good, calorie balance balanced |
| `notDone` | `#F87171` | Habit not done, meal quality bad |
| `neutral` | `#8A90A8` | Neutral habit |
| `deficit` | `#4C8DFF` | Calorie deficit |
| `surplus` | `#FB923C` | Calorie surplus (labeled "excess" on screen) |
| `attention` | `#FACC15` | Meal quality: attention |

An incomplete day is drawn as an outline only, in the color of its calorie balance.

## Habit category colors

Ten colors, picked to stay apart from each other and from the data colors, all readable on `surface`.

| Token | Value |
|---|---|
| `categoryViolet` | `#A38BFF` |
| `categorySky` | `#5BC0FF` |
| `categoryAmber` | `#FFB547` |
| `categoryPink` | `#F472B6` |
| `categoryCyan` | `#22D3EE` |
| `categoryOrchid` | `#D876F0` |
| `categorySand` | `#E0DBAE` |
| `categoryClay` | `#C08259` |
| `categoryRose` | `#D590A5` |
| `categoryGold` | `#D8CD64` |

Green, red and gray are not available for categories, because they are reserved for habit marking. Several of these colors are close in hue (pink and rose, amber and gold), so a category may also have an icon to be told apart.

## Contrast (dark theme, on `surface` `#12162A`)

Computed ratios, all above 4.5:1: `text` 14.9, `textSecondary` 7.7, `primarySoft` 6.6, `accentSoft` 5.9, `done` 9.3, `notDone` 6.5, `neutral` 5.7, `deficit` 5.6, `surplus` 7.9, `attention` 11.7, and every category color between 5.6 and 12.7. White on `primary` is 5.2 and white on `accent` is 5.7.

## Typography

- Headings: Space Grotesk (500 and 700).
- Body: Inter (400 and 500).
- The four static TTF files live in `assets/fonts`, each with its OFL license, and are loaded with `expo-font`. No font package is used. The system font is the fallback.

## Shape

- Corner radius: 12 for small blocks, 14 for buttons, 20 for cards, fully rounded for chips and dots.
- Spacing steps: 2, 4, 8, 16, 24, 32 and 64.
- App icon corner radius: 22% of the icon size.

## Logo

- Name: "Ember". A violet flame with a crimson core, sliced by a diagonal cut, on a midnight rounded square.
- Source: `assets/brand/logo.svg` (viewBox 200 by 200, original drawing).
- Mark colors: flame `#6D4AFF`, core `#FF5A6E`, background `#0B0D17`, border `#2A3055`.
- The app icon and splash image are exported from this SVG as PNG. The Android adaptive icon needs the foreground mark alone, on a `#0B0D17` background, with the mark inside the central safe area.
