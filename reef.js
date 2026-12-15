const Width = 960,
  Height = 600,
  seasonLength = 600
const seasons = ['Spring', 'Summer', 'Autumn', 'Winter']
const habitats = ['Kelp beds', 'Open water', 'Coral reef']
function region(x, y) {
  const edge = x + 64 * Math.sin(y / 96) + 28 * Math.sin(y / 44 + x / 112)
  return edge < 300 ? 0 : edge < 660 ? 1 : 2
}
function randomStream(seed) {
  let n = seed >>> 0
  const next = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
  next.state = () => n
  return next
}
function genome(random, id) {
  // Speed, body radius, sensory range and metabolic rate are relative to species defaults.
  return {
    id,
    body: Array.from({ length: 4 }, () => 0.7 + random() * 0.6),
    brain: Array.from({ length: 37 }, () => 2 * random() - 1),
  }
}
function inherit(g, r) {
  return {
    id: g.id,
    body: g.body.map((v) => Math.max(0.55, Math.min(1.6, v + (r() - 0.5) * 0.16))),
    brain: g.brain.map((v) => (r() < 0.22 ? v + (r() - 0.5) * 1.2 : v)),
  }
}
function steering(b, tx, ty, rx, ry, trace) {
  const c = Math.cos(b.angle),
    s = Math.sin(b.angle),
    w = b.g.brain
  const x = tx * c + ty * s,
    y = ty * c - tx * s,
    u = rx * c + ry * s,
    v = ry * c - rx * s
  if (trace) {
    b.input = [x, y, u, v]
    b.hidden = []
  }
  let z = w[36]
  for (let i = 0; i < 6; i++) {
    const k = 5 * i
    const value = Math.tanh(w[k] * x + w[k + 1] * y + w[k + 2] * u + w[k + 3] * v + w[k + 4])
    if (trace) b.hidden.push(value)
    z += w[30 + i] * value
  }
  return Math.tanh(z)
}
class Reef {
  constructor(seed, founders = 64, clone = -1) {
    const r = randomStream(seed * 391 + 27),
      genes = randomStream(seed * 917 + 124)
    this.random = randomStream(seed * 23 + 11)
    this.time = this.births = this.deaths = this.kills = this.serial = 0
    this.drought = this.flip = this.heat = false
    this.animals = []
    this.events = []
    this.dots = Array.from({ length: 108 }, (_, i) => ({
      x: r() * Width,
      y: r() * Height,
      wait: 0,
      type: i % 4 === 0 ? 1 : 0,
    }))
    const bank = Array.from({ length: founders }, (_, i) => genome(genes, i))
    for (let i = 0; i < 72; i++) {
      const hunter = i >= 64
      this.animals.push({
        id: ++this.serial,
        hunter,
        g: hunter ? genome(genes, i) : bank[clone < 0 ? i % founders : clone],
        x: r() * Width,
        y: r() * Height,
        angle: r() * Math.PI * 2,
        age: 0,
        depth: 1,
        energy: (hunter ? 680 : 410) + r() * 120,
        cool: 0,
      })
    }
  }
  get season() {
    return Math.floor(this.time / seasonLength) % 4
  }
  get prey() {
    let n = 0
    for (const b of this.animals) if (!b.hunter) n++
    return n
  }
  step(trace = false) {
    if (!this.animals.length) return
    const r = this.random,
      season = this.season,
      all = this.animals
    if (trace) this.events = this.events.filter((e) => this.time - e.t < 20)
    if (!this.drought)
      for (const p of this.dots)
        if (p.wait > 0) {
          p.wait -= [1.3, 1, 0.82, 0.54][season] * (this.heat ? 0.12 : 1)
        }
    for (let j = 0; j < all.length; j++) {
      const b = all[(j + this.time) % all.length]
      if (b.energy <= 0) continue
      const [speed, size, sight, met] = b.g.body
      const zone = region(b.x, b.y),
        h = b.hunter
      const range = (h ? 185 : 140) * sight * (zone === 0 ? 0.74 : 1)
      let target = range * range,
        threat = target,
        tx = 0,
        ty = 0,
        rx = 0,
        ry = 0
      if (!h)
        for (const p of this.dots) {
          if (p.wait > 0) continue
          let x = p.x - b.x,
            y = p.y - b.y
          if (x > 480) x -= 960
          if (x < -480) x += 960
          if (y > 300) y -= 600
          if (y < -300) y += 600
          const d = x * x + y * y
          if (d < (5 * size + 5) ** 2) {
            const good = p.type === +this.flip
            b.energy += good ? 145 * met : -85
            if (trace) {
              b.flash = this.time
              b.good = good
            }
            p.wait = [85, 165, 110][zone]
            p.x = (p.x + Width + 100 * r() - 50) % Width
            p.y = (p.y + Height + 100 * r() - 50) % Height
          } else if (!p.type && d < target) {
            target = d
            tx = x
            ty = y
          } else if (p.type && d < threat) {
            threat = d
            rx = x
            ry = y
          }
        }
      for (const other of all) {
        if (other === b || other.energy <= 0 || (!h && !other.hunter)) continue
        let x = other.x - b.x,
          y = other.y - b.y
        if (x > 480) x -= 960
        if (x < -480) x += 960
        if (y > 300) y -= 600
        if (y < -300) y += 600
        const d = x * x + y * y
        if (h && !other.hunter) {
          if (b.cool <= 0 && d < (8 * size + 4 * other.g.body[1]) ** 2) {
            b.energy += 235 * met
            b.cool = 85
            other.energy = 0
            this.kills++
            if (trace) {
              b.flash = this.time
              b.good = true
            }
            target = range * range
            tx = ty = 0
            break
          }
          if (d < target) {
            target = d
            tx = x
            ty = y
          }
        } else if (d < threat) {
          threat = d
          rx = x
          ry = y
        }
      }
      const a = 1 / Math.sqrt(Math.max(1, target)) - 1 / range
      const f = 1 / Math.sqrt(Math.max(1, threat)) - 1 / range
      const turn = steering(b, tx * a, ty * a, rx * f, ry * f, trace)
      if (trace) {
        b.turn = turn
        b.tail ??= []
        b.tail.unshift([b.x, b.y])
        if (b.tail.length > 13) b.tail.pop()
      }
      b.angle += (turn * 0.32) / size
      const distance = (h ? 3.1 : 2.6) * speed * (h && zone === 2 ? 0.69 : 1)
      b.x = (b.x + distance * Math.cos(b.angle) + Width) % Width
      b.y = (b.y + distance * Math.sin(b.angle) + Height) % Height
      b.age++
      b.cool--
      b.energy -=
        (0.21 + 0.24 * speed ** 2 + 0.15 * size + 0.12 * sight + 0.26 * met ** 2) *
        (this.heat && zone !== 2 ? 1.75 : 1)
    }
    const next = []
    for (const b of all) {
      if (b.energy <= 0 || b.age >= (b.hunter ? 2300 : 1500)) {
        if (trace) b.died = this.time + 1
        this.deaths++
        if (trace) this.events.push({ x: b.x, y: b.y, t: this.time, birth: false })
        continue
      }
      next.push(b)
      if (b.energy >= (b.hunter ? 1080 : 710)) {
        b.energy /= 2
        this.births++
        next.push({
          parent: b.id,
          hunter: b.hunter,
          id: ++this.serial,
          g: inherit(b.g, r),
          age: 0,
          depth: b.depth + 1,
          angle: b.angle + Math.PI,
          x: b.x,
          y: b.y,
          energy: b.energy,
          cool: b.cool,
        })
        if (trace) this.events.push({ x: b.x, y: b.y, t: this.time, birth: true })
      }
    }
    this.animals = next
    this.time++
  }
}
if (typeof module !== 'undefined') module.exports = { Reef }
