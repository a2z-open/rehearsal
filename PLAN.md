# Umbra: build plan for four people

Before a pension funds a new hedge fund manager, its investment committee asks one question: **how many of this manager's ten biggest stock positions are already top-ten positions at a manager we pay?** Today nobody can answer it until the managers' holdings become public, about 45 days after the quarter ends. Umbra answers it while the holdings are still private. Each manager encrypts its top ten on its own machine, Niobium's Fog compares the encrypted lists, and the pension decrypts one number per pair of managers.

The name: in an eclipse, the umbra is where one body fully covers another. Umbra measures how much two managers cover each other without showing either one.

We are building a working three-minute demo, not a product. Submissions close at **2:50 PM**. Feature freeze is **2:30 PM**.

## Engine status (updated 1:10)

**Umbra runs on the Fog.** 25 complete Fog runs so far, from the command line and through the API, and every one returned 6, 4 and 5, matching the plaintext answers.

| Measured on the Fog | Value |
|---|---|
| Wall time for the whole run, median of five | **6.4 seconds** (the five runs: 5.1, 5.0, 11.1, 6.4, 6.5) |
| Time the job spent running on the Fog | 2 to 6 seconds in most runs, plus 1 to 4 seconds waiting in the queue |
| Sent to the Fog | 13.5 MiB: three encrypted lists (2.0 MiB each), three encrypted noise files (1.0 MiB each) and the recorded job |
| Received back | 4.5 MiB: three encrypted results |
| Largest error against the plaintext answer | 0.0005 on the Fog, 0.0006 on the simulator (a match needs under 0.01) |
| Fog job IDs of the five timed runs | `45b0f20f-177f-4a77-ae0c-8660a4e88cb4`, `583accde-9090-44d1-a409-202e054633ce`, `eca8df3c-c9c4-4768-a806-acd12311679d`, `e25cbe42-8a57-4fd9-a5c7-90c00ac3e43c`, `ccea1509-f874-4654-a323-a6237e1749d6` |
| Fog login check (7 times 13) | 91, job `fe354946-1a5f-4824-9270-b4f24bb16306` |

- **All three pairs run in one Fog job.** The fallback of one job per pair was not needed.
- **The evaluator now holds no evaluation key.** The first Fog run used a multiplication key. Leaving out the key-switching step, and later adding the noise at the last level, cut the recorded job from 703 instructions to 193 and the upload from 18.9 MB to 14.2 MB. We have only one timed run of the key version (12.4 seconds), so we do not claim a time saving from it. The pension still decrypts with its one secret key. Story role: this is a stronger line for the pitch, see the privacy model below.
- **Wall time varies from run to run** with the Fog and the network: single runs of the same job have taken between 5.0 and 14.5 seconds. The screen shows that run's own time. In the pitch say "median of five runs, 6.4 seconds".
- **Where the seconds go** in a typical 6-second run: about 1 second to get a Fog worker, 0.2 seconds of our own work, 1.5 seconds to pack and upload, 3 seconds waiting for the Fog's answer, and 0.4 seconds for the pension and the managers. Our own code is under a tenth of the run.
- **Speed work at 1:05.** Two changes shipped. The run no longer waits for a job-record lookup, which saves 0.5 seconds on every run. The noise is now added after the product drops to its last level, so each noise file is 1.0 MiB instead of 2.0 MiB: the upload fell from 16.5 to 13.5 MiB and the recorded job from 244 instructions to 193. We ran the old and new versions alternately, four runs each, and the medians were 7.2 and 7.2 seconds, so the second change saves bytes but no time we can measure. The earlier 8.3-second median included the lookup.
- **Replay was tested during a live Fog run:** it took over at once, stopped the upload, cancelled the Fog job, and the next Fog run started normally.
- **Replay during a run works from the page.** At 1:30 we pressed **Replay saved run** two seconds into a live Fog run: the replay took over within a second, the Fog job was cancelled, and the next Fog run from the page finished normally. `./run/replay.sh` does the same from a terminal.
- **The page shows where the Fog step's seconds went** (worker, recording, upload, Fog and results), from the new optional `steps[].parts`. Pension UI and Story roles: with this block and the single-slot line, the right-hand column is 55 px taller than a 1440 x 900 screen, so its last line needs a scroll. 18 px of that was there before the block was added.
- **Replay shows the last good Fog run on the build Mac,** whatever it was. Run one live check shortly before going on stage so the saved run is a recent one.
- **To start the demo from an empty screen,** delete `out/run.json` on the build Mac. The API then reports `idle` until the first run.
- The API is ready on the build Mac: `python3 run/serve.py`, then `POST /api/run` with `{"mode": "fog"}` or `{"mode": "sim"}`. A simulator run takes under a second.
- `data/mock_run.json` is now a real Fog run with `"mock": true` added, so the UI shows real numbers while it is built. UI roles: copy it into `web/src/mock/` again.
- `replay` plays `out/last_fog_run.json`, or `data/saved_fog_run.json` on a computer that has never reached the Fog. It can take over from a stuck run at any moment, and it plays each step for at most 3 seconds while showing the saved times.
- A Fog run that gives no result within 300 seconds ends as `failed`.
- The compute step's `label` and `who` say where it really ran: the Fog, the local simulator, or this computer. Show the label as given. Do not hard-code "Fog".

## Do these two things first

1. **Engine owner: run `fog login`.** Done at 12:34. `./run/run_all.sh --mult` printed 91 with a job ID.
2. **Everyone else:** pull the repo and paste this into your coding agent, with your role filled in:

   > Read PLAN.md and STYLE.md in this repo. I am the **(role)** role. Do that role's tasks in order. Create and edit files only in that role's folders. Use `data/managers.json` and `data/mock_run.json` as the data shapes. Stop and tell me if a task needs a file outside my folders.

## Why each side wants this

The judges asked for a strong reason on both sides. Put both on screen and in the pitch.

| Side | What it gets | What it gives up |
|---|---|---|
| **Pension** | It sees crowding before the funding vote, not 45 days after quarter end. It stops paying two sets of fees for the same six stocks. The committee gets a rule it can apply: 6 or more shared positions means a diversification review. | Nothing. It never needed the positions, only the count. |
| **Manager seeking the money** | It stays on the shortlist without handing over its book. Today it either refuses to show positions and gets cut, or shows them under a confidentiality agreement and risks a leak. A low count is a sales point it can now prove: "we add something you do not already own." | One number per pair it approved. No stock names, no sizes. |
| **Manager already paid** | Its client asked, and saying yes costs one number. A manager that refuses looks like the redundant one. | The same single number. |

## The four roles

Each role owns its folders. Do not edit another role's folders. If you need a change there, message the owner.

| Role | Person | Folders | Needs the Niobium build? |
|---|---|---|---|
| **Engine** | the team member with the build Mac (the only confirmed build) | `fhe/`, `run/` | Yes |
| **Data** | Se9uencer | `data/`, `twin/` | No |
| **Pension UI** | a2z-open | `web/` scaffold, `web/src/lib/`, `web/src/components/pension/`, `web/src/App.tsx` | No |
| **Manager UI and story** | GitLaka | `web/src/components/manager/`, `web/src/components/proof/`, `web/src/components/story/`, `docs/`, `README.md` | No |

Only Engine needs the Niobium toolchain. The other three roles need Python or Node and nothing else.

## Checkpoints

| Time | What must be true | Who |
|---|---|---|
| 12:30 | Everyone has pulled. Each agent has read PLAN.md and STYLE.md. `fog login` is done. | all |
| 12:45 | `web/` scaffold is pushed and runs on mock data. The twin prints 6, 5, 4. The mult example returns 91 from the Fog. | Pension UI, Data, Engine |
| 1:15 | A local encrypted run returns 6, 5, 4. Every screen works on mock data. | Engine, both UI roles |
| 1:45 | A Fog run returns 6, 5, 4 with a job ID. The UI on the demo Mac reads the live run. | Engine, Pension UI |
| 2:10 | Full run-through of the three-minute demo on the demo Mac. Backup video recorded. | all |
| 2:30 | Feature freeze. Fixes only after this. | all |
| 2:50 | Submitted. | Manager UI and story |

If a checkpoint slips by more than 15 minutes, say so in the team chat and cut the stretch items first.

## The two files everyone codes against

Both are committed now. Do not change their shape without telling all four people.

### `data/managers.json`

The three managers, their ten largest reported positions on September 30, 2026, and each position's slot number in the public list. Altimeter is the `candidate`. Tiger Global and Coatue are `current`. The `pairs` list fixes which pairs are compared and in what order: Altimeter and Tiger Global (**6**), Altimeter and Coatue (**4**), Coatue and Tiger Global (**5**). Every role uses that list and that order. Nobody builds the pairs themselves. The three counts were recomputed from this file.

### `data/mock_run.json`

One finished run, in the exact shape the live run will have. The UI reads this shape and nothing else.

| Field | Meaning |
|---|---|
| `mock` | `true` only in the mock file. The live run omits it. |
| `mode` | `fog`, `sim` (local simulator), or `replay` (a saved Fog run played back). |
| `state` | `idle`, `running`, `done`, or `failed`. `error` holds the message when failed. |
| `job_id` | The Fog job ID. `null` until the Fog assigns one, and always `null` in `sim`. |
| `steps[]` | Five steps in order: `keygen`, `encrypt`, `send`, `compute`, `decrypt`. Each has `who`, `label`, `state` (`waiting`, `running`, `done`, `failed`) and `seconds` (`null` until done). |
| `steps[].parts` | Optional, and only on the `compute` step of a `fog` run or a replay of one: where that step's seconds went. A list of `{short, label, seconds}` in order (`short` is a few words for a tight row, `label` the full sentence): getting a Fog worker, recording the job, packing and uploading, and the Fog computing and sending the results back. The parts add up to the step's `seconds`. Show the labels as given. Absent in `sim` runs, failed runs and older saved runs. |
| `managers[]` | Per manager: `ciphertext_bytes` and a short `fingerprint` of the encrypted file. |
| `up_bytes`, `down_bytes` | In a `fog` run: bytes posted to the Fog, and bytes of encrypted results that came back. In a `sim` run nothing leaves the computer, so `up_bytes` is the size of the files in the evaluator's folder. |
| `total_seconds` | Wall time for the whole run. `null` until done. |
| `pairs[]` | Per pair, in the order of `pairs` in `data/managers.json`: `a`, `b`, `decrypted` (the raw decrypted number), `count` (rounded), `twin` (the plaintext answer, which Engine copies from `out/twin.json`), `abs_error`, `match`. Empty until the decrypt step is done. |
| `review_at` | The committee's rule. 6 in the demo. |
| `pairs[].largest_slot` | Optional. The largest single slot the pension saw for that pair, for example 84319.73. It shows that one slot on its own is noise. |
| `replay_of` | Only in `replay` mode: the `run_id` of the saved Fog run being played back. |

### The local API (Engine serves it on port 8787)

| Call | Returns |
|---|---|
| `GET /api/managers` | `data/managers.json` |
| `GET /api/run` | The current run in the shape above. Before the first run it is `idle` with all steps `waiting`. |
| `POST /api/run` with `{"mode": "fog"}` | Starts a run and returns it. `mode` is `fog`, `sim` or `replay`. Returns 409 if one is already running. |
| `POST /api/run` with `{"mode": "replay"}` | **Always accepted, even during a run.** It stops the live run and plays the saved Fog run. This is the presenter's escape if the Fog is slow on stage. |

The UI polls `GET /api/run` twice a second. If the API is not reachable, the UI uses its own copies of the two files so both UI roles can work without the Engine: it plays the mock run step by step and reads the managers from the copy. The Pension UI role copies `data/managers.json` and `data/mock_run.json` into `web/src/mock/` when scaffolding, because the web app cannot read files outside `web/`.

## How the encrypted part works

1. The SEC publishes a list of 23,719 securities that managers report on. Everyone uses it as a shared numbering, so each security has a slot from 0 to 23,718. One encrypted file holds 32,768 slots, so the whole list fits in one.
2. The pension makes a key pair. It keeps the secret key and gives out the public key. It makes no other key.
3. Each manager writes a 1 in the slots of its ten largest positions and a 0 everywhere else, then encrypts that with the pension's public key. This happens on the manager's own machine.
4. Each manager sends its encrypted file **to the evaluator, never to the pension**. The pension's key could open it.
5. For each pair of managers, the evaluator multiplies the two encrypted files slot by slot. A slot holds 1 only where both managers hold the stock. The evaluator then adds random noise that sums to zero across the slots. It encrypts the noise with the pension's public key before adding it.
6. The pension decrypts each result and adds up the slots. The noise cancels and the count is left. A single slot on its own shows only noise.

**Why the Fog does not do the adding up.** The research note says the Fog sums the slots and clears the unused ones. Summing 32,768 slots under encryption needs 15 rotations and 15 extra keys of about 6 MiB each, on a code path we have never run on the Fog. The zero-sum noise gives the pension the same single number with no evaluation keys at all, using one multiplication and one addition per pair. It is also faster, and wall time is the second judging criterion.

### Privacy model, in the words for the pitch

- **Each manager** learns nothing about any other manager.
- **The evaluator and the Fog** see only encrypted files. They hold the pension's public key and nothing else: no secret key and no evaluation key.
- **The pension** learns one count per approved pair. It does not learn which stocks are shared.
- **What we assume.** The evaluator and the pension do not work together. Everyone follows the protocol. A manager could lie about its top ten, and a real deployment would have its administrator or custodian sign the list.
- **What the count itself reveals.** A count of 10 against a known list gives the list away, and someone could probe with made-up lists. So the evaluator accepts only signed-in managers, one snapshot per quarter, and only pairs both managers approved. In the demo this is a label on screen, not built.
- **The demo's noise** is about 16,000 times larger than the 0 or 1 it hides. Engine confirmed that this size fits and decodes, on the Fog too: the largest single slot seen in any run was about 84,000 against a limit of 131,072, and the slot totals came out within 0.001 of 6, 5 and 4. From that noise size we calculate roughly a 1 in 10,000 chance of telling two candidate lists apart from one result. That figure is calculated, not measured. A real deployment would use a larger ciphertext to push the chance far lower. Say that if a judge asks. Do not claim more.
- **Why the result file itself gives nothing away.** The noise is added as a fresh encryption, which re-randomizes the result before it leaves the evaluator. We argue from this, under the standard assumption the encryption rests on, that the result tells the pension nothing beyond the noisy slot values. This is an argument, not a proof we have written out.

## Engine (on the build Mac)

Folders: `fhe/`, `run/`. The REHEARSAL client, decrypt, secret-key guard and timed run script carry over. Only the server's maths and the folder layout change.

1. `fog login`, then `./run/run_all.sh --mult` returns 91 with a job ID.
2. Four programs in `fhe/`: `keygen`, `encrypt`, `server`, `decrypt`. Parameters: CKKS, ring dimension 65,536, depth 1, 42-bit scaling, 60-bit first modulus. `keygen` makes the pension's key pair and no evaluation key.
3. The server computes one result per pair: `EvalAdd(Compress(EvalMultNoRelin(ct_a, ct_b), 1), noise)`. The product stays a three-part ciphertext, which the pension's secret key decrypts directly. The noise is encrypted at the product's last level, so it is added after the level drop. The noise rules are strict:
   - Draw 32,768 Gaussian values with standard deviation 16,000, then subtract their mean so they sum to zero.
   - Keep them continuous. Never round them. The multiplication error in a slot is larger where a manager holds that stock, and rounded noise would let the pension read that.
   - Use fresh noise for every pair. Encrypt it with the pension's public key and tag it before recording starts.
4. Run with separate folders under `out/work/`: `pension/` (the only place the secret key exists), `manager_<id>/`, and `evaluator/` (encrypted files and the public key only). The server refuses to start if a secret key is in its folder.
5. Local check on CPU and on the simulator: the slot sums are within 0.01 of 6, 5 and 4. Then tell the team the noise size that actually fits, so the privacy numbers above can be confirmed or corrected.
6. `run/run_all.py` writes `out/run.json` after every step, in the shape above. `run/serve.py` serves the API on port 8787.
7. Fog run. Done: all three pairs run in one job.
8. Save every good Fog run to `out/last_fog_run.json`. `mode: "replay"` plays it back and shows its real timings. Done.
9. Timed Fog runs, report the median wall time. Done: 6.4 seconds, median of five.

## Data (Se9uencer)

Folders: `data/`, `twin/`. Python standard library only.

1. `twin/twin.py` reads `data/managers.json` and writes `out/twin.json`: `{"pairs": [{"a": "altimeter", "b": "tiger", "count": 6}, ...]}`, in the order of the `pairs` list. This is the plaintext answer the encrypted run is checked against. It must print 6, 5, 4.
2. `twin/verify.py` reads `out/run.json` and `out/twin.json`, prints a table with one row per pair (decrypted value, twin, error), and exits 0 only if every pair matches and every error is under 0.01. We show this table to the judges.
3. `twin/check_source.py` rebuilds each manager's top ten from the SEC filing linked in `data/source/september-2026-fund-overlap.json`, using the ranking rule written in that file, and reports any difference from `data/managers.json`. The SEC asks automated clients to identify themselves, so use your own contact details in the request header.
4. Stretch, only after the 1:45 checkpoint: add the June 30 comparison (Altimeter and Tiger Global shared 5 then) as `data/managers_june.json`, in the same shape.

Rule: the list of which stocks are shared may be printed in a terminal. It must never be written into `out/run.json` or any file the web app reads.

## Pension UI (a2z-open)

Folders: `web/` scaffold, `web/src/lib/`, `web/src/components/pension/`, `web/src/App.tsx`. Follow STYLE.md.

1. **By 12:45:** scaffold `web/` exactly as STYLE.md says and push it. You are the only person who runs the shadcn setup. Include:
   - `web/src/lib/run.ts`: the TypeScript types for the run and managers, `useRun()` and `useManagers()`. `useRun()` polls `/api/run` and falls back to playing the copy in `web/src/mock/`. `useManagers()` falls back the same way. `useRun()` also exposes `start(mode)`.
   - `web/src/App.tsx`: the page shell with a "View as" switch (Pension, Altimeter, Tiger Global, Coatue) and empty placeholder components in `manager/`, `proof/` and `story/` so the other UI role fills in files without touching `App.tsx`.
2. The pension view, top to bottom:
   - The committee's question as the page heading.
   - The candidate (Altimeter) beside the two current managers. No positions shown.
   - A **Run encrypted check** button and the five steps with their states and times. Beside it, a small secondary **Replay saved run** button that stays enabled during a run and calls `start("replay")`. The presenter presses it if the Fog is slow.
   - One result card per pair: the count as a large "6 of 10", the two manager names, and a **Review** badge when the count is at or above `review_at`.
   - When any pair that includes the candidate is at or above `review_at`, a decision banner: "Review the proposed allocation."
3. The pension view never shows which stocks are shared, in any state.

## Manager UI and story (GitLaka)

Folders: `web/src/components/manager/`, `web/src/components/proof/`, `web/src/components/story/`, `docs/`, `README.md`. Follow STYLE.md. Wait for the scaffold before writing components. Start with `docs/` until it lands.

1. `manager/`: what one manager sees when "View as" is set to it. Its own ten positions, marked private. The state of its encrypted file with size and fingerprint. Two plain lines: what leaves this machine (one encrypted file, sent to the evaluator), and what the pension learns (one number per pair you approved).
2. `proof/`: the evidence panel. Mode badge (Fog, Simulator or Replay), the Fog job ID, total wall time, a bar that splits the time across the five steps, bytes up and down, and a table of decrypted value, plaintext answer and error for each pair.
3. `story/`: a three-point timeline (September 30 positions, November 5 selloff, November 16 filings public) and the "Why each side wants this" table from this plan.
4. `docs/pitch.md`: the three-minute script below, tightened. `docs/privacy.md`: the privacy model above. `README.md`: what it is, how to run it, the measured numbers once Engine has them.
5. At 2:10 record the backup video. By 2:45 fill in the submission form.

## The three-minute demo

| Time | On screen | Say |
|---|---|---|
| 0:00 to 0:30 | Press **Run encrypted check**. Timeline. | On November 5, crowded hedge fund trades sold off. Two well-known managers shared six of their ten largest positions, and nobody outside could see that until November 16. |
| 0:30 to 1:15 | "View as" a manager, then the pension. | Each manager encrypts its top ten on its own machine. The pension holds the only key. The files go to an evaluator that cannot read them. |
| 1:15 to 2:15 | Result cards and the proof panel. | 6, 5 and 4, the same as the plaintext answers. Here is the Fog job ID and the measured time. |
| 2:15 to 3:00 | Decision banner. Incentive table. | "Six of your ten largest positions are already top-ten positions at another manager we pay. What diversification would this mandate add?" Then why each side says yes. |

If the Fog is slow or down during the demo, switch to Replay. The badge says Replay, and we say so out loud.

## Facts for the pitch

These come from the team's research note. Only the three counts were rechecked today, so open each link before quoting a number on stage.

- November 5, 2026 selloff in crowded trades: [S3 Partners](https://www.s3partners.com/articles/when-crowding-gets-punished), [Citi weekly bulletin](https://www.docs.citi.com/WealthOCIO/20261110_CIO_Weekly_Bulletin.pdf).
- September 30 holdings, public on November 16: [Altimeter](https://www.sec.gov/Archives/edgar/data/1541617/000154161726000010/0001541617-26-000010-index.html), [Tiger Global](https://www.sec.gov/Archives/edgar/data/1167483/000091957426008062/0000919574-26-008062-index.htm), [Coatue](https://www.sec.gov/Archives/edgar/data/1135730/000091957426007862/0000919574-26-007862-index.htm).
- The six shared positions were 65.3% of Altimeter's and 49.9% of Tiger Global's reported long stock holdings.
- The filings show quarter-end overlap only. They do not show what either manager held on November 5.
- Example buyer: [Teacher Retirement System of Texas](https://trs.texas.gov/files/documents/popular-annual-financial-report-2026.pdf#page=16).
- Existing work to acknowledge: [Novus on overlap analytics](https://www.novus.com/blog/hedge-funds-investors-need-data), [a multiparty computation paper on overlapping portfolios](https://eprint.iacr.org/2026/2879).

## Working rules for four agents in one repo

- Work on `main`. Run `git pull --rebase` before every push. Commit small and often. Never force-push.
- Stay in your folders. The contract files change only by agreement.
- Never commit keys or encrypted files. `.gitignore` already covers `*.bin`, `out/work/` and `node_modules/`.
- No new dependency without telling the team. The UI adds nothing beyond what STYLE.md lists.
- Build what the demo shows. Skip sign-in, databases, settings, mobile layout and error cases the demo never reaches.
