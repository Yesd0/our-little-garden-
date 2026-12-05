# Our Little Garden

A small animated family site: pick Parents or Children, open a profile, edit a bio,
give each other leaves, and watch the whole garden change with the family's mood.

## Files

- `index.html` — the page structure
- `styles.css` — all garden styling and animations
- `data.js` — family members, default leaf categories, and category icons
- `garden.js` — avatars, vines, navigation, bios, leaf scoring, charts, PINs, and the category editor

Everything is plain HTML/CSS/JavaScript. There is no build step and no server needed:
double-click `index.html` to open it.

If your browser is strict about local files, open a terminal in this folder and run:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Startup animation

A short garden intro plays on every visit: the soil, stem, leaves, and a flower grow
in, the site title settles, and a small progress bar fills. Click or tap anywhere to
skip it. When the system asks for reduced motion, the intro fades almost instantly.

## Leaf scoring

Each person collects leaves from the other three family members. Every category can
be scored from **−5 to +10 leaves** with the `−` and `+` buttons in the rating panel.
Negative leaves pull a category down; zero means neutral.

Leaves grow every day:

- Each person can earn up to **`categories × 10` leaves per day**. If several family
  members rate the same category on the same day, their scores are averaged first,
  then the category averages are added together.
- Each day's leaves are stored separately, so a profile shows **today's leaves** and a
  **lifetime total** that includes every rated day since the garden started.
- A **blank day** — a day when nobody rated that person — adds no leaves and is left
  out of the lifetime maximum entirely, so it never drags the score down. On the
  running-total graph a blank day simply keeps the line flat.
- A profile's **lifetime maximum** is `categories × 10 × rated days`, where rated days
  are the days on which at least one family member gave that person a score.
- A profile's **percentage** is lifetime leaves divided by that maximum, kept between
  0% and 100% for the bar. Negative totals show as 0%.

The profile card shows today's leaves and the lifetime total, and the profile page
breaks the lifetime score down **by category** so you can see where the leaves came
from.

Score colours:

| Score | Colour |
| --- | --- |
| 0% | Yellow |
| 1–49% | Orange |
| 50–100% | Green |

## Progress graphs

Every profile card and profile page has a **Progress** button. It opens a separate
view with one line per category plus a dark total line:

- switch between the last **7, 14, or 30 days**, or **All time** from the start day
  to today (the default),
- show **per-day** leaves or **running lifetime totals**,
- tap the legend to hide or show individual categories,
- see lifetime leaves, today's leaves, rated days, and the best day at a glance.

The running-total view keeps blank, unrated days flat, so only days with real leaves
raise the line. The per-day view shows those days at zero and includes the daily
maximum as a dashed line.

## Profile passwords

Each profile can be protected with a **4-digit PIN**:

- open the key/lock button on a profile card or profile page to set a PIN,
- change it (current PIN required) or remove it (current PIN required),
- use **Lock this profile now** to require the PIN again immediately.

Profiles with a PIN show a lock badge. Opening a locked profile asks for the PIN with
a tap-friendly keypad. Unlocking lasts for the browser session; closing the site or
using **Lock this profile now** locks it again. PINs are stored only in this browser
as a hash, not in plain text.

## Avatar blooms

The higher a profile's leaf score, the more leaves and flowers decorate their
profile picture — on both the profile card and the large profile avatar. A dry
profile keeps a couple of pale leaves; a lush one is surrounded by flowers.

## Default categories

Each person has their own set of things. These are just the starting points — the
control panel can rename, add, or remove categories for anyone.

| Person | Default categories |
| --- | --- |
| Papa | Flowers |
| Mammy | Food, Health, Money spend, Anger control, Mental health |
| Aditya | Study, Play, Sharing, Listening, Helping |
| Arpit | Study, Play, Tidy up, Listening, Kindness |

## Garden mood

The welcome screen shows the **whole family garden health** — the average of all
four profile percentages. As it drops, the background turns dry, yellow, and brown;
as the family gives leaves and the average rises, the garden greens up and blooms.

| Garden health | Mood |
| --- | --- |
| 0% | Dry and yellow |
| 1–49% | Thirsty |
| 50–74% | Growing back |
| 75–100% | Lush and blooming |

## Control panel

Open **Edit garden categories** on the welcome screen, or the gear button on the
profiles/profile screens. Pick a family member, then:

- rename a category inline,
- add a category with a name and icon,
- remove a category (at least one always remains),
- reset that person back to the defaults.

Changes save automatically and apply immediately to the profile score, category
breakdown, and garden health.

## Saved data

Everything stays in this browser via `localStorage`:

- `littleGarden.bio.v1.<id>` — edited bios
- `littleGarden.rating.v3.<date>.<fromId>.<toId>` — one day's leaf scores
- `littleGarden.rating.v2.<fromId>.<toId>` — old scores, imported once into today
- `littleGarden.start.v1` — the first day of the garden
- `littleGarden.migrated.v1` — marks the one-time import of old scores
- `littleGarden.topics.v1` — custom categories
- `littleGarden.pin.v1.<id>` — salted hash of a profile's 4-digit PIN
- `littleGarden.unlocked.v1.<id>` — session-only unlock marker for a PIN profile

Clearing site data resets the garden to its dry starting state and removes all
passwords.
