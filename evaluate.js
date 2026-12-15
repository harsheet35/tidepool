const { Pool, breed, population, rng, LIFE } = require('./pool')
function run(genes, seed, flip) {
  const world = new Pool(genes, seed, flip)
  for (let i = 0; i < LIFE; i++) world.step()
  return world
}
const rows = []
for (let trial = 1; trial <= 5; trial++) {
  const random = rng(trial),
    original = population(random)
  let genes = original
  const test = (flip) =>
    Array.from({ length: 5 }, (_, j) => run(genes, 900000 + trial * 100 + j, flip).mean).reduce(
      (a, b) => a + b,
    ) / 5
  const before = test(false)
  for (let i = 0; i < 30; i++) genes = breed(run(genes, trial * 1000 + i, false).ranked, random)
  const learned = test(false),
    shock = test(true)
  for (let i = 30; i < 60; i++) genes = breed(run(genes, trial * 1000 + i, true).ranked, random)
  rows.push([before, learned, shock, test(true)])
}
console.table(rows)
console.log(
  'Means',
  rows[0].map((_, i) => rows.reduce((sum, r) => sum + r[i], 0) / rows.length),
)
