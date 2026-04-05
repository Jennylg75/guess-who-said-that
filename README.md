# 🎭 Guess Who Said That? — Family Edition

A fully async multiplayer party game. One question, everyone answers on their own phone
whenever they're ready (hours apart is fine!), then everyone guesses who said what.

---

## ⚡ Setup — 3 Steps, ~15 minutes

### Step 1 — Firebase (your database)

1. Go to **https://console.firebase.google.com**
2. Click **Add project** → name it `guess-who-said-that` → Continue → Create project
3. In the left sidebar click **Build → Firestore Database**
4. Click **Create database** → choose **Start in test mode** → select your region → Enable
5. In the left sidebar click the ⚙️ gear → **Project settings**
6. Scroll to **Your apps** → click the `</>` web icon → register app → copy the `firebaseConfig` object
7. Open `src/lib/firebase.js` and paste your values in:

```js
const firebaseConfig = {
  apiKey:            "AIza...",
  authDomain:        "your-project.firebaseapp.com",
  projectId:         "your-project-id",
  storageBucket:     "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId:             "1:123...",
}
```

### Step 2 — GitHub

1. Create a free account at **https://github.com** if you don't have one
2. Click **New repository** → name it `guess-who-said-that` → Create
3. Upload all these files (drag and drop the whole folder into GitHub)

### Step 3 — Vercel (your live URL)

1. Go to **https://vercel.com** → Sign up with your GitHub account
2. Click **Add New → Project** → import your `guess-who-said-that` repo
3. Click **Deploy** — Vercel detects Vite automatically
4. Done! You'll get a URL like `https://guess-who-said-that.vercel.app`

**Share that URL in your WhatsApp group!**

---

## 🎮 How to Play

1. **Jenny** opens the app → **Create a Room** → enters all 4 names, types the question → hits Create
2. A 6-letter room code appears → paste it in WhatsApp: "Join our game! Code: XYZABC"
3. **Mark, Hunter, Lia** open the link → **Join with a Code** → enter the code + their name
4. Everyone answers the question whenever they get to it — no time pressure
5. Once the last person answers, the **Guessing Round** opens automatically for everyone
6. Everyone matches the anonymous answers to players → submits their guesses
7. Once the last guess is in → **The Reveal** shows on everyone's screen simultaneously
8. Tap **Play Again** to start a new question — scores carry over!

---

## 📁 File Structure

```
src/
  lib/
    firebase.js   ← paste your Firebase config here
    game.js       ← all Firestore logic
    confetti.js   ← celebration effect
  pages/
    Home.jsx      ← landing screen
    Create.jsx    ← host creates a room
    Join.jsx      ← players join
    Room.jsx      ← the game (all phases)
  App.jsx         ← routing
  main.jsx        ← entry point
  index.css       ← all styles
```
