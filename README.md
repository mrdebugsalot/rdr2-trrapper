# RDR2 - Trapper Ledger — pelt & outfit tracker (PWA)

A phone-first, offline PWA for collecting all 16 Trapper outfits in Red Dead Redemption 2 (Story Mode).
No build step, no framework — static files plus optional Firebase sign-in. Progress is saved on your device (localStorage), with JSON export/import, and syncs to your account when signed in.

## What's inside
- **New entry:** tap **Write a new entry**, pick the animal, set the quantity and write it down.
- **Quick wheel:** hold (or drag off) that button. press and drag. Slide to a size class → the animal → keep going straight to **+1** → let go. One stroke logs a perfect pelt. Each new ring opens under your finger and fans into the space left on screen, so you can keep the stroke going. Tapping works too. In tap mode, you return to the animal list after each log, so the next one takes a single tap. To go back a level, rest your finger on the centre for about half a second, or tap the centre.
  - The top panel shows the right weapon, how many you still need, and where to hunt for whatever you're hovering.
  - **★ Needed** ring: the 10 animals you need most right now.
  - Legendary → North / South & West, and Feathers → 5 bird groups (deeper nesting).
  - **Repeat** chip (bottom right) logs +1 of the last animal again.
- **Outfits:** all 16 sets with the materials you have and still need. **Craft** subtracts pelts from your stash. A legendary pelt unlocks every item that uses it, so crafting doesn't use it up.
- **Hunt:** each animal's size class, best weapon and ammo, what's also OK, what to avoid, where to hunt, and which items it's for. **Plan by weapon** groups what you still need by loadout.
- **Stash:** manual +/− counts, settings (quick log, extras, hide New Austin before the Epilogue), and backups.

## Accounts & sync (Firebase)
Optional. Without config the app runs fully offline and the Stash tab says sign-in isn't set up.
1. [Firebase console](https://console.firebase.google.com) → create a project → **Add app → Web**; copy the config into `firebase-config.js`.
2. **Authentication → Sign-in method**: enable **Google** and **Email/Password**.
3. **Authentication → Settings → Authorized domains**: add your host (e.g. `mrdebugsalot.github.io`). `localhost` is there by default.
4. **Firestore Database → Create database**, then paste `firestore.rules` into the Rules tab and publish (each user can only read/write `users/{their uid}`).

Each user's ledger is one document, `users/{uid}`: `{ profile, state }`. Edits sync after ~1 s, other devices update live, and offline edits sync when you reconnect. On first sign-in with differing data on device and account you choose which to keep. Signing out clears the ledger from the device (it stays in your account).

## Run locally
```
python3 -m http.server 8080   # then open http://localhost:8080
```

## Deploy (all free for this app)
| Host | Why | How |
|---|---|---|
| **Cloudflare Pages** (recommended) | Free, unlimited static bandwidth, OK for commercial use | Dashboard → Workers & Pages → Create → Pages → upload this folder (or connect the git repo). No build command, output dir `/`. `_headers` is picked up automatically. |
| **GitHub Pages** | Free, simplest if the code is already on GitHub | Push the repo → Settings → Pages → Deploy from branch `main` / root. |
| **Vercel Hobby** | Free but **personal/non-commercial only**; 100 GB/month | `npx vercel --prod` in this folder, or import the repo. Framework preset: *Other*. `vercel.json` sets the SW headers. |
| Netlify Free | Credit-based (~15 GB/month) | Drag-and-drop the folder on app.netlify.com/drop. |

A static PWA this size (~60 KB) costs nothing on any of them. After deploying, open it in Safari or Chrome on your phone → Share / ⋮ → **Add to Home Screen**.

**Updating:** after you change any file, bump `VERSION` in `sw.js` so installed copies pick up the update.

## Data sources (community)
- Trapper crafting list & prices: rdr2.org "Trapper Crafting Materials Guide"
- Garment sets: schwobygames.com RDR2 Trapper Garment Sets
- Perfect-pelt weapon rules by size: Fandom RDR2 hunting guide, GosuNoob perfect pelt guide, Xaine's World weapon table
- Legendary locations: Shacknews, Fextralife wiki
- Animal locations: PowerPyx "All Animal Locations"

The in-game Compendium is the final authority. Edit `data.js` if you spot a mistake. Every animal, item and outfit is a plain list there.

Fan-made. Not affiliated with Rockstar Games.
