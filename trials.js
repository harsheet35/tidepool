// For each founder bank, average four single-founder pools before comparing to the mixture.
function* trials(count, World, start = 1) {
  for (let seed = start; seed < start + count; seed++) {
    for (const clone of [-1, 0, 1, 2, 3]) {
      for (const shock of [false, true]) {
        const world = new World(seed, 4, clone)
        for (let t = 0; t < 2400 && world.animals.length; t++) {
          world.heat = shock && t >= 900 && t < 1350
          world.step()
        }
        yield { seed, clone, shock, alive: world.prey, hunters: world.animals.length - world.prey }
      }
    }
  }
}
function stats(rows, shock, mixed) {
  const group = rows.filter((r) => r.shock === shock && r.clone < 0 === mixed)
  const survivors = group.filter((r) => r.alive > 0).length
  return { survivors, n: group.length, mean: group.reduce((a, b) => a + b.alive, 0) / group.length }
}
if (typeof module !== 'undefined') {
  const { Reef } = require('./reef')
  const rows = [...trials(Number(process.argv[2] || 10), Reef)]
  console.log(JSON.stringify(rows))
  for (const shock of [false, true])
    for (const mixed of [true, false]) console.error({ shock, mixed, ...stats(rows, shock, mixed) })
}
