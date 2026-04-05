import React, { useEffect, useState, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  subscribeToRoom, submitAnswer, submitGuesses,
  startNewGame, calcCorrectGuesses,
  PLAYER_COLORS, PLAYER_BG, SAMPLE_PROMPTS
} from '../lib/game'
import { useConfetti, ConfettiCanvas } from '../lib/confetti'

const MEDALS = ['🥇','🥈','🥉','4️⃣']
const AV_GRAD = [
  'linear-gradient(135deg,#FF6B9D,#FF99BB)',
  'linear-gradient(135deg,#4D96FF,#7AB4FF)',
  'linear-gradient(135deg,#6BCB77,#8EDD99)',
  'linear-gradient(135deg,#FFD93D,#FFE57A)',
]

export default function Room() {
  const { code }   = useParams()
  const nav        = useNavigate()
  const myName     = sessionStorage.getItem('gwst_name') || ''
  const storedCode = sessionStorage.getItem('gwst_code') || ''

  const [room, setRoom]         = useState(null)
  const [notFound, setNotFound] = useState(false)

  // Subscribe to Firestore room document — real-time across all devices
  useEffect(() => {
    if (!code) return
    const unsub = subscribeToRoom(code, data => {
      if (!data) { setNotFound(true); return }
      setRoom(data)
    })
    return unsub
  }, [code])

  // Guard: redirect if session missing (e.g. direct URL visit)
  useEffect(() => {
    if (!myName) nav('/')
  }, [myName, nav])

  if (notFound) return <NotFound code={code} nav={nav} />
  if (!room)    return <Loading />

  // Derive my player index for colour coding
  const myIndex = room.players.indexOf(myName)

  const props = { room, code, myName, myIndex, nav }

  switch (room.phase) {
    case 'submit': return <SubmitPhase {...props} />
    case 'guess':  return <GuessPhase  {...props} />
    case 'reveal': return <RevealPhase {...props} />
    default:       return <Loading />
  }
}

// ──────────────────────────────────────────────────────────────
//  SUBMIT PHASE
// ──────────────────────────────────────────────────────────────
function SubmitPhase({ room, code, myName, myIndex }) {
  const alreadySubmitted = !!room.submissions?.[myName]
  const [answer, setAnswer]   = useState('')
  const [hidden, setHidden]   = useState(true)
  const [saving, setSaving]   = useState(false)
  const [done, setDone]       = useState(alreadySubmitted)

  // Sync if room updates while we're on this screen
  useEffect(() => {
    if (room.submissions?.[myName]) setDone(true)
  }, [room.submissions, myName])

  async function handleSubmit() {
    const a = answer.trim()
    if (!a) return
    setSaving(true)
    await submitAnswer(code, myName, a, room.players)
    setDone(true)
    setSaving(false)
  }

  const submitted = Object.keys(room.submissions || {})
  const pending   = room.players.filter(p => !submitted.includes(p))

  return (
    <div className="page">
      <div className="inner fade-in">

        {/* Game badge */}
        <div className="tc" style={{ paddingTop:'20px', marginBottom:'12px' }}>
          <span className="badge badge-live">
            <span className="pulse" /> Game #{room.gameNumber || 1}
          </span>
        </div>

        {/* The question */}
        <div className="card card-glow">
          <span className="label tc" style={{ display:'block', marginBottom:'8px' }}>The Question</span>
          <p style={{ fontSize:'1.15rem', fontWeight:700, lineHeight:1.5, textAlign:'center' }}>
            {room.prompt}
          </p>
        </div>

        {done ? (
          /* ── Waiting view after submission ── */
          <div className="card card-center">
            <div style={{ fontSize:'2.2rem', marginBottom:'8px' }}>✅</div>
            <p className="fw8" style={{ fontSize:'1.05rem', marginBottom:'4px' }}>Answer submitted!</p>
            <p className="muted fs09 mb16">Waiting for everyone to answer…</p>
            <div className="dots mb16"><span/><span/><span/></div>
            <WhoAnswered room={room} type="submitted" />
          </div>
        ) : (
          /* ── Answer form ── */
          <div className="card">
            <div className="toggle-row">
              <span className="toggle-label-text">🔒 Hide while typing</span>
              <label className="toggle">
                <input type="checkbox" checked={hidden} onChange={e => setHidden(e.target.checked)} />
                <span className="toggle-track" />
              </label>
            </div>
            <div className="fg">
              <textarea
                value={answer}
                onChange={e => setAnswer(e.target.value)}
                placeholder="Type your answer here…"
                style={hidden ? { WebkitTextSecurity:'disc', textSecurity:'disc' } : {}}
              />
            </div>
            <button
              className="btn btn-primary btn-full"
              onClick={handleSubmit}
              disabled={saving || !answer.trim()}
            >
              {saving ? 'Submitting…' : '✅ Submit Answer'}
            </button>
          </div>
        )}

        {/* Who's still pending */}
        {pending.length > 0 && (
          <div className="card">
            <span className="label">Still to answer</span>
            <div className="row gap8" style={{ flexWrap:'wrap' }}>
              {pending.map(p => (
                <span key={p} className="badge badge-wait">{p}</span>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

// ──────────────────────────────────────────────────────────────
//  GUESS PHASE
// ──────────────────────────────────────────────────────────────
function GuessPhase({ room, code, myName, myIndex }) {
  const alreadyGuessed = !!room.guesses?.[myName]
  const [selections, setSelections] = useState({}) // { authorName: guessedName }
  const [saving, setSaving]         = useState(false)
  const [done, setDone]             = useState(alreadyGuessed)

  // Stable shuffled display order — computed once per game, stored in state
  const [displayOrder] = useState(() =>
    [...room.players].sort(() => Math.random() - 0.5)
  )

  useEffect(() => {
    if (room.guesses?.[myName]) setDone(true)
  }, [room.guesses, myName])

  function pick(author, guesser) {
    setSelections(prev => ({ ...prev, [author]: guesser }))
  }

  async function handleSubmit() {
    if (Object.keys(selections).length < room.players.length) {
      return alert(`Please guess all ${room.players.length} answers before submitting!`)
    }
    setSaving(true)
    await submitGuesses(code, myName, selections, room.players)
    setDone(true)
    setSaving(false)
  }

  const guessed  = Object.keys(room.guesses || {})
  const pending  = room.players.filter(p => !guessed.includes(p))

  return (
    <div className="page">
      <div className="inner fade-in">

        <div className="tc" style={{ paddingTop:'20px', marginBottom:'12px' }}>
          <span className="badge badge-live">
            <span className="pulse" /> Guessing Round
          </span>
        </div>

        {/* The question reminder */}
        <div className="card">
          <span className="label">The Question</span>
          <p style={{ fontSize:'1rem', fontWeight:700, lineHeight:1.45 }}>{room.prompt}</p>
        </div>

        {done ? (
          /* ── Waiting after guessing ── */
          <div className="card card-center">
            <div style={{ fontSize:'2.2rem', marginBottom:'8px' }}>🕵️</div>
            <p className="fw8" style={{ fontSize:'1.05rem', marginBottom:'4px' }}>Guesses locked in!</p>
            <p className="muted fs09 mb16">Waiting for everyone…</p>
            <div className="dots mb16"><span/><span/><span/></div>
            <WhoAnswered room={room} type="guessed" />
          </div>
        ) : (
          <>
            <div className="card">
              <p style={{ fontWeight:800, fontSize:'0.85rem', color:'var(--muted)', textTransform:'uppercase', letterSpacing:'1px', marginBottom:'14px' }}>
                Match each answer to its author 👇
              </p>
              {displayOrder.map((author, i) => {
                const answer  = room.submissions[author] || ''
                const letter  = String.fromCharCode(65 + i)
                const selIdx  = selections[author] ? room.players.indexOf(selections[author]) : -1
                return (
                  <div className="anon-block" key={author}>
                    <div className="anon-letter">Answer {letter}</div>
                    <div className="anon-text">{answer}</div>
                    <div style={{ fontSize:'0.8rem', fontWeight:800, color:'var(--muted)', marginBottom:'8px' }}>
                      Who wrote this?
                    </div>
                    <div className="guess-grid">
                      {room.players.map((p, pi) => (
                        <button
                          key={p}
                          className={`guess-btn${selections[author] === p ? ` sel-${pi}` : ''}`}
                          onClick={() => pick(author, p)}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="card">
              <button
                className="btn btn-primary btn-full"
                onClick={handleSubmit}
                disabled={saving}
              >
                {saving ? 'Submitting…' : `Submit My Guesses →`}
              </button>
              <p className="muted fs085 tc mt8">
                {Object.keys(selections).length} of {room.players.length} answered
              </p>
            </div>
          </>
        )}

        {pending.length > 0 && done && (
          <div className="card">
            <span className="label">Still to guess</span>
            <div className="row gap8" style={{ flexWrap:'wrap' }}>
              {pending.map(p => <span key={p} className="badge badge-wait">{p}</span>)}
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

// ──────────────────────────────────────────────────────────────
//  REVEAL PHASE
// ──────────────────────────────────────────────────────────────
function RevealPhase({ room, code, myName, myIndex, nav }) {
  const [confettiTick, setConfettiTick] = useState(0)
  const canvasRef = useConfetti(confettiTick)

  // Fire confetti once on mount
  useEffect(() => { setConfettiTick(t => t + 1) }, [])

  const correctMap = calcCorrectGuesses(room)
  const sorted     = [...room.players].sort((a,b) => (room.scores[b]||0) - (room.scores[a]||0))

  // New game state
  const [newPrompt, setNewPrompt] = useState('')
  const [starting, setStarting]   = useState(false)
  const [showNew, setShowNew]     = useState(false)

  function pickRandom() {
    const opts = SAMPLE_PROMPTS.filter(p => p !== newPrompt && p !== room.prompt)
    setNewPrompt(opts[Math.floor(Math.random() * opts.length)])
  }

  async function handleNewGame() {
    const p = newPrompt.trim()
    if (!p) return alert('Please enter a question for the next game!')
    setStarting(true)
    // Keep cumulative scores, reset submissions/guesses
    await startNewGame(code, p, room.scores, room.players)
    setStarting(false)
    setShowNew(false)
  }

  // Share text for WhatsApp
  const shareUrl  = `${window.location.origin}/room/${code}`
  const shareText = `🎭 Guess Who Said That?\nJoin our game!\nRoom code: ${code}\n${shareUrl}`

  function whatsappShare() {
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank')
  }

  return (
    <div className="page">
      <ConfettiCanvas triggerRef={canvasRef} />
      <div className="inner fade-in">

        <div className="tc" style={{ paddingTop:'28px', marginBottom:'16px' }}>
          <div style={{ fontSize:'2.8rem' }}>🎭</div>
          <h2 style={{ marginTop:'6px' }}>The Reveal!</h2>
          <p className="muted fs09" style={{ marginTop:'4px' }}>
            {room.prompt}
          </p>
        </div>

        {/* Who said what */}
        <div className="card">
          <h3>Who Said What</h3>
          {room.players.map((author, pi) => {
            const answer   = room.submissions[author] || ''
            const correct  = correctMap[author] || []
            const wrong    = room.players.filter(g => g !== author && room.guesses?.[g]?.[author] !== author)
            const color    = PLAYER_COLORS[pi]
            const bg       = PLAYER_BG[pi]
            return (
              <div
                key={author}
                className="reveal-block"
                style={{ animationDelay:`${pi*0.12}s`, borderLeftColor:color, background:bg }}
              >
                <div className="reveal-answer">"{answer}"</div>
                <div className="reveal-author">
                  <div className="avatar" style={{ background:AV_GRAD[pi], width:32, height:32, fontSize:'0.9rem' }}>
                    {author[0]}
                  </div>
                  <span className="reveal-author-name" style={{ color }}>{author}</span>
                </div>
                <div className="pip-row">
                  {correct.map(g => (
                    <span key={g} className="pip pip-correct">✓ {g} got it!</span>
                  ))}
                  {wrong.map(g => {
                    const theirGuess = room.guesses?.[g]?.[author]
                    return (
                      <span key={g} className="pip pip-wrong">
                        {g} → {theirGuess || '?'}
                      </span>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>

        {/* Scores */}
        <div className="card">
          <h3>📊 Cumulative Scores</h3>
          {sorted.map((p, rank) => {
            const pi = room.players.indexOf(p)
            return (
              <div key={p} className="score-row" style={{ animationDelay:`${rank*0.1+0.4}s` }}>
                <div className="score-rank">{MEDALS[rank] || rank+1}</div>
                <div className="avatar" style={{ background:AV_GRAD[pi] }}>{p[0]}</div>
                <div className="score-name">{p}</div>
                <div className="score-pts">{room.scores[p]||0} pts</div>
              </div>
            )
          })}
        </div>

        {/* Play again — any player can propose a new question */}
        {!showNew ? (
          <div className="card">
            <button className="btn btn-primary btn-full btn-lg" onClick={() => setShowNew(true)}>
              🔄 Play Again — New Question
            </button>
            <button className="btn btn-ghost btn-full mt8" onClick={whatsappShare}>
              📲 Share Room in WhatsApp
            </button>
          </div>
        ) : (
          <div className="card">
            <h3>🎯 Next Question</h3>
            <div className="fg">
              <textarea
                value={newPrompt}
                onChange={e => setNewPrompt(e.target.value)}
                placeholder="Type the next question…"
              />
            </div>
            <button className="btn btn-yellow btn-full btn-sm mb12" onClick={pickRandom}>
              🎲 Surprise Me
            </button>
            <button
              className="btn btn-primary btn-full"
              onClick={handleNewGame}
              disabled={starting}
            >
              {starting ? 'Starting…' : '🚀 Start New Game'}
            </button>
            <button className="btn btn-ghost btn-full mt8" onClick={() => setShowNew(false)}>
              Cancel
            </button>
            <p className="muted fs085 tc mt8">
              Scores carry over across games!
            </p>
          </div>
        )}

      </div>
    </div>
  )
}

// ──────────────────────────────────────────────────────────────
//  SHARED COMPONENTS
// ──────────────────────────────────────────────────────────────

// Shows who has answered / guessed so far
function WhoAnswered({ room, type }) {
  const key   = type === 'guessed' ? 'guesses' : 'submissions'
  const done  = Object.keys(room[key] || {})
  return (
    <div className="roster" style={{ width:'100%', textAlign:'left' }}>
      {room.players.map((p, i) => {
        const isDone = done.includes(p)
        return (
          <div key={p} className={`roster-slot ${isDone ? (type === 'guessed' ? 'guessed' : 'answered') : ''}`}>
            <div className="roster-dot" />
            <div>
              <div className="roster-name">{p}</div>
              <div className="roster-tag">
                {isDone
                  ? (type === 'guessed' ? 'Guessed ✓' : 'Answered ✓')
                  : 'Waiting…'}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Loading() {
  return (
    <div className="page" style={{ alignItems:'center', justifyContent:'center' }}>
      <div className="tc">
        <div style={{ fontSize:'2.5rem', marginBottom:'12px' }}>🎭</div>
        <p style={{ fontWeight:800, color:'var(--muted)' }}>Loading room…</p>
        <div className="dots mt12"><span/><span/><span/></div>
      </div>
    </div>
  )
}

function NotFound({ code, nav }) {
  return (
    <div className="page" style={{ alignItems:'center', justifyContent:'center' }}>
      <div className="inner tc">
        <div style={{ fontSize:'2.5rem', marginBottom:'12px' }}>🤔</div>
        <h2>Room not found</h2>
        <p className="muted mt8 mb16">No room with code <strong>{code}</strong> exists.</p>
        <button className="btn btn-primary" onClick={() => nav('/')}>← Go Home</button>
      </div>
    </div>
  )
}
