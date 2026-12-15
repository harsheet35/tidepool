const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
let world,
  seed = 2,
  paused = reduced,
  speed = 1,
  selected = 0,
  chosen,
  marks,
  points,
  carry,
  last = performance.now(),
  banner
const time = (t) => Math.floor(t / 3600) + ':' + String(Math.floor(t / 60) % 60).padStart(2, '0')
const graph = el('plot').getContext('2d')
function plot() {
  const first = points[0].t
  const x = (t) => 4 + ((t - first) * 590) / Math.max(600, world.time - first)
  const scale = 132 / Math.max(70, ...points.map((p) => Math.max(p.prey, p.hunters)))
  graph.clearRect(0, 0, 600, 148)
  graph.fillStyle = '#284049'
  for (const y of [8, 74, 140]) graph.fillRect(0, y, 600, 1.5)
  graph.fillStyle = '#ffc75b'
  marks = marks.filter((t) => t >= first)
  for (const t of marks) graph.fillRect(x(t), 0, 2, 145)
  for (const field of ['prey', 'hunters']) {
    const color = field === 'prey' ? mint : amber
    graph.beginPath()
    for (const p of points) graph.lineTo(x(p.t), 140 - p[field] * scale)
    graph.lineWidth = 4
    graph.strokeStyle = color
    graph.stroke()
    const p = points.at(-1)
    graph.fillStyle = color
    graph.beginPath()
    graph.arc(x(p.t), 140 - p[field] * scale, 5, 0, 7)
    graph.fill()
  }
  el('start').textContent = time(first)
}
const nameOf = (b) => (b.hunter ? 'Predator' : 'Prey') + ' #' + b.id
function options() {
  const field = el('who')
  field.replaceChildren(new Option('Choose a swimmer', '0'))
  for (const b of world.animals) field.add(new Option(nameOf(b), b.id))
  if (chosen && !world.animals.includes(chosen)) field.add(new Option(nameOf(chosen) + ' †', selected))
  field.value = String(selected)
}
function inspect() {
  const b = chosen
  const alive = world.animals.includes(b)
  const target = b ? [b] : world.animals
  const data = b
    ? [
        ['Family', b.g.id + 1],
        ['Generation', b.depth],
        ['Energy', alive ? Math.round(b.energy) : 'Died'],
        ['Habitat', habitats[region(b.x, b.y)]],
      ]
    : [
        ['Population', 'Trait means'],
        ['Oldest generation', Math.max(0, ...target.map((a) => a.depth))],
      ]
  for (const [i, label] of ['Speed', 'Size', 'Vision', 'Metabolism'].entries()) {
    const mean = target.reduce((v, a) => v + a.g.body[i], 0) / target.length
    data.push([label, target.length ? mean.toFixed(2) + '×' : '—'])
  }
  el('traits').innerHTML = data
    .map(([label, value]) => '<div>' + label + '<b>' + value + '</b></div>')
    .join('')
}
function record() {
  const prey = world.prey
  points.push({ t: world.time, prey, hunters: world.animals.length - prey })
  if (points.length > 161) points.shift()
  plot()
}
function update() {
  const w = world,
    n = w.animals.length,
    prey = w.prey
  el('replay').disabled = !w.time
  const families = new Map()
  for (const b of w.animals) families.set(b.g.id, (families.get(b.g.id) || 0) + 1)
  const dominant = Math.max(0, ...families.values())
  el('bands').innerHTML = [...families]
    .sort(([a], [b]) => a - b)
    .map(
      ([id, count]) =>
        '<span title="Family ' +
        (id + 1) +
        ' · ' +
        count +
        '" style="flex:' +
        count +
        ';background:' +
        familyColor(id) +
        '"></span>',
    )
    .join('')
  el('family').textContent =
    families.size + ' families · largest ' + (n ? Math.round((100 * dominant) / n) : 0) + '%'
  const lead = chosen?.g.id ?? [...families].find(([, size]) => size === dominant)?.[0]
  const clan = w.animals.filter((b) => b.g.id === lead)
  el('focus').innerHTML =
    lead === undefined
      ? 'No surviving families'
      : '<span style="color:' +
        familyColor(lead) +
        '">●</span> ' +
        (chosen ? 'Following' : 'Leading') +
        ' family ' +
        (lead + 1) +
        '<br> ' +
        (clan.length
          ? clan.length + ' alive · generation ' + Math.max(...clan.map((b) => b.depth))
          : 'No living descendants')
  el('clock').textContent = (!n ? 'Extinct' : paused ? 'Paused' : 'Live') + ' · ' + time(w.time)
  el('weather').textContent = [
    seasons[w.season],
    w.heat ? 'Heatwave' : '',
    w.drought ? 'Drought' : '',
    w.flip ? 'Diet swapped' : '',
  ]
    .filter(Boolean)
    .join(' · ')
  el('year').textContent = 'Year ' + (1 + Math.floor(w.time / 2400))
  el('pause').textContent = paused ? '▶ Play' : 'Ⅱ Pause'
  for (const [key, value] of Object.entries({
    prey,
    hunters: n - prey,
    born: w.births,
    dead: w.deaths,
    kills: w.kills,
  }))
    el(key).textContent = value
  el('end').hidden = n > 0
  for (const key of ['pause', 'dry', 'heat', 'flip']) el(key).disabled = !n
  if (!n) {
    el('announcement').hidden = true
    el('story').textContent = w.births + ' births · ' + w.kills + ' hunts · ' + time(w.time) + ' elapsed'
  }
  el('message').textContent = !n
    ? 'All families died out.'
    : !prey
      ? 'Prey extinct. Predators have no food.'
      : n === prey
        ? 'Predators extinct.'
        : 'Select a swimmer to follow its family.'
  if (document.activeElement !== el('who')) options()
  inspect()
}
function notice(text) {
  if (!world.animals.length) return
  clearTimeout(banner)
  el('announcement').textContent = text
  el('announcement').hidden = false
  banner = setTimeout(() => (el('announcement').hidden = true), 1400)
}
function rules() {
  for (const [id, key] of [
    ['heat', 'heat'],
    ['dry', 'drought'],
    ['flip', 'flip'],
  ])
    el(id).setAttribute('aria-pressed', world[key])
  el('food').innerHTML =
    '<span style="color:#baff83">● ' +
    (world.flip ? 'Poison' : 'Food') +
    '</span>　<span style="color:#ff86bb">◆ ' +
    (world.flip ? 'Food' : 'Poison') +
    '</span>'
}
function render() {
  paint(world, chosen, reduced)
}
function reset() {
  world = new Reef(seed)
  remember()
  selected = 0
  chosen = null
  points = []
  marks = []
  carry = 0
  el('seedLabel').textContent = 'Seed ' + seed
  el('announcement').hidden = true
  record()
  rules()
  update()
  render()
}
function frame(now) {
  if (
    !paused &&
    !el('ocean').hidden &&
    !el('book').open &&
    !el('cinema').open &&
    (!el('lens').open || (el('ancestry').hidden && !subject.died)) &&
    world.animals.length
  ) {
    const t = world.time,
      season = world.season
    carry += Math.max(0, Math.min(now - last, 100)) * 0.06 * speed
    while (carry >= 1 && world.animals.length) {
      carry--
      world.step(true)
      capture()
      if (world.time % 30 === 0 || !world.animals.length) record()
    }
    if (season !== world.season) notice(seasons[world.season] + ' begins')
    if (!world.animals.length || Math.floor(t / 6) !== Math.floor(world.time / 6)) update()
    if (el('lens').open) drawBrain()
    render()
  }
  last = now
  requestAnimationFrame(frame)
}
el('guide').onclick = () => el('book').showModal()
el('reset').onclick = el('again').onclick = reset
el('seed').onclick = () => {
  seed++
  reset()
}
el('pause').onclick = () => {
  paused = !paused
  update()
}
for (const button of document.querySelectorAll('[data-speed]'))
  button.onclick = () => {
    speed = +button.dataset.speed
    for (const other of document.querySelectorAll('[data-speed]'))
      other.setAttribute('aria-pressed', button === other)
  }
for (const [id, key, label] of [
  ['heat', 'heat', 'Heatwave'],
  ['dry', 'drought', 'Drought'],
  ['flip', 'flip', 'Diet swap'],
]) {
  el(id).onclick = () => {
    world[key] = !world[key]
    changes.push({ t: world.time, key, label, on: world[key] })
    marks.push(world.time)
    notice(label + (world[key] ? ' started' : ' ended'))
    rules()
    plot()
    update()
    render()
  }
}
function select(b) {
  chosen = b
  selected = b?.id || 0
  options()
  update()
  render()
}
el('who').onfocus = options
el('who').onchange = (e) => select(world.animals.find((b) => b.id === +e.target.value))
el('sea').onclick = (e) => {
  const rect = e.target.getBoundingClientRect()
  const x = (e.offsetX * Width) / rect.width,
    y = (e.offsetY * Height) / rect.height
  let closest = (18 * Width) / rect.width,
    pick
  for (const b of world.animals) {
    const d = Math.hypot(x - b.x, y - b.y)
    if (d < closest) {
      pick = b
      closest = d
    }
  }
  select(pick)
  if (pick) openLens(false)
}
for (const btn of ['live', 'lab'])
  el(btn).onclick = () => {
    el('ocean').hidden = btn === 'lab'
    el('study').hidden = btn === 'live'
    for (const id of ['live', 'lab']) el(id).setAttribute('aria-pressed', id === btn)
  }
let results = measured,
  nextSeed = 33
function report() {
  const groups = results.length / 10
  el('source').textContent =
    groups +
    ' matched groups · ' +
    results.length +
    ' simulations · seeds ' +
    results[0].seed +
    '–' +
    results.at(-1).seed +
    (results === measured ? ' · recorded in Node' : ' · run in this browser')
  let html = '',
    effects = []
  for (const shock of [false, true]) {
    html += '<h3>' + (shock ? 'Heatwave' : 'Normal seasons') + '</h3>'
    let gap = 0
    for (const mixed of [true, false]) {
      const { survivors, n } = stats(results, shock, mixed)
      const pct = (100 * survivors) / n
      gap += mixed ? pct : -pct
      html +=
        '<div class="row"><span>' +
        (mixed ? 'Four genomes' : 'One genome') +
        '</span><b>' +
        survivors +
        ' / ' +
        n +
        ' · ' +
        pct.toFixed(1) +
        '%</b></div><div class="bar"><div style="background:' +
        (mixed ? mint : amber) +
        ';width:' +
        pct +
        '%"></div></div>'
    }
    effects.push(gap)
  }
  el('restore').hidden = results === measured
  el('results').innerHTML = html
  const delta = effects[1] - effects[0]
  el('effect').textContent =
    'Mixed minus single survival was ' +
    effects[0].toFixed(1) +
    ' percentage points in normal seasons and ' +
    effects[1].toFixed(1) +
    ' during heat. The gap changed by ' +
    delta.toFixed(1) +
    ' points.'
  const paired = []
  for (let i = 0; i < results.length; i += 10) {
    const bank = results.slice(i, i + 10)
    const gap = (hot) =>
      Number(bank.find((r) => r.clone < 0 && r.shock === hot).alive > 0) -
      stats(bank, hot, false).survivors / 4
    paired.push(100 * (gap(true) - gap(false)))
  }
  const se = Math.sqrt(paired.reduce((sum, x) => sum + (x - delta) ** 2, 0) / (groups * (groups - 1)))
  const margin = se * (groups === 32 ? 2.04 : 2.262)
  el('effect').textContent +=
    ' Approximate 95% interval for the change: ' +
    (delta - margin).toFixed(1) +
    ' to ' +
    (delta + margin).toFixed(1) +
    ' points.'
}
el('restore').onclick = () => {
  results = measured
  report()
}
el('run').onclick = () => {
  const batch = trials(10, Reef, nextSeed),
    rows = []
  el('progress').hidden = false
  el('progress').value = 0
  el('run').disabled = true
  el('run').textContent = 'Running…'
  function advance() {
    const item = batch.next()
    if (!item.done) {
      rows.push(item.value)
      el('progress').value = rows.length
      setTimeout(advance, 0)
    } else {
      results = rows
      nextSeed += 10
      report()
      el('progress').hidden = true
      el('run').textContent = 'Run 10 new groups'
      el('run').disabled = false
    }
  }
  advance()
}
el('download').onclick = () => {
  const csv = [
    'seed,clone_index_minus_one_means_mixed,heatwave,prey,predators',
    ...results.map((r) => [r.seed, r.clone, r.shock, r.alive, r.hunters].join(',')),
  ].join('\n')
  const link = document.createElement('a')
  link.download = 'tidepool-' + results[0].seed + '.csv'
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
reset()
report()
requestAnimationFrame(frame)
