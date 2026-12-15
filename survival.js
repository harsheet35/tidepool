const { Habitat, rng } = require('./pool')
const assert = require('node:assert/strict')
function trial(seed, inherit, swap, dry = false) {
  const pool = new Habitat(seed),
    random = rng(20000 + seed)
  let before,
    low = Infinity
  for (let i = 0; i < 9000; i++) {
    if (i === 4500) {
      before = pool.agents.length
      pool.reversed = swap
      pool.dry = dry
    }
    const births = pool.births
    pool.step()
    if (!inherit && pool.births > births) {
      // Preserve the energy split and founder label, reset only newborn brains.
      for (const b of pool.agents) if (!b.age) b.g.weights = b.g.weights.map(() => 2 * random() - 1)
    }
    assert.equal(pool.agents.length, 60 + pool.births - pool.deaths)
    if (i >= 4500) low = Math.min(low, pool.agents.length)
  }
  return { before, low, end: pool.agents.length }
}
const seeds = Array.from({ length: 10 }, (_, i) => i + 1)
for (const [name, inherit, swap, dry] of [
  ['Inherited', true, false, false],
  ['Random newborns', false, false, false],
  ['Swap', true, true, false],
  ['Drought', true, false, true],
]) {
  const rows = seeds.map((s) => trial(s, inherit, swap, dry))
  const mean = (k) => rows.reduce((sum, row) => sum + row[k], 0) / rows.length
  console.log(
    name,
    mean('before'),
    mean('low'),
    mean('end'),
    rows.filter((r) => r.end > 0).length,
    rows.map((r) => r.end).join(','),
  )
}
