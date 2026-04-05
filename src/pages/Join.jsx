import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchRoom } from '../lib/game'

export default function Join() {
  const nav = useNavigate()
  const [code, setCode]   = useState('')
  const [name, setName]   = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleJoin() {
    setError('')
    const c = code.trim().toUpperCase()
    const n = name.trim()
    if (c.length !== 6) return setError('Room code must be 6 letters.')
    if (!n) return setError('Please enter your name.')

    setLoading(true)
    const room = await fetchRoom(c)
    if (!room) {
      setError('Room not found. Check the code and try again.')
      setLoading(false)
      return
    }
    if (!room.players.includes(n)) {
      setError(`"${n}" isn't in this game. Players are: ${room.players.join(', ')}.`)
      setLoading(false)
      return
    }

    sessionStorage.setItem('gwst_name', n)
    sessionStorage.setItem('gwst_code', c)
    nav(`/room/${c}`)
  }

  return (
    <div className="page">
      <div className="inner fade-in">

        <div style={{ paddingTop:'20px', marginBottom:'4px' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => nav('/')}>← Back</button>
        </div>

        <div className="card card-center" style={{ marginTop:'8px' }}>
          <h2>Join a Room</h2>
          <p className="muted" style={{ marginTop:'5px', fontSize:'0.9rem' }}>
            Enter the code from your WhatsApp group
          </p>
        </div>

        <div className="card">
          <div className="fg">
            <span className="label">Room Code</span>
            <input
              type="text"
              className="code-input"
              maxLength={6}
              placeholder="ABCDEF"
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
              autoCapitalize="characters"
              autoCorrect="off"
            />
          </div>
          <div className="fg" style={{ marginBottom:0 }}>
            <span className="label">Your Name</span>
            <input
              type="text"
              placeholder="As the host set it — e.g. Jenny"
              value={name}
              onChange={e => setName(e.target.value)}
              autoCorrect="off"
            />
          </div>

          {error && (
            <div style={{ color:'var(--primary)', fontWeight:700, fontSize:'0.88rem', marginTop:'10px', textAlign:'center' }}>
              {error}
            </div>
          )}
        </div>

        <div className="card">
          <button
            className="btn btn-primary btn-lg btn-full"
            onClick={handleJoin}
            disabled={loading}
          >
            {loading ? 'Checking…' : '🔑 Join Room'}
          </button>
        </div>

      </div>
    </div>
  )
}
