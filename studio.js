// Only the interactive world keeps a genealogy. Lab runs have no recording overhead.
let archive, changes, checkpoints, spacing, subject
function remember() {
  archive = new Map(world.animals.map((b) => [b.id, b]))
  changes = []
  checkpoints = []
  spacing = 300
}
function capture() {
  const first = archive.size
  if (world.serial > first) for (const b of world.animals) if (b.id > first) archive.set(b.id, b)
  if (world.time % spacing === 0) {
    const { random, ...data } = world
    checkpoints.push({ data: structuredClone(data), state: random.state(), cursor: changes.length })
    if (checkpoints.length > 32) {
      checkpoints = checkpoints.filter((_, i) => i % 2 === 1)
      spacing *= 2
    }
  }
}
function familyList() {
  const groups = new Map()
  for (const b of archive.values()) {
    if (!groups.has(b.g.id)) groups.set(b.g.id, [])
    groups.get(b.g.id).push(b)
  }
  return [...groups.values()].sort((a, b) => b.length - a.length)
}
function openLens(tree) {
  if (!el('lens').open) {
    const groups = familyList()
    const largest = groups.find((list) => list.some((b) => !b.died)) || groups[0]
    subject =
      chosen ||
      largest.findLast((b) => !b.died && b.input) ||
      largest.findLast((b) => !b.died) ||
      largest.at(-1)
    el('lens').showModal()
  }
  el('ancestry').hidden = !tree
  el('signals').hidden = tree
  el('lensTitle').textContent = tree ? 'Family tree' : 'Neural network'
  el('alternate').textContent = tree ? 'Neural network' : 'Family tree'
  el('follow').textContent = subject.died ? 'View family in reef' : 'Follow #' + subject.id + ' in reef'
  if (tree) drawTree()
  else drawBrain()
}
function drawTree() {
  const groups = familyList()
  const family = groups.find((list) => list[0].g.id === subject.g.id)
  const field = el('roots')
  field.replaceChildren(
    ...groups.map(
      (list) => new Option('Family ' + (list[0].g.id + 1) + ' · ' + list.length, list[0].id),
    ),
  )
  field.value = family[0].id
  const kids = new Map(family.map((b) => [b.id, []]))
  for (const b of family) if (b.parent) kids.get(b.parent).push(b)
  let leaves = 0,
    depth = 0
  const centers = new Map()
  // Reverse birth order guarantees that every child has a position before its parent.
  for (let i = family.length - 1; i >= 0; i--) {
    const b = family[i],
      children = kids.get(b.id)
    const y = children.length
      ? (centers.get(children[0].id) + centers.get(children.at(-1).id)) / 2
      : 35 + leaves++ * 65
    centers.set(b.id, y)
    depth = Math.max(depth, b.depth)
  }
  const box = el('branches')
  const width = depth * 138,
    height = leaves * 65 + 10
  box.style.width = width + 'px'
  box.style.height = height + 'px'
  let lines = '',
    nodes = ''
  for (const b of family) {
    const x = (b.depth - 1) * 138 + 12,
      y = centers.get(b.id)
    if (b.parent) {
      const from = centers.get(b.parent)
      lines += '<path d="M' + (x - 38) + ' ' + from + 'H' + (x - 19) + 'V' + y + 'H' + x + '"/>'
    }
    nodes +=
      '<button data-id="' +
      b.id +
      '" aria-pressed="' +
      (subject === b) +
      '" style="top:' +
      (y - 25) +
      'px;left:' +
      x +
      'px"><b>#' +
      b.id +
      '</b> G' +
      b.depth +
      '<br>' +
      (b.died ? 'Died ' + time(b.died) : 'Alive') +
      '</button>'
  }
  box.innerHTML =
    '<svg aria-hidden="true" width="' +
    width +
    '" height="' +
    height +
    '" fill="none" stroke="#60898e">' +
    lines +
    '</svg>' +
    nodes
  el('summary').textContent = family.filter((b) => !b.died).length + ' alive · ' + depth + ' generations'
  box.querySelector('[aria-pressed=true]').scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
el('roots').onchange = (e) => {
  subject = archive.get(+e.target.value)
  openLens(true)
}
el('branches').onclick = (e) => {
  const button = e.target.closest('button')
  if (!button) return
  subject = archive.get(+button.dataset.id)
  openLens(false)
}
el('tree').onclick = () => openLens(true)
el('brain').onclick = () => openLens(false)
el('alternate').onclick = () => openLens(el('ancestry').hidden)
el('follow').onclick = () => {
  select(subject)
  el('lens').close()
}
el('freeze').onclick = () => {
  paused = !paused
  update()
  drawBrain()
}
function drawBrain() {
  const b = subject,
    w = b.g.brain
  el('identity').textContent =
    nameOf(b) +
    ' · Family ' +
    (b.g.id + 1) +
    ' · G' +
    b.depth +
    (b.died ? ' · Died ' + time(b.died) : '')
  if (b.died) el('follow').textContent = 'View family in reef'
  el('freeze').hidden = !!b.died
  el('freeze').textContent = paused ? 'Resume' : 'Pause'
  const inputs = b.input || [0, 0, 0, 0],
    hidden = b.hidden || [0, 0, 0, 0, 0, 0]
  const narrow = el('network').clientWidth < 480
  el('network').setAttribute('viewBox', narrow ? '0 0 320 390' : '0 0 600 330')
  const kinds = b.hunter ? ['Prey', 'Rival'] : ['Green', 'Threat']
  let lines = '',
    nodes = ''
  const shade = (v) => (v < 0 ? amber : mint)
  function line(x, y, X, Y, v) {
    lines +=
      '<line x1="' +
      x +
      '" y1="' +
      y +
      '" x2="' +
      X +
      '" y2="' +
      Y +
      '" stroke="' +
      shade(v) +
      '" stroke-width="' +
      Math.min(5, 0.55 + Math.abs(v) * 2) +
      '" opacity=".5"/>'
  }
  function node(x, y, v) {
    nodes +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="22" fill="#0a1921" stroke="' +
      shade(v) +
      '"/><circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="21" fill="' +
      shade(v) +
      '" opacity="' +
      Math.abs(v) * 0.36 +
      '"/><text text-anchor="middle" x="' +
      x +
      '" y="' +
      (y + 5) +
      '">' +
      (b.input ? v.toFixed(2) : '…') +
      '</text>'
  }
  if (narrow) {
    for (let i = 0; i < 4; i++) {
      const x = 43 + 78 * i
      nodes +=
        '<text text-anchor="middle" x="' +
        x +
        '" y="21">' +
        kinds[i >> 1] +
        '</text><text text-anchor="middle" x="' +
        x +
        '" y="39">' +
        (i % 2 ? 'lateral' : 'forward') +
        '</text>'
      node(x, 77, inputs[i])
      for (let j = 0; j < 6; j++) line(x, 77, 30 + j * 52, 204, w[5 * j + i])
    }
    hidden.forEach((v, i) => {
      node(30 + i * 52, 204, v)
      line(30 + i * 52, 204, 160, 322, w[30 + i])
    })
    node(160, 322, b.turn ?? 0)
    el('network').innerHTML = lines + nodes + '<text x="160" y="372" text-anchor="middle">Turn</text>'
  } else {
    inputs.forEach((v, i) => {
      const y = 56 + i * 73
      nodes +=
        '<text x="8" y="' +
        (y + 5) +
        '">' +
        kinds[i >> 1] +
        (i % 2 ? ' lateral' : ' forward') +
        '</text>'
      node(160, y, v)
      for (let j = 0; j < 6; j++) line(160, y, 346, 31 + j * 53, w[5 * j + i])
    })
    hidden.forEach((v, i) => {
      node(346, 31 + i * 53, v)
      line(346, 31 + i * 53, 540, 165, w[30 + i])
    })
    node(540, 165, b.turn ?? 0)
    el('network').innerHTML = lines + nodes + '<text x="540" y="209" text-anchor="middle">Turn</text>'
  }
  const angle = (((b.turn * 0.32) / b.g.body[1]) * 180) / Math.PI
  el('decision').textContent = !b.input
    ? 'No steering decision yet'
    : (b.died ? 'Last decision · ' : '') +
      Math.abs(angle).toFixed(1) +
      '° ' +
      (angle < 0 ? 'left' : 'right') +
      ' per step'
  el('sense').textContent =
    (b.hunter
      ? 'Predators sense the nearest prey and rival.'
      : 'Prey sense the nearest green dot and the closest pink dot or predator.') +
    ' Each pair encodes proximity ahead and to the right. Zero on both axes means nothing in range.'
}

let cut, replay, cursor, playing, previous, fraction, animation, recorder
const film = el('film'),
  camera = film.getContext('2d')
camera.scale(1.5, 1.5)
function seek(t) {
  const { changes, checkpoints, seed } = cut
  const checkpoint = checkpoints.findLast((c) => c.data.time <= t)
  if (!replay || t < replay.time || checkpoint?.data.time > replay.time) {
    replay = checkpoint
      ? Object.assign(Object.create(Reef.prototype), structuredClone(checkpoint.data), {
          random: randomStream(checkpoint.state),
        })
      : new Reef(seed)
    cursor = checkpoint?.cursor ?? 0
  }
  // Interventions take effect between steps, including changes made while paused.
  while (true) {
    while (cursor < changes.length && changes[cursor].t === replay.time) {
      const event = changes[cursor++]
      replay[event.key] = event.on
    }
    if (replay.time >= t || !replay.animals.length) break
    replay.step(true)
  }
  paint(replay, null, reduced, camera)
  const gradient = camera.createLinearGradient(0, 0, 0, 600)
  for (const [position, opacity] of [
    [0, 0.84],
    [0.2, 0],
    [0.72, 0],
    [1, 0.94],
  ])
    gradient.addColorStop(position, 'rgba(3,12,19,' + opacity + ')')
  camera.fillStyle = gradient
  camera.fillRect(0, 0, 960, 600)
  camera.fillStyle = 'white'
  camera.font = '600 24px system-ui'
  camera.fillText('Tidepool', 30, 44)
  camera.font = '17px system-ui'
  camera.fillText('Seed ' + seed + '    /    ' + seasons[replay.season] + '    /    ' + time(t), 687, 42)
  const event = changes[cursor - 1]
  const label =
    event && t - event.t < 120
      ? event.label + (event.on ? ' begins' : ' ends')
      : [
          replay.heat ? 'Heatwave' : '',
          replay.drought ? 'Drought' : '',
          replay.flip ? 'Diet swapped' : '',
        ]
          .filter(Boolean)
          .join('  ·  ')
  camera.font = '600 30px system-ui'
  camera.fillText(!replay.animals.length ? 'Extinction' : label, 30, 533)
  camera.font = '600 20px system-ui'
  camera.fillStyle = mint
  camera.fillText(replay.prey + ' prey', 30, 572)
  camera.fillStyle = amber
  camera.fillText(replay.animals.length - replay.prey + ' predators', 150, 572)
  camera.fillStyle = '#e2eeee'
  camera.fillText(replay.births + ' births    /    ' + replay.deaths + ' deaths', 663, 572)
  const stamp = (step) =>
    time(step) + '.' + String(Math.floor(((step % 60) * 100) / 60)).padStart(2, '0')
  el('duration').textContent = stamp(t) + ' / ' + stamp(cut.end)
  el('scrub').value = t
  el('scrub').setAttribute('aria-valuetext', stamp(t) + ' at step ' + t)
}
function play(on) {
  cancelAnimationFrame(animation)
  playing = on
  el('play').textContent = on ? 'Pause' : replay.time === cut.end ? 'Restart' : 'Play'
  if (!on) return
  if (replay.time === cut.end) seek(0)
  fraction = 0
  previous = performance.now()
  animation = requestAnimationFrame(advanceFilm)
}
function advanceFilm(now) {
  fraction += Math.max(0, Math.min(now - previous, 100)) * 0.06 * Number(el('pace').value)
  previous = now
  const steps = Math.floor(fraction)
  fraction -= steps
  if (steps) seek(Math.min(cut.end, replay.time + steps))
  if (replay.time === cut.end) {
    play(false)
    if (recorder?.state === 'recording') recorder.stop()
  } else animation = requestAnimationFrame(advanceFilm)
}
el('replay').onclick = () => screening({ end: world.time, seed, changes, checkpoints }, speed)
el('demo').onclick = () =>
  screening(
    {
      seed: 2,
      end: 4200,
      checkpoints: [],
      changes: [
        { t: 900, key: 'heat', label: 'Heatwave', on: true },
        { t: 1350, key: 'heat', label: 'Heatwave', on: false },
      ],
    },
    5,
  )
function screening(source, rate) {
  cut = source
  el('cinema').showModal()
  el('scrub').max = cut.end
  el('pace').value = rate
  el('clip').textContent = el('save').hidden
    ? 'Video recording is unavailable in this browser.'
    : 'Save from the playhead at the selected speed. Leave this tab visible.'
  replay = null
  seek(0)
  play(!reduced)
}
el('scrub').oninput = (e) => {
  seek(+e.target.value)
  play(false)
}
el('play').onclick = () => play(!playing)
el('cinema').onclose = () => {
  play(false)
  if (recorder?.state === 'recording') recorder.stop()
}
el('save').hidden = !window.MediaRecorder || !film.captureStream
el('save').onclick = () => {
  if (recorder?.state === 'recording') {
    recorder.stop()
    return
  }
  const chunks = [],
    stream = film.captureStream(30)
  function finish() {
    for (const track of stream.getTracks()) track.stop()
    for (const key of ['play', 'scrub', 'pace']) el(key).disabled = false
    el('save').textContent = 'Save video'
    recorder = null
  }
  try {
    const mimeType = [
      'video/mp4;codecs=avc1.42E028',
      'video/webm;codecs=vp9',
      'video/webm',
      'video/mp4',
    ].find((t) => MediaRecorder.isTypeSupported(t))
    recorder = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 7000000 } : {})
    const file = 'Tidepool-' + cut.seed + (recorder.mimeType.includes('mp4') ? '.mp4' : '.webm')
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    recorder.onstop = () => {
      if (chunks.length) {
        const link = document.createElement('a')
        link.download = file
        link.href = URL.createObjectURL(new Blob(chunks, { type: chunks[0].type }))
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 30000)
        el('clip').textContent = 'Video ready · ' + file
      } else el('clip').textContent = 'Clip was empty. Try a longer replay.'
      finish()
    }
    if (replay.time === cut.end) seek(0)
    recorder.start()
    seek(replay.time)
    for (const key of ['play', 'scrub', 'pace']) el(key).disabled = true
    el('save').textContent = 'Finish clip'
    el('clip').textContent = 'Recording this replay. Keep this tab visible.'
    play(true)
  } catch {
    finish()
    el('clip').textContent = 'Recording is unavailable in this browser.'
  }
}
