import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Home    from './pages/Home.jsx'
import Create  from './pages/Create.jsx'
import Join    from './pages/Join.jsx'
import Room    from './pages/Room.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/"           element={<Home />} />
      <Route path="/create"     element={<Create />} />
      <Route path="/join"       element={<Join />} />
      <Route path="/room/:code" element={<Room />} />
      <Route path="*"           element={<Navigate to="/" replace />} />
    </Routes>
  )
}
