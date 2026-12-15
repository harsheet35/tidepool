const W = 960,
  H = 600,
  N = 60,
  LIFE = 360,
  DOTS = 90
function rng(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function population(random) {
  return Array.from({ length: N }, (_, id) => ({
    id,
    weights: Array.from({ length: 37 }, () => 2 * random() - 1),
  }))
}
function mutate(p, random) {
  return { id: p.id, weights: p.weights.map((w) => (random() < 0.22 ? w + (random() - 0.5) * 1.4 : w)) }
}
function breed(ranked, random) {
  return Array.from({ length: N }, (_, i) => {
    if (i < 3) return ranked[i]
    const p = ranked[Math.floor(random() * 14)]
    return mutate(p, random)
  })
}
class Pool {
  constructor(genomes, seed, reversed = false) {
    const random = rng(seed)
    this.tick = 0
    this.reversed = reversed
    this.agents = genomes.map((g) => ({
      g,
      x: random() * W,
      y: random() * H,
      a: random() * Math.PI * 2,
      score: 0,
      trail: [],
    }))
    this.dots = Array.from({ length: DOTS }, (_, i) => ({
      x: random() * W,
      y: random() * H,
      type: i % 2,
    }))
    this.random = random
  }
  step(trace = false) {
    const count = this.agents.length
    // Rotate first mover so elite slots don't always claim contested food first.
    for (let j = 0; j < count; j++) {
      const b = this.agents[(this.tick + j) % count]
      const c = Math.cos(b.a),
        s = Math.sin(b.a)
      let ax = 0,
        ay = 0,
        bx = 0,
        by = 0,
        da = 22500,
        db = 22500
      for (const p of this.dots) {
        if (p.ready > this.tick) continue
        let x = p.x - b.x,
          y = p.y - b.y
        if (x > W / 2) x -= W
        if (x < -W / 2) x += W
        if (y > H / 2) y -= H
        if (y < -H / 2) y += H
        const d = x * x + y * y
        if (d < 81) {
          this.consume(b, p)
        } else if (p.type === 0 && d < da) {
          da = d
          ax = x
          ay = y
        } else if (p.type === 1 && d < db) {
          db = d
          bx = x
          by = y
        }
      }
      // Each colour contributes bearing and proximity in the swimmer's frame.
      const u = 1 / Math.sqrt(da) - 1 / 150,
        v = 1 / Math.sqrt(db) - 1 / 150
      const x1 = (c * ax + s * ay) * u,
        y1 = (c * ay - s * ax) * u,
        x2 = (c * bx + s * by) * v,
        y2 = (c * by - s * bx) * v
      const w = b.g.weights
      let z = w[36]
      for (let i = 0; i < 30; i += 5)
        z +=
          w[30 + i / 5] * Math.tanh(w[i] * x1 + w[i + 1] * y1 + w[i + 2] * x2 + w[i + 3] * y2 + w[i + 4])
      if (trace) {
        b.trail.unshift([b.x, b.y])
        if (b.trail.length > 14) b.trail.pop()
      }
      b.a += 0.26 * Math.tanh(z)
      b.x = (b.x + 2.6 * Math.cos(b.a) + W) % W
      b.y = (b.y + 2.6 * Math.sin(b.a) + H) % H
    }
    this.tick++
  }
  consume(b, p) {
    b.score += p.type === Number(this.reversed) ? 1 : -1
    p.x = this.random() * W
    p.y = this.random() * H
  }
  get mean() {
    return this.agents.reduce((sum, b) => sum + b.score, 0) / N
  }
  get ranked() {
    return [...this.agents].sort((a, b) => b.score - a.score).map((b) => b.g)
  }
}
class Habitat extends Pool {
  constructor(seed) {
    super(population(rng(seed)), 1000 + seed)
    this.meals = 0
    this.good = 0
    this.births = 0
    this.deaths = 0
    this.dry = false
    this.events = []
    for (const b of this.agents) {
      b.energy = 340 + this.random() * 160
      b.age = 0
      b.depth = 0
    }
  }
  consume(b, p) {
    const good = p.type === Number(this.reversed)
    this.meals++
    if (good) this.good++
    b.energy += good ? 155 : -90
    b.flash = this.tick
    b.good = good
    p.ready = this.tick + 75
    p.x = this.random() * W
    p.y = this.random() * H
  }
  step(trace = false) {
    if (!this.agents.length) return
    if (this.dry) for (const p of this.dots) if (p.ready > this.tick) p.ready++
    super.step(trace)
    const next = []
    this.events = this.events.filter((e) => this.tick - e.time < 30)
    for (const b of this.agents) {
      b.age++
      b.energy--
      if (b.energy <= 0 || b.age >= 1600) {
        this.deaths++
        if (trace) this.events.push({ x: b.x, y: b.y, time: this.tick, birth: false })
        continue
      }
      next.push(b)
      if (b.energy >= 640) {
        b.energy /= 2
        this.births++
        if (trace) this.events.push({ x: b.x, y: b.y, time: this.tick, birth: true })
        next.push({
          g: mutate(b.g, this.random),
          x: b.x,
          y: b.y,
          a: b.a + Math.PI,
          age: 0,
          energy: b.energy,
          depth: b.depth + 1,
          trail: [],
        })
      }
    }
    this.agents = next
  }
}
if (typeof module !== 'undefined') module.exports = { Habitat, Pool, breed, population, rng, LIFE }
