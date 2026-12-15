const el = (id) => document.getElementById(id)
const ctx = el('sea').getContext('2d'),
  chart = el('chart').getContext('2d')
ctx.scale(1.5, 1.5)
const colours = ['#85ffc1', '#ff886c']
const water = rng(87)
const dust = Array.from({ length: 900 }, () => [water() * W, water() * H, water() * 1.4])
let pool,
  random,
  series,
  paused = false,
  rate = 1,
  pending = false,
  generation
function rules() {
  el('legend').innerHTML = colours
    .map(
      (color, i) =>
        '<span style="color:' +
        color +
        '">' +
        (i ? '◆ Coral' : '● Mint') +
        (+pool.reversed === i ? ' +1' : ' −1') +
        '</span>',
    )
    .join('')
  el('flip').textContent = pending ? 'Cancel swap' : 'Swap food & poison'
  el('hint').textContent = pending
    ? 'Food values swap at the start of generation ' + (generation + 1) + '.'
    : 'Let a preference evolve. Swap the food and watch the next generation struggle.'
}
function summary() {
  el('gen').textContent = String(generation).padStart(2, '0')
  el('families').textContent = new Set(pool.agents.map((b) => b.g.id)).size
  el('score').textContent = series.length ? series.at(-1).mean.toFixed(2) : '…'
  const points = series.slice(-60),
    scale = 80 / Math.max(5, ...points.map((p) => Math.abs(p.mean)))
  chart.clearRect(0, 0, 504, 190)
  chart.fillStyle = '#45606e'
  chart.fillRect(0, 94, 504, 2)
  points.forEach(({ mean, flip }, i) => {
    chart.fillStyle = mean >= 0 ? colours[0] : colours[1]
    chart.fillRect(i * 8.4, 95, 6, -mean * scale)
    if (flip) {
      chart.fillStyle = '#eac284'
      chart.fillRect(i * 8.4 - 1, 0, 2, 190)
    }
  })
  el('note').textContent = points.some((p) => p.flip)
    ? 'Mean score · gold marks swaps'
    : 'Mean score per swimmer'
  rules()
}
function reset() {
  random = rng(1)
  series = []
  generation = 1
  pending = false
  pool = new Pool(population(random), 1000)
  summary()
  render()
}
function render() {
  draw()
  el('bar').style.width = (100 * pool.tick) / LIFE + '%'
}
let carry = 0,
  last = performance.now()
function frame(now) {
  if (!paused) {
    carry += Math.max(0, Math.min(100, now - last)) * rate * 0.06
    let steps = Math.floor(carry)
    carry -= steps
    while (steps-- > 0) {
      pool.step(true)
      if (pool.tick === LIFE) {
        series.push({
          mean: pool.mean,
          flip: generation > 1 && series.at(-1).reversed !== pool.reversed,
          reversed: pool.reversed,
        })
        generation++
        pool = new Pool(
          breed(pool.ranked, random),
          999 + generation,
          pending ? !pool.reversed : pool.reversed,
        )
        pending = false
        summary()
      }
    }
    render()
  }
  last = now
  requestAnimationFrame(frame)
}
el('pause').onclick = () => {
  paused = !paused
  el('pause').textContent = paused ? 'Resume' : 'Pause'
}
el('flip').onclick = () => {
  pending = !pending
  rules()
}
el('reset').onclick = reset
const speeds = document.querySelectorAll('[data-rate]')
for (const button of speeds)
  button.onclick = () => {
    rate = Number(button.dataset.rate)
    for (const other of speeds) other.setAttribute('aria-pressed', String(other === button))
  }
reset()
requestAnimationFrame(frame)
