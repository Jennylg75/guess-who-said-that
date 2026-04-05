import React from 'react'
import { useNavigate } from 'react-router-dom'

export default function Home() {
  const nav = useNavigate()
  return (
    <div className="page">
      <div className="inner fade-in">

        <div className="tc" style={{ padding:'40px 0 20px' }}>
          <div style={{ fontSize:'3rem', marginBottom:'8px' }}>🎭</div>
          <h1 className="title">Guess Who<br />Said That?</h1>
          <p className="sub" style={{ marginTop:'8px' }}>Family Edition</p>
        </div>

        <div className="card card-glow card-center" style={{ marginBottom:'12px' }}>
          <p style={{ fontSize:'0.95rem', fontWeight:600, color:'var(--muted)', lineHeight:1.65, marginBottom:'22px' }}>
            One question. Everyone answers anonymously.<br />
            Then guess who said what — hours apart is fine!
          </p>
          <button className="btn btn-primary btn-lg btn-full" onClick={() => nav('/create')}>
            ✨ Create a Room
          </button>
          <button className="btn btn-ghost btn-full mt8" onClick={() => nav('/join')}>
            🔑 Join with a Code
          </button>
        </div>

        <div className="card">
          <h3>How it works</h3>
          {[
            ['🏠', 'Host creates a room', 'Share the code in your WhatsApp group'],
            ['✏️', 'Everyone answers the question', 'Secretly, on their own phone, whenever they\'re ready'],
            ['🕵️', 'Once all answers are in…', 'Everyone gets to guess who wrote which answer'],
            ['🏆', 'Scores reveal automatically', 'No video call needed — it all happens in the app'],
          ].map(([icon, title, sub]) => (
            <div key={title} className="row gap12" style={{ alignItems:'flex-start', marginBottom:'13px' }}>
              <span style={{ fontSize:'1.35rem' }}>{icon}</span>
              <div>
                <div className="fw8">{title}</div>
                <div style={{ color:'var(--muted)', fontSize:'0.88rem', marginTop:'2px' }}>{sub}</div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  )
}
