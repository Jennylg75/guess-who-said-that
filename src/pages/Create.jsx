import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createRoom, generateCode, SAMPLE_PROMPTS, PLAYER_COLORS } from '../lib/game'

const DEFAULT_PLAYERS = ['Jenny', 'Mark', 'Hunter', 'Lia']

export default function Create() {
  const nav = useNavigate()
  const [players, setPlayers]   = useState([...DEFAULT_PLAYERS])
  const [prompt, setPrompt]     = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')

  function pickRandom() {
    const opts = SAMPLE_PROMPTS.filter(p => p !== prompt)
    setPrompt(opts[Math.floor(Math.random() * opts.length)])
  }

  async function handleCreate() {
    setError('')
    const trimmedPlayers = players.map(p => p.trim())
    if (trimmedPlayers.some(p => !p)) return setError('Please fill in all player names.')
    if (!prompt.trim()) return setError('Please enter a question.')

    setLoading(true)
    try {
      const code = generateCode()
      await createRoom({ code, players: trimmedPlayers, prompt: prompt.trim() })
      // Store host identity in sessionStorage so Room page knows who we are
      sessionStorage.setItem('gwst_name', trimmedPlayers[0])
      sessionStorage.setItem('gwst_code', code)
      nav(`/room/${code}`)
    } catch (e) {
      setError('Could not create room. Check your Firebase config.')
      setLoading(false)
    }
  }

  return (
    <div className="page">
      <div className="inner fade-in">

        <div style={{ paddingTop:'20px', marginBottom:'4px' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => nav('/')}>← Back</button>
        </div>

        <div className="card card-center" style={{ marginTop:'8px' }}>
          <h2>Create a Room</h2>
          <p className="muted" style={{ marginTop:'5px', fontSize:'0.9rem' }}>
            One question. Share the code in WhatsApp.
          </p>
        </div>

        {/* Player names */}
        <div className="card">
          <h3>👥 Players</h3>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px' }}>
            {players.map((p, i) => (
              <div className="fg" key={i} style={{ marginBottom:0 }}>
                <span className="label" style={{ color: PLAYER_COLORS[i] }}>Player {i+1}</span>
                <input
                  type="text"
                  value={p}
                  placeholder={`Player ${i+1}`}
                  onChange={e => {
                    const next = [...players]; next[i] = e.target.value; setPlayers(next)
                  }}
                />
              </div>
            ))}
          </div>
          <p className="muted fs085 mt8">
            ✱ You are Player 1 — your name is used as the host.
          </p>
        </div>

        {/* The question */}
        <div className="card">
          <h3>❓ The Question</h3>
          <div className="fg">
            <textarea
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder="Type your question here…"
              style={{ fontSize:'1.05rem' }}
            />
          </div>
          <button className="btn btn-yellow btn-full btn-sm" onClick={pickRandom}>
            🎲 Surprise Me
          </button>
        </div>

        {error && (
          <div style={{ color:'var(--primary)', fontWeight:700, fontSize:'0.9rem', marginBottom:'10px', textAlign:'center' }}>
            {error}
          </div>
        )}

        <div className="card">
          <button
            className="btn btn-primary btn-lg btn-full"
            onClick={handleCreate}
            disabled={loading}
          >
            {loading ? 'Creating…' : '🚀 Create Room'}
          </button>
        </div>

      </div>
    </div>
  )
}
