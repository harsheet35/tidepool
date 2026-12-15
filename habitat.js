const el = (id) => document.getElementById(id)
const ctx = el('sea').getContext('2d'),
  chart = el('chart').getContext('2d')
ctx.scale(1.5, 1.5)
const colours = ['#85ffc1', '#ff967c']
const ink = (id) => 'hsl(' + ((175 + id * 137.5) % 360) + ',88%,75%)'
const water = rng(87)
const dust = Array.from({ length: 900 }, () => [water() * W, water() * H, water() * 1.4])
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
let pool,
  seed = 1,
  rate = 1,
  paused = reduced,
  historyPoints,
  marks,
  carry = 0,
  last = performance.now(),
  notice
for (let id = 0; id < N; id++) el('track').add(new Option('Family ' + (id + 1), id))
const selected = () => (el('track').value === '' ? null : Number(el('track').value))
function record() {
  const { tick, agents, meals, good } = pool
  const prev = historyPoints.at(-10)
  const eaten = meals - (prev?.meals ?? 0)
  const diet = eaten ? (100 * (good - (prev?.good ?? 0))) / eaten : null
  historyPoints.push({ tick, alive: agents.length, good, meals, diet })
  if (historyPoints.length > 241) historyPoints.shift()
  marks = marks.filter((t) => t >= historyPoints[0].tick)
  el('diet').textContent = '　━ Food ' + (diet === null ? '…' : Math.round(diet) + '%')
  plot()
}
function plot() {
  const points = historyPoints,
    first = points[0].tick
  const x = (t) => 4 + (590 * (t - first)) / Math.max(900, points.at(-1).tick - first)
  const scale = 146 / Math.max(100, ...points.map((p) => p.alive))
  chart.clearRect(0, 0, 600, 168)
  chart.fillStyle = '#294450'
  for (const y of [10, 83, 156]) chart.fillRect(0, y, 600, 1)
  chart.fillStyle = '#ffce75'
  for (const t of marks) chart.fillRect(x(t), 0, 2, 160)
  for (const [key, color] of [
    ['alive', '#96f5df'],
    ['diet', '#ceb5ff'],
  ]) {
    chart.beginPath()
    let connected = false
    for (const p of points) {
      if (p[key] === null) {
        connected = false
        continue
      }
      const y = 156 - p[key] * scale
      if (connected) chart.lineTo(x(p.tick), y)
      else chart.moveTo(x(p.tick), y)
      connected = true
    }
    chart.lineWidth = 4
    chart.strokeStyle = color
    chart.stroke()
    const p = points.at(-1)
    if (p[key] !== null) {
      chart.beginPath()
      chart.arc(x(p.tick), 156 - p[key] * scale, 5, 0, 7)
      chart.fillStyle = color
      chart.fill()
    }
  }
}
function tell(text) {
  el('banner').textContent = text
  el('banner').hidden = false
  clearTimeout(notice)
  notice = setTimeout(() => (el('banner').hidden = true), 1600)
  marks.push(pool.tick)
  plot()
}
function rules() {
  el('legend').innerHTML = colours
    .map(
      (color, i) =>
        '<span style="color:' +
        color +
        '">' +
        (i ? '◆ Coral' : '● Mint') +
        (+pool.reversed === i ? ' +155' : ' −90') +
        '</span>',
    )
    .join('')
  el('rule').innerHTML = pool.reversed
    ? '<span style="color:#ff967c">◆ Food</span>　<span style="color:#85ffc1">● Poison</span>'
    : '<span style="color:#85ffc1">● Food</span>　<span style="color:#ff967c">◆ Poison</span>'
  el('dry').textContent = pool.dry ? 'Resume regrowth' : 'Stop regrowth'
  el('dry').setAttribute('aria-pressed', pool.dry)
  document.querySelector('.tank').classList.toggle('dry', pool.dry)
  el('status').textContent = pool.dry
    ? 'Drought. Eaten dots stay gone.'
    : 'Eaten dots grow back after 75 steps.'
}
function summary() {
  const n = pool.agents.length
  const counts = new Map()
  for (const b of pool.agents) counts.set(b.g.id, (counts.get(b.g.id) || 0) + 1)
  el('bands').innerHTML = [...counts]
    .sort(([a], [b]) => a - b)
    .map(
      ([id, k]) =>
        '<span title="Family ' +
        (id + 1) +
        ': ' +
        k +
        '" style="flex:' +
        k +
        ';background:' +
        ink(id) +
        '"></span>',
    )
    .join('')
  el('alive').textContent = n
  el('total').textContent = n + ' alive'
  el('delta').textContent = n === N ? '60 at start' : (n > N ? '+' : '') + (n - N) + ' since start'
  el('born').textContent = pool.births
  el('dead').textContent = pool.deaths
  el('families').textContent = counts.size
  const seconds = Math.floor(pool.tick / 60)
  el('time').textContent = [Math.floor(seconds / 60), seconds % 60]
    .map((i) => String(i).padStart(2, '0'))
    .join(':')
  el('state').textContent = !n ? 'Extinct' : paused ? 'Paused' : pool.dry ? 'Drought' : 'Live'
  el('pause').textContent = paused ? 'Resume' : 'Pause'
  const id = selected()
  const family = pool.agents.filter((b) => b.g.id === id)
  el('details').textContent =
    id === null
      ? 'Pick a swimmer in the water.'
      : family.length
        ? family.length + ' alive · deepest generation ' + (1 + Math.max(...family.map((b) => b.depth)))
        : 'This family died out.'
  el('end').hidden = !!n
  for (const name of ['pause', 'flip', 'dry']) el(name).disabled = !n
  if (!n) {
    el('banner').hidden = true
    el('outcome').textContent = pool.births + ' births · ' + el('time').textContent + ' survived'
    el('status').textContent = 'All families died out. Replay or try a new seed.'
  }
}
function reset() {
  pool = new Habitat(seed)
  carry = 0
  historyPoints = []
  marks = []
  el('seed').textContent = String(seed).padStart(2, '0')
  el('track').value = ''
  el('banner').hidden = true
  rules()
  record()
  summary()
  render()
}
function render() {
  draw(selected(), reduced)
}
function frame(now) {
  if (!paused && pool.agents.length) {
    const prev = pool.tick
    carry += Math.max(0, Math.min(100, now - last)) * rate * 0.06
    while (carry >= 1 && pool.agents.length) {
      carry--
      pool.step(true)
      if (pool.tick % 30 === 0 || !pool.agents.length) record()
    }
    if (!pool.agents.length || Math.floor(prev / 6) !== Math.floor(pool.tick / 6)) summary()
    render()
  }
  last = now
  requestAnimationFrame(frame)
}
el('pause').onclick = () => {
  paused = !paused
  summary()
}
el('flip').onclick = () => {
  pool.reversed = !pool.reversed
  rules()
  tell('Food & poison swapped')
}
el('dry').onclick = () => {
  pool.dry = !pool.dry
  rules()
  summary()
  tell(pool.dry ? 'Drought started' : 'Regrowth resumed')
}
el('track').onchange = () => {
  summary()
  render()
}
el('sea').onclick = (e) => {
  const rect = el('sea').getBoundingClientRect()
  const x = (e.offsetX * W) / rect.width,
    y = (e.offsetY * H) / rect.height
  let distance = Math.max(23, (16 * W) / rect.width)
  el('track').value = ''
  for (const b of pool.agents) {
    const d = Math.hypot(b.x - x, b.y - y)
    if (d < distance) {
      distance = d
      el('track').value = b.g.id
    }
  }
  el('track').onchange()
}
el('reset').onclick = el('replay').onclick = reset
el('new').onclick = () => {
  seed++
  reset()
}
const speeds = document.querySelectorAll('[data-rate]')
for (const button of speeds)
  button.onclick = () => {
    rate = Number(button.dataset.rate)
    for (const other of speeds) other.setAttribute('aria-pressed', String(other === button))
  }
reset()
requestAnimationFrame(frame)
