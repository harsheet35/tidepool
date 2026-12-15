# Tidepool

[**Play the simulation**](https://harsheet35.github.io/tidepool/) · [Experiment design and results](#diversity-lab) · [Download the offline demo](https://github.com/harsheet35/tidepool/releases/latest)

In this browser simulation, 64 prey and eight predators start with random neural networks. The ones that find enough energy pass a mutated copy of their controller and body traits to their offspring. Can a family that thrives in spring survive a heatwave?

[![Tidepool with glowing prey and predators in a virtual reef](preview.jpg)](https://harsheet35.github.io/tidepool/)

## Try it in 30 seconds

1. Choose **Watch a heatwave** to replay a disturbance without changing your live reef.
2. Tap any swimmer. Watch four sensory inputs drive six hidden neurons and one steering decision.
3. Open **Family tree** and compare a descendant with an ancestor.
4. In **Diversity lab**, inspect 320 simulated reefs or run 100 more and download the CSV.

In the recorded study, 15 of 32 mixed reefs retained prey after the heatwave, compared with 23 of 128 single-genome reefs. Mixed reefs also survived more often under normal conditions. The experiment leaves open whether diversity specifically buffers heat stress.

## Run locally

The site uses plain JavaScript and Canvas. No installation, API key or server is required. For the experiments, use Node.js 22 or later.

```sh
git clone https://github.com/harsheet35/tidepool.git
cd tidepool
node trials.js 32 > runs.json
```

[reef.js](reef.js) contains the simulation and steering network. [trials.js](trials.js) runs the paired experiment. [studio.js](studio.js) implements genealogy, network inspection and replay.

Open index.html in a browser. Tap a turquoise swimmer or amber predator to inspect its inherited traits and family. Turn on Heatwave at 0:15, then turn it off around 0:22. Watch both populations and the share of the largest family. Restart repeats the current seed. New seed advances it. Diversity lab pauses the reef and runs comparisons separately.

Run `python3 export.py` to rebuild three standalone pages in the parent folder. Keep all three together for the Field guide links. The main reef and lab work offline with just Tidepool.html.

## Family tree, neural network and replay

Open Family tree to freeze the reef and compare generations. The starting family is the selected swimmer’s family, or the largest historical family still represented. Select any node to view its steering network. A dead swimmer retains its final available decision. The four sensor values, six hidden activations and signed turn come from the simulation. Biases contribute to the activations but have no separate edges.

Replay rebuilds a separate reef from the seed, checkpoints and the sequence of interventions. Returning to the reef resumes its previous play state. Scrub to a start point and choose Save video. Finish clip stops early. The browser records the canvas in real time, so leave the tab active. Encoding and file format depend on browser support. The timeline and genealogy live in memory until a reset, seed change or reload. Replay checkpoints are thinned as a run grows. Family history grows with cumulative births.

## Living reef

Seed 2 starts with 64 prey and eight predators. A simulated second is 60 steps. Every 600 steps the season changes. Spring, summer, autumn and winter multiply dot regrowth by 1.3, 1, 0.82 and 0.54. Kelp speeds regrowth but limits sight. Coral slows predators and shelters both species from heat stress. A heatwave multiplies regrowth by 0.12 and energy expenditure outside coral by 1.75. Drought suspends regrowth. Diet swap changes the value of both dot colours instantly.

A 4–6–1 tanh network uses two relative position vectors to steer. Prey sense the nearest green dot and the nearest pink dot or predator. Predators sense the nearest prey and rival. Contact triggers eating. Predators wait 85 steps between hunts. There is no reward optimizer or within-lifetime training.

Energy goes toward movement, sensing, body size and metabolism. Each child inherits a copy of its parent's 37 weights and biases, with independent 22% mutation probability per parameter. Speed, size, sight and metabolism vary by up to 0.08 per birth, bounded to 0.55 through 1.6. Higher metabolism increases energy intake and raises energy costs quadratically. These simulated tradeoffs are design choices.

## Diversity lab

Run `node trials.js 32 > runs.json` to repeat the built-in study. To refresh the embedded rows, prefix the JSON with `const measured=` in results.js and rebuild the pages. Browser trials begin at seed 33. Export the active batch as CSV before replacing it. A clone index of -1 denotes a mixture. Other indices identify the starting prey genome.

Each matched seed supplies four founder genomes. One pool gets 16 copies of each. Four pools get 64 copies of a single genome each. Each pool runs twice with the same starting positions, predator genomes and resources. A heatwave runs from step 900 through 1349 in one arm. The outcome is any prey alive after 2,400 steps.

| Prey founders | Normal | Heatwave |
|---|---:|---:|
| Four genomes | 18/32 | 15/32 |
| Single genome | 32/128 | 23/128 |

The mixed survival advantage changed by −2.34 percentage points under heat, with an approximate paired 95% t interval of −14.3 to +9.6 points. The interval uses 32 seed-level contrasts. Each contrast subtracts the normal mixed advantage from the heatwave mixed advantage. The result leaves the heat-specific effect unresolved.

The live reef uses 64 distinct prey founders. The lab isolates starting diversity with four or one. Both arms allow mutation. These are simulation outcomes, not estimates for wildlife. Exact trajectories can differ across JavaScript engines.

## Survival (V2)

Open survival.html to run the earlier experiment.

60 founders begin with random 4–6–1 neural controllers. The network chooses steering. Energy drops by one each step. Eating adds 155 or costs 90. Dots regrow after 75 steps unless regrowth is paused. At 640 energy, one parent and one mutated child divide the available energy equally. Death occurs at zero energy or age 1,600. No explicit ranking, immigration or rescue occurs. A family tracks one founder's descendants, even when their weights change. Swapping acts immediately.

Run `node survival.js` to compare seeds 1 through 10. Each run lasts 9,000 steps or until extinction. The two interventions start at step 4,500. The random control gives each newborn independent random weights from birth while retaining all energy rules.

| Condition | Mean alive at 4,500 | Mean alive at 9,000 | Surviving runs |
|---|---:|---:|---:|
| Inherited steering | 49.4 | 49.5 | 10/10 |
| Random newborn steering | 0.9 | 0 | 0/10 |
| Inherited, then food reversal | 49.4 | 0 | 0/10 |
| Inherited, then no regrowth | 49.4 | 0 | 0/10 |

These results describe this parameter setting. They do not establish that a single family causes extinction. Seeds control initialization, but floating point differences across runtimes can change exact trajectories. The rolling food percentage counts nutritious dots among all dots consumed over the last 300 steps.

## Original fixed population experiment

Open classic.html in a browser. Set speed to 20×. At generation 30, click Swap food & poison. The change starts with the next generation. Gold lines mark the first completed generations after swaps. Restart replays seed 1 with the current speed and pause setting.

Each swimmer senses the nearest dot of each colour within 150 units. Four inputs encode direction and proximity relative to its heading. A 4–6–1 tanh network turns at fixed swimming speed. The arena wraps at the edges. Eating respawns a dot uniformly. Poison subtracts a point and food adds one. Neither changes motion directly.

Each generation lasts 360 steps. The best three brains survive unchanged. Each of 57 offspring samples one parent uniformly from the top 14. Every weight has a 22% chance of a uniform perturbation between −0.7 and +0.7. Colour tracks founder ancestry. Only weights evolve.

## Reproduce

Run `node evaluate.js` with Node 22 or later. Columns in order give initial mean score, score after 30 generations, the same brains under reversed rules, and score after 30 more generations under reversed rules. Five independent runs each use five held-out map seeds shared across checkpoints. Every map starts with 60 swimmers.

Local means were 0.34, 6.17, −6.17 and 6.02. The immediate sign reversal follows from scoring the same encounters in reverse. Recovery depends on selection and mutation. The visible chart uses each generation's training map and will differ from held-out means.

This experiment uses fixed population size, equal lifetimes and unlimited respawns. It tests inherited steering under changing rewards. It does not simulate mortality, scarcity or speciation.
