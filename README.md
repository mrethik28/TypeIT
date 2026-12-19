<div align="center">

<img src="public/favicon.svg" alt="" width="96" height="96">

# GrannyType

**A typing test supervised by a grumpy grandmother who has been at her typewriter since 1952.**<br>
She is not impressed. Turn the lights off and she gets… worse.

[![CI](https://github.com/mrethik28/TypeIT/actions/workflows/ci.yml/badge.svg)](https://github.com/mrethik28/TypeIT/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-149ECA?logo=react&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-F38020?logo=cloudflare&logoColor=white)

</div>

> *"Pick your poison. Then type the words. Space moves on. Simple enough even for you."*
> — Granny

---

## ✨ Features

| | |
| --- | --- |
| ⌨️ **Speed test** | 30 s, 1, 2 or 3 minute tests with live WPM and accuracy. Set the time on a kitchen-timer dial and word length on a typewriter margin ruler. |
| 🧠 **Any topic** | Type everyday English, random gibberish, or words about **anything you like**, picked by Gemini. |
| 👵 **Granny** | An animated grandmother who reacts to everything you do, from your WPM to your typos to your choice of theme. |
| 🌑 **Lights off** | A dark mode where Granny's eyes glow and her lines get unsettling. Follows your system setting until you flip the lamp. |
| 🎓 **Learn to type** | One key at a time, with an on-screen keyboard coloured by finger. Granny tells you which finger to use, and tells you off when you get it wrong. |
| 📈 **Your progress** | A chart of every test you've taken, for each test length. |
| 🏆 **Leaderboard** | Best everyday-word scores for each test length. |
| 🔐 **Google sign-in** | Optional. Syncs your history across devices and puts your name on the leaderboard. |

## 👵 Meet Granny

| Lights on | Lights off |
| --- | --- |
| *"Hmph. The cat walks across the keys faster than that."* | *"So slow. I could have knitted you a shroud in that time."* |
| *"Wrong key. Look at the chart, not your hands!"* | *"Wrong again. I'm counting."* |
| *"Slow and right beats fast and wrong. I'd know, I'm neither."* | *"Quick fingers. I'd like to keep those."* |

## 🔒 Privacy

Signing in is optional. Everything works without it, and your history stays in your browser.

If you do sign in, GrannyType keeps **only** Google's anonymous account ID and the leaderboard name you choose. Your email, name and photo are thrown away as soon as Google's token is verified. **Delete account** in the account menu erases everything stored for you.

| Data | Stored in |
| --- | --- |
| Settings, theme, and history while signed out | Your browser (`localStorage`) |
| Account: Google's anonymous ID + leaderboard name | D1 `users` |
| Login sessions (hashed token, expiry) | D1 `sessions` |
| Synced test history | D1 `results` |
| Leaderboard scores | D1 `leaderboard` |
| Words generated for each topic | D1 `topic_words` (7-day cache) |

<details>
<summary><b>How sign-in works</b></summary>

<br>

- Google's button hands the browser a signed ID token. The Worker verifies its signature, issuer, audience and expiry with [`jose`](https://github.com/panva/jose), then keeps only the `sub` claim.
- Sessions are random tokens in an `HttpOnly`, `SameSite=Lax` cookie. Only their SHA-256 hash is stored.
- Requests that change data must come from the site's own origin.
- Sign-in, score posting and topic generation are rate-limited.

</details>

## 🧰 How it's built

| Part | Tech |
| --- | --- |
| Frontend | React 19 + TypeScript, built with Vite |
| API | A Cloudflare Worker serving `/api/*` on the same origin |
| Storage | Cloudflare D1 (SQLite) |
| Topic words | Google Gemini, called only from the Worker |
| Tests | Vitest |

WPM uses the standard definition: correctly typed characters ÷ 5, per minute.

```
src/core/        typing engine, word picking, keyboard map, storage (unit-tested)
src/granny/      Granny: SVG avatar, moods and dialogue, including lights-off lines
src/components/  typewriter-style controls: keycaps, timer dial, margin ruler
src/screens/     pages
src/auth/        Google sign-in and the account menu
worker/          the API, sessions, validation and the Gemini client
```

## 🛠️ Run it locally

You need Node 24 or newer.

```sh
npm install
cp .dev.vars.example .dev.vars   # then paste in a Gemini API key
npm run dev                      # app, API and a local database, all on one port
```

```sh
npm test                         # unit tests
npm run build                    # type-check and build
```

- **Gemini key:** get one free from [Google AI Studio](https://aistudio.google.com/apikey). Without one, everything still works except topic words, which fall back to everyday words.
- **Google sign-in:** hidden until `GOOGLE_CLIENT_ID` in `cloudflare.config.ts` is set. To use your own, create an OAuth client of type **Web application** in Google Cloud Console and add `http://localhost:5173` and `http://localhost` as authorised JavaScript origins. No redirect URI or client secret is needed.

## 📜 Where it came from

GrannyType started life as **TypeIT**, a high-school Python/Tkinter project. The original is preserved on the [`old-version`](../../tree/old-version) branch.
