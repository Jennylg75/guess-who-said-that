import { useEffect, useRef } from 'react'

// Creates a canvas element directly in the DOM — no JSX needed in this file
export function useConfetti(trigger) {
  const canvasRef = useRef(null)

  // Create and attach the canvas element once on mount
  useEffect(() => {
    const canvas = document.createElement('canvas')
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999'
    document.body.appendChild(canvas)
    canvasRef.current = canvas
    return () => canvas.remove()
  }, [])

  // Fire confetti whenever trigger increments
  useEffect(() => {
    if (!trigger) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    canvas.width  = window.innerWidth
    canvas.height = window.innerHeight

    const colors = ['#FF6B9D','#FFD93D','#6BCB77','#4D96FF','#C77DFF','#FF922B']
    let particles = Array.from({ length: 90 }, () => ({
      x: Math.random() * canvas.width, y: -20,
      w: Math.random() * 10 + 5, h: Math.random() * 5 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      vx: (Math.random() - 0.5) * 4, vy: Math.random() * 4 + 2,
      angle: Math.random() * Math.PI * 2, spin: (Math.random() - 0.5) * 0.2,
    }))

    let af
    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.07; p.angle += p.spin
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle)
        ctx.fillStyle = p.color; ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h)
        ctx.restore()
      })
      particles = particles.filter(p => p.y < canvas.height + 30)
      if (particles.length) af = requestAnimationFrame(animate)
    }
    animate()
    const timer = setTimeout(() => {
      cancelAnimationFrame(af)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }, 3500)
    return () => { cancelAnimationFrame(af); clearTimeout(timer) }
  }, [trigger])

  return canvasRef
}
