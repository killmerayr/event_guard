import React, { useEffect, useRef } from 'react'

export default function SimpleMap() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    const w = canvas.width
    const h = canvas.height

    // Background
    ctx.fillStyle = '#f5f7f9'
    ctx.fillRect(0, 0, w, h)

    // Map boundary
    ctx.strokeStyle = '#2b8cc4'
    ctx.lineWidth = 2
    ctx.setLineDash([8, 4])
    ctx.strokeRect(50, 40, 900, 770)
    ctx.setLineDash([])

    // Buildings (simple rectangles for clarity)
    const buildings = [
      { name: 'Building A', x: 120, y: 80, w: 320, h: 150, entrances: [{ x: 120, y: 180 }, { x: 290, y: 80 }] },
      { name: 'Building B', x: 280, y: 350, w: 280, h: 220, entrances: [{ x: 280, y: 570 }] },
      { name: 'Building C', x: 620, y: 350, w: 240, h: 220, entrances: [{ x: 750, y: 350 }] }
    ]

    buildings.forEach(b => {
      ctx.fillStyle = '#d0e8f2'
      ctx.strokeStyle = '#2b8cc4'
      ctx.lineWidth = 2
      ctx.fillRect(b.x, b.y, b.w, b.h)
      ctx.strokeRect(b.x, b.y, b.w, b.h)

      // Building name
      ctx.fillStyle = '#0f1720'
      ctx.font = 'bold 14px Arial'
      ctx.textAlign = 'center'
      ctx.fillText(b.name, b.x + b.w / 2, b.y + b.h / 2)
    })

    // Draw entrances (orange circles)
    buildings.forEach(b => {
      b.entrances.forEach(en => {
        ctx.fillStyle = '#ff9f40'
        ctx.strokeStyle = '#ff8c00'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(en.x, en.y, 8, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()

        // Entrance label
        ctx.fillStyle = '#ff8c00'
        ctx.font = 'bold 10px Arial'
        ctx.textAlign = 'center'
        ctx.fillText('E', en.x, en.y + 3)
      })
    })

    // Draw turnstiles (outside entrances, green squares with pattern)
    buildings.forEach(b => {
      b.entrances.forEach((en, idx) => {
        const offset = idx === 0 ? 20 : -20
        const tsx = en.x + offset
        const tsy = en.y

        // Turnstile base
        ctx.fillStyle = '#3fb37f'
        ctx.fillRect(tsx - 7, tsy - 7, 14, 14)

        // Turnstile pattern (diagonal lines)
        ctx.strokeStyle = '#2d5016'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(tsx - 5, tsy - 7)
        ctx.lineTo(tsx + 5, tsy + 7)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(tsx + 5, tsy - 7)
        ctx.lineTo(tsx - 5, tsy + 7)
        ctx.stroke()
      })
    })

    // Draw cameras (mixed: inside and on edges, with various shapes)
    const cameras = [
      // Building A cameras
      { x: 180, y: 110, type: 'circle' }, // inside
      { x: 380, y: 140, type: 'diamond' }, // edge
      { x: 150, y: 230, type: 'triangle' }, // edge

      // Building B cameras
      { x: 320, y: 380, type: 'circle' }, // inside
      { x: 420, y: 410, type: 'diamond' }, // inside
      { x: 280, y: 570, type: 'triangle' }, // edge

      // Building C cameras
      { x: 680, y: 390, type: 'circle' }, // inside
      { x: 800, y: 450, type: 'diamond' } // edge
    ]

    cameras.forEach(cam => {
      ctx.fillStyle = '#f5c16a'
      ctx.strokeStyle = '#d89b3a'
      ctx.lineWidth = 1.5

      if (cam.type === 'circle') {
        ctx.beginPath()
        ctx.arc(cam.x, cam.y, 6, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      } else if (cam.type === 'diamond') {
        ctx.beginPath()
        ctx.moveTo(cam.x, cam.y - 7)
        ctx.lineTo(cam.x + 7, cam.y)
        ctx.lineTo(cam.x, cam.y + 7)
        ctx.lineTo(cam.x - 7, cam.y)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
      } else if (cam.type === 'triangle') {
        ctx.beginPath()
        ctx.moveTo(cam.x, cam.y - 8)
        ctx.lineTo(cam.x + 8, cam.y + 6)
        ctx.lineTo(cam.x - 8, cam.y + 6)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
      }
    })

    // Draw security post (small house icon)
    const postX = 850
    const postY = 680
    ctx.fillStyle = '#d4a574'
    ctx.fillRect(postX - 20, postY - 15, 40, 30)
    ctx.strokeStyle = '#8b6f47'
    ctx.lineWidth = 2
    ctx.strokeRect(postX - 20, postY - 15, 40, 30)

    // Roof
    ctx.fillStyle = '#8b6f47'
    ctx.beginPath()
    ctx.moveTo(postX - 20, postY - 15)
    ctx.lineTo(postX, postY - 30)
    ctx.lineTo(postX + 20, postY - 15)
    ctx.closePath()
    ctx.fill()

    // Door
    ctx.fillStyle = '#5a4a3a'
    ctx.fillRect(postX - 6, postY - 5, 12, 20)

    // Legend (bottom right, doesn't obstruct)
    ctx.fillStyle = 'white'
    ctx.strokeStyle = '#e6e9ee'
    ctx.lineWidth = 1
    ctx.fillRect(w - 200, h - 180, 180, 160)
    ctx.strokeRect(w - 200, h - 180, 180, 160)

    ctx.fillStyle = '#0f1720'
    ctx.font = 'bold 13px Arial'
    ctx.textAlign = 'left'
    ctx.fillText('Легенда', w - 190, h - 160)

    // Legend items
    const items = [
      { label: 'Турникеты', x: w - 180, y: h - 130, type: 'turnstile' },
      { label: 'Камеры', x: w - 180, y: h - 100, type: 'camera' },
      { label: 'Входы', x: w - 180, y: h - 70, type: 'entrance' },
      { label: 'Пост охраны', x: w - 180, y: h - 40, type: 'post' }
    ]

    items.forEach(item => {
      ctx.font = 'normal 11px Arial'
      ctx.fillStyle = '#333'
      ctx.textAlign = 'left'

      if (item.type === 'turnstile') {
        ctx.fillStyle = '#3fb37f'
        ctx.fillRect(item.x - 15, item.y - 10, 12, 12)
        ctx.strokeStyle = '#2d5016'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(item.x - 13, item.y - 10)
        ctx.lineTo(item.x - 7, item.y - 4)
        ctx.stroke()
      } else if (item.type === 'camera') {
        ctx.fillStyle = '#f5c16a'
        ctx.beginPath()
        ctx.arc(item.x - 10, item.y - 4, 5, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#d89b3a'
        ctx.stroke()
      } else if (item.type === 'entrance') {
        ctx.fillStyle = '#ff9f40'
        ctx.beginPath()
        ctx.arc(item.x - 10, item.y - 4, 5, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#ff8c00'
        ctx.stroke()
      } else if (item.type === 'post') {
        ctx.fillStyle = '#d4a574'
        ctx.fillRect(item.x - 15, item.y - 10, 14, 12)
        ctx.strokeStyle = '#8b6f47'
        ctx.stroke()
      }

      ctx.fillStyle = '#0f1720'
      ctx.textAlign = 'left'
      ctx.fillText(item.label, item.x + 5, item.y)
    })
  }, [])

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <canvas
        ref={canvasRef}
        width={1000}
        height={850}
        style={{ border: '1px solid #ccc', maxWidth: '100%', maxHeight: '100%' }}
      />
    </div>
  )
}
