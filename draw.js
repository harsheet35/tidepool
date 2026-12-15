function draw(id = null, quiet = false) {
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#a6e6ff44'
  for (const [x, y, r] of dust) ctx.fillRect(x, y, r, r)
  for (const p of pool.dots) {
    if (p.ready > pool.tick) continue
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.shadowColor = ctx.fillStyle = colours[p.type]
    ctx.shadowBlur = 12
    if (p.type) {
      ctx.rotate(Math.PI / 4)
      ctx.fillRect(-2.6, -2.6, 5.2, 5.2)
    } else {
      ctx.beginPath()
      ctx.arc(0, 0, 3, 0, 7)
      ctx.fill()
    }
    ctx.restore()
  }
  for (const b of pool.agents) {
    const hue = (175 + b.g.id * 137.5) % 360
    const color = 'hsl(' + hue + ',88%,75%)'
    const glow = id === null || b.g.id === id ? 1 : 0.14
    const size = b.energy === undefined ? 1 : 0.55 + b.energy / 480
    ctx.strokeStyle = color
    ctx.lineCap = 'round'
    let x = b.x,
      y = b.y
    for (let i = 0; i < b.trail.length; i++) {
      const [nx, ny] = b.trail[i]
      if (Math.abs(nx - x) > W / 2 || Math.abs(ny - y) > H / 2) break
      ctx.globalAlpha = glow * (0.7 - i * 0.046)
      ctx.lineWidth = size * (5 - i * 0.32)
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(nx, ny)
      ctx.stroke()
      x = nx
      y = ny
    }
    ctx.globalAlpha = glow
    ctx.save()
    ctx.translate(b.x, b.y)
    ctx.rotate(b.a)
    const flash = !quiet && pool.tick - b.flash < 12
    if (flash || id === b.g.id) {
      ctx.strokeStyle = flash ? colours[b.good ? 0 : 1] : '#fff'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(0, 0, flash ? 8 + pool.tick - b.flash : 13, 0, 7)
      ctx.stroke()
    }
    ctx.scale(size, size)
    ctx.fillStyle = ctx.shadowColor = flash ? colours[b.good ? 0 : 1] : color
    ctx.shadowBlur = 15
    ctx.beginPath()
    ctx.moveTo(-12, 0)
    ctx.bezierCurveTo(9, -14, 9, 14, -12, 0)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = '#0a1b28'
    ctx.beginPath()
    ctx.arc(1, 0, 1.9, 0, 7)
    ctx.fill()
    ctx.restore()
  }

  ctx.globalAlpha = 1
  if (!quiet)
    for (const e of pool.events || []) {
      const f = (pool.tick - e.time) / 30
      ctx.save()
      ctx.translate(e.x, e.y)
      ctx.strokeStyle = e.birth ? colours[0] : colours[1]
      ctx.lineWidth = 2
      ctx.globalAlpha = 1 - f
      const r = 6 + f * 21
      ctx.beginPath()
      if (e.birth) {
        ctx.arc(0, 0, r, 0, 7)
        ctx.moveTo(r * 0.6, 0)
        ctx.arc(0, 0, r * 0.6, 0, 7)
      } else {
        ctx.moveTo(-r, -r)
        ctx.lineTo(r, r)
        ctx.moveTo(-r, r)
        ctx.lineTo(r, -r)
      }
      ctx.stroke()
      ctx.restore()
    }
}
