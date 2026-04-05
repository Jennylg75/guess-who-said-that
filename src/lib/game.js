// ─────────────────────────────────────────────────────────────
//  GAME HELPERS — all Firestore reads and writes go through here
// ─────────────────────────────────────────────────────────────
import { db } from './firebase'
import {
  doc, setDoc, updateDoc, onSnapshot, getDoc, arrayUnion
} from 'firebase/firestore'

export const SAMPLE_PROMPTS = [
  "What's something you believed as a kid that turned out to be completely wrong?",
  "What's your most embarrassing travel moment?",
  "What would you do with $10 million dollars?",
  "What's a food you secretly dislike but pretend to enjoy?",
  "What's something you were absolutely terrible at when you were younger?",
  "What's the weirdest habit you have that you rarely admit to?",
  "What's the most ridiculous thing you've ever cried about?",
  "What's a show or movie you've rewatched more times than you'd admit?",
  "What's the strangest thing you've ever eaten?",
  "What's the most embarrassing thing you've ever googled?",
  "What's a skill you pretend you have but definitely don't?",
  "What's the pettiest reason you've ever been annoyed at someone?",
  "What's something you've never told anyone in this group?",
  "What's a purchase you've made that you immediately regretted?",
  "What's the worst advice you've ever given someone?",
]

export const PLAYER_COLORS = ['#FF6B9D', '#4D96FF', '#6BCB77', '#FFD93D']
export const PLAYER_BG     = ['rgba(255,107,157,0.15)', 'rgba(77,150,255,0.15)', 'rgba(107,203,119,0.15)', 'rgba(255,217,61,0.15)']

// Generate a random 6-letter room code
export function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

// ── Create a new room in Firestore ──────────────────────────
export async function createRoom({ code, players, prompt }) {
  const room = {
    code,
    players,       // ['Jenny','Mark','Hunter','Lia']
    prompt,        // the question string
    phase: 'submit',   // submit | guess | reveal
    gameNumber: 1,
    submissions: {},   // { playerName: answerString }
    guesses: {},       // { guesserName: { authorName: guessedName } }
    scores: Object.fromEntries(players.map(p => [p, 0])),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
  await setDoc(doc(db, 'rooms', code), room)
  return room
}

// ── Subscribe to a room (real-time listener) ────────────────
export function subscribeToRoom(code, callback) {
  return onSnapshot(doc(db, 'rooms', code), snap => {
    if (snap.exists()) callback(snap.data())
    else callback(null)
  })
}

// ── Fetch room once ─────────────────────────────────────────
export async function fetchRoom(code) {
  const snap = await getDoc(doc(db, 'rooms', code))
  return snap.exists() ? snap.data() : null
}

// ── Submit an answer ────────────────────────────────────────
export async function submitAnswer(code, playerName, answer, allPlayers) {
  const ref = doc(db, 'rooms', code)
  await updateDoc(ref, {
    [`submissions.${playerName}`]: answer,
    updatedAt: Date.now(),
  })
  // Check if all players have submitted — if so, move to guess phase
  const snap = await getDoc(ref)
  const room = snap.data()
  const submitted = Object.keys(room.submissions || {})
  if (allPlayers.every(p => submitted.includes(p))) {
    await updateDoc(ref, { phase: 'guess', updatedAt: Date.now() })
  }
}

// ── Submit guesses ──────────────────────────────────────────
export async function submitGuesses(code, guesserName, guessMap, allPlayers) {
  const ref = doc(db, 'rooms', code)
  await updateDoc(ref, {
    [`guesses.${guesserName}`]: guessMap,
    updatedAt: Date.now(),
  })
  // Check if all players have guessed — score and reveal
  const snap = await getDoc(ref)
  const room = snap.data()
  const guessed = Object.keys(room.guesses || {})
  if (allPlayers.every(p => guessed.includes(p))) {
    // Calculate scores
    const newScores = { ...room.scores }
    allPlayers.forEach(guesser => {
      const gMap = room.guesses[guesser] || {}
      allPlayers.forEach(author => {
        if (author === guesser) return
        if (gMap[author] === author) {
          newScores[guesser] = (newScores[guesser] || 0) + 1
        }
      })
    })
    await updateDoc(ref, {
      phase: 'reveal',
      scores: newScores,
      updatedAt: Date.now(),
    })
  }
}

// ── Start a new game in the same room ───────────────────────
export async function startNewGame(code, prompt, currentScores, players) {
  await updateDoc(doc(db, 'rooms', code), {
    prompt,
    phase: 'submit',
    submissions: {},
    guesses: {},
    scores: currentScores,
    gameNumber: Date.now(), // acts as a unique game ID
    updatedAt: Date.now(),
  })
}

// ── Score helpers ────────────────────────────────────────────
export function calcCorrectGuesses(room) {
  // Returns { authorName: [guesserName, ...] } for who got each correct
  const result = {}
  const { players, guesses, submissions } = room
  players.forEach(author => {
    result[author] = []
    players.forEach(guesser => {
      if (guesser === author) return
      if (guesses?.[guesser]?.[author] === author) {
        result[author].push(guesser)
      }
    })
  })
  return result
}
