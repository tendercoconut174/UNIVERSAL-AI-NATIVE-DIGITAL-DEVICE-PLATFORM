# Nudge

Learn how AI works by moving the parts. 81 lessons lead from vectors to transformers, JEPA and agents, and every lesson has a working model that you can change, break and understand.

The site is a static Next.js app in `apps/web`. There is no server, no database and no account. All simulations run in the visitor's browser, and progress is kept in the browser's own storage.

## Run it

```sh
cd apps/web
npm install
npm run dev        # http://localhost:3000
npm test           # the maths, and checks on the course data
npm run lint
npm run build
```

Needs Node 22 or later. Vercel builds and publishes `main`, with `apps/web` as the root directory.

## How it is put together

| Folder in `apps/web/src` | What it holds |
| --- | --- |
| `curriculum/lessons` | The lessons, one file per level. Plain data, no layout |
| `curriculum/index.ts` | Levels, order of lessons and learning paths |
| `lib/ml.ts` | The maths behind the labs: networks, optimizers, trees, attention and so on. No libraries, tested |
| `lib/tensor.ts`, `lib/transformer.ts` | Tables that work out their own slopes, and a complete transformer that trains in the browser |
| `lib/data.ts`, `lib/models.ts`, `lib/export.ts` | The model workbench under `/playground/workbench`: CSV files, five kinds of model, and downloads as JSON, Python, PyTorch job and ONNX |
| `lib/research.ts` | The experiments behind the research lessons: copying heads, sparse autoencoders, forgetting, tree search, world models, a grid of multipliers and repeated exams |
| `lib/clinic.ts` | The model clinic under `/labs/clinic`: eleven failures, each with its faults, cures and a real calculation |
| `curriculum/workshops.ts` | The six architecture labs under `/labs`: experiments, and what is real or simplified |
| `curriculum/challenges.ts` | The challenges: start, goal, rules and one solution each. The bench's own readouts decide whether one is solved |
| `lib/progress.ts`, `lib/backup.ts`, `lib/graph.ts` | Progress and mastery in local storage, the progress file, and the knowledge map worked out from `needs` |
| `labs` | The simulations. `labs/kit` has the shared charts, controls and training loop |
| `labs/registry.tsx` | Which lab belongs to which lesson |
| `labs/code` | The program behind each bench, written from the current settings. Learners can edit and run it in a worker |
| `app`, `components` | Pages and layout |

## Add a lesson

1. Add an entry to a file in `curriculum/lessons`. The shape is described in `curriculum/types.ts`, and all eight parts are required.
2. Write its lab in `labs`. `useParams` holds the settings, so that the lesson's experiments can set them. `Bench`, `Plot` and `Transport` give it the usual look.
3. Register the lab under the lesson's slug in `labs/registry.tsx`.
4. With the site running, take its picture for the labs page: `node scripts/lab-pictures.mjs http://localhost:3000 your-slug` (needs Playwright).
5. If the calculation fits in a short program, add it to `labs/code` and `labs/code/list.ts`. `node scripts/check-code.mjs http://localhost:3000 your-slug` runs it in a browser and compares its output with the bench.
6. For a challenge, add an entry to `curriculum/challenges.ts`. `node scripts/check-challenges.mjs http://localhost:3000 your-id` checks that the start does not count as solved and the solution does.
7. Run `npm test`. It checks links, prerequisites, questions and formulas.

Menus, search, paths and the previous and next links follow from the data.
