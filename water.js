const el = (id) => document.getElementById(id)
const ctx = el('sea').getContext('2d')
ctx.scale(1.5, 1.5)
const mint = '#81f4e1',
  amber = '#ffb477'
const familyColor = (id) => 'hsl(' + ((id * 137 + 160) % 360) + ' 77% 71%)'
const backdrop = document.createElement('canvas')
backdrop.width = 1440
backdrop.height = 900
const sea = backdrop.getContext('2d')
sea.scale(1.5, 1.5)
function seabed() {
  const r = randomStream(601)
  const wash = sea.createLinearGradient(0, 0, 960, 500)
  ;['#104c47', '#073444', '#062334', '#172c46', '#49335a'].forEach((c, i) => wash.addColorStop(i / 4, c))
  sea.fillStyle = wash
  sea.fillRect(0, 0, 960, 600)
  for (let i = 0; i < 75; i++) {
    const x = 960 * r(),
      y = 600 * r(),
      radius = 60 + 200 * r()
    const shade = sea.createRadialGradient(x, y, 0, x, y, radius)
    shade.addColorStop(0, i % 3 ? '#00172242' : '#57ffec11')
    shade.addColorStop(1, '#09172a00')
    sea.fillStyle = shade
    sea.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
  }
  for (let side = 0; side < 2; side++) {
    sea.save()
    if (side) {
      sea.translate(960, 600)
      sea.rotate(Math.PI)
    }
    for (let contour = 0; contour < 34; contour++) {
      sea.beginPath()
      sea.moveTo(0, -1)
      for (let y = -1; y <= 605; y += 4) {
        const x =
          contour * 9 +
          32 * Math.cos(y / 47 + side) +
          19 * Math.sin(y / 81 + contour / 8) +
          7 * Math.cos(y / 15 + contour / 4)
        sea.lineTo(x, y)
      }
      sea.lineTo(0, 605)
      sea.fillStyle = side ? '#bc628c04' : '#3fffc504'
      sea.strokeStyle = side ? '#dc97de18' : '#79ffdc18'
      sea.fill()
      sea.stroke()
    }
    for (let i = 0; i < 105; i++) {
      const x = r() ** 2 * 180,
        y = r() * 600
      sea.save()
      sea.translate(x, y)
      sea.rotate(r() * 6.28)
      sea.globalAlpha = 0.15 + 0.18 * r()
      if (!side) {
        for (let j = 0; j < 8; j++) {
          sea.rotate(0.78)
          const l = 8 + 34 * r()
          sea.beginPath()
          sea.moveTo(0, 0)
          sea.bezierCurveTo(-9, l * 0.35, 4, l * 0.75, 1, l)
          sea.bezierCurveTo(8, l * 0.64, 1, l * 0.28, 0, 0)
          sea.fillStyle = j % 2 ? '#399e82' : '#095754'
          sea.fill()
        }
      } else {
        for (let j = 0; j < 10; j++) {
          sea.rotate(0.63)
          const l = 6 + 24 * r()
          sea.strokeStyle = j % 2 ? '#e2729c' : '#ca80a4'
          sea.lineCap = 'round'
          sea.lineWidth = 3
          sea.beginPath()
          sea.moveTo(0, 0)
          sea.quadraticCurveTo(6, 8, 0, l)
          sea.moveTo(2, l * 0.57)
          sea.lineTo(-5, l * 0.8)
          sea.stroke()
        }
      }
      sea.restore()
    }
    sea.restore()
  }
  for (let i = 0; i < 2600; i++) {
    sea.fillStyle = i % 12 ? '#c2efff2a' : '#b8ffff66'
    sea.fillRect(960 * r(), 600 * r(), 1.7 * r(), 1.7 * r())
  }
}
seabed()
function paint(w, chosen, quiet, ctxOverride = ctx) {
  const ctx = ctxOverride
  ctx.drawImage(backdrop, 0, 0, 960, 600)
  ctx.fillStyle = ['#1bffaf08', '#ffda6510', '#e46e3915', '#5781ed21'][w.season]
  ctx.fillRect(0, 0, 960, 600)
  if (w.heat || w.drought) {
    ctx.fillStyle = w.heat ? '#dc4e2736' : '#ad763832'
    ctx.fillRect(0, 0, 960, 600)
  }
  for (const p of w.dots) {
    if (p.wait > 0) continue
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.shadowColor = ctx.fillStyle = p.type ? '#ff86bb' : '#baff83'
    ctx.shadowBlur = 9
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
  for (const b of w.animals) {
    const color = b.hunter ? amber : mint
    const s =
      b.g.body[1] *
      (b.hunter ? 1.42 : 1) *
      (0.8 + 0.45 * Math.min(1, b.energy / (b.hunter ? 1080 : 710)))
    const selected = chosen?.g.id === b.g.id
    ctx.save()
    if (chosen && !selected) ctx.globalAlpha = 0.28
    if (selected) {
      ctx.lineWidth = 1.5
      ctx.strokeStyle = '#fff'
      ctx.beginPath()
      ctx.arc(b.x, b.y, 14 * s, 0, 7)
      ctx.stroke()
    }
    if (chosen === b) {
      ctx.strokeStyle = '#ffffff45'
      ctx.setLineDash([4, 6])
      ctx.beginPath()
      ctx.arc(b.x, b.y, (b.hunter ? 185 : 140) * b.g.body[2] * (region(b.x, b.y) === 0 ? 0.74 : 1), 0, 7)
      ctx.stroke()
      ctx.setLineDash([])
    }
    let x = b.x,
      y = b.y
    ctx.lineCap = 'round'
    for (const [i, [nx, ny]] of (b.tail ?? []).entries()) {
      if (quiet || Math.abs(x - nx) > 480 || Math.abs(y - ny) > 300) break
      ctx.lineWidth = (4 - i * 0.28) * s
      ctx.strokeStyle = color + Math.round(150 - 10 * i).toString(16)
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(nx, ny)
      ctx.stroke()
      x = nx
      y = ny
    }
    ctx.translate(b.x, b.y)
    ctx.rotate(b.angle)
    ctx.scale(s, s)
    const phase = quiet ? 0 : Math.sin(w.time * 0.28 + b.id) * 2.8
    ctx.fillStyle = color + 'ad'
    ctx.beginPath()
    ctx.moveTo(-6, 0)
    ctx.lineTo(-16, phase - 4)
    ctx.lineTo(-14, phase)
    ctx.lineTo(-16, phase + 4)
    ctx.fill()
    ctx.fillStyle = ctx.shadowColor =
      !quiet && w.time - b.flash < 7 ? (b.good ? '#fff' : '#ff75b3') : color
    ctx.shadowBlur = 10
    ctx.beginPath()
    ctx.moveTo(-10, phase * 0.3)
    if (b.hunter) {
      ctx.lineTo(-5, -8)
      ctx.lineTo(10, 0)
      ctx.lineTo(-5, 8)
    } else ctx.bezierCurveTo(13, -16, 13, 16, -10, phase * 0.3)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = '#0b303c'
    ctx.beginPath()
    ctx.arc(3, -1, 1.8, 0, 7)
    ctx.fill()
    ctx.fillStyle = '#ffffffb0'
    ctx.fillRect(-5, -1, 4, 1.4)
    ctx.restore()
  }
  if (!quiet)
    for (const e of w.events) {
      ctx.save()
      ctx.translate(e.x, e.y)
      const f = (w.time - e.t) / 21,
        r = 6 + 16 * f
      ctx.globalAlpha = 1 - f
      ctx.strokeStyle = e.birth ? mint : '#ff91a0'
      ctx.lineWidth = 2
      ctx.beginPath()
      if (e.birth) ctx.arc(0, 0, r, 0, 7)
      else {
        ctx.moveTo(-r, -r)
        ctx.lineTo(r, r)
        ctx.moveTo(-r, r)
        ctx.lineTo(r, -r)
      }
      ctx.stroke()
      ctx.restore()
    }
}
