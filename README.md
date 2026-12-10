# Umbra

Before a pension funds a new hedge fund manager, its investment committee asks: **how many of this manager's ten biggest stock positions are already top-ten positions at a manager we pay?** Today nobody can answer that until the holdings go public, about 45 days after the quarter ends.

Umbra answers it while the holdings are still private. Each manager encrypts its top ten on its own machine. An evaluator running on Niobium's Fog compares the encrypted lists. The pension decrypts one number per pair of managers, and never learns which stocks are shared.

The name: in an eclipse, the umbra is where one body fully covers another. Umbra measures how much two managers cover each other without showing either one.

## The demo case

Three managers' ten largest reported positions on September 30, 2026, from their public 13F filings (`data/managers.json`). Altimeter is the candidate. Tiger Global and Coatue are current managers. The committee's rule: 6 or more shared top-ten positions means a diversification review.

| Pair | Shared top-ten positions |
|---|---|
| Altimeter and Tiger Global | 6 (Review) |
| Altimeter and Coatue | 4 |
| Coatue and Tiger Global | 5 |

On November 5, 2026, crowded trades sold off. These filings only became public on November 16.

## How it works

1. Every security on the SEC's 13F list (23,719 of them) gets a slot. One CKKS encrypted file has 32,768 slots, so the whole list fits in one.
2. The pension makes a key pair and gives out the public key.
3. Each manager writes a 1 in the slots of its top ten, encrypts on its own machine, and sends the encrypted file to the evaluator, never to the pension.
4. For each pair, the evaluator multiplies the two encrypted files slot by slot on the Fog and adds noise that sums to zero.
5. The pension decrypts and sums the slots. The noise cancels and the count is left.

One multiply and one add per pair. No rotations, and the evaluator holds no evaluation key at all: only encrypted files and the pension's public key. Full privacy model: [docs/privacy.md](docs/privacy.md). Pitch script: [docs/pitch.md](docs/pitch.md).

## Run it

The engine needs a built Niobium client (see `fhe/build.sh`). The web app and the checks need only Python 3 and Node.

```bash
python3 twin/twin.py            # plaintext answer: prints 6, 4, 5
./fhe/build.sh                  # build keygen, encrypt, server, decrypt
python3 run/serve.py            # local API on port 8787
```

In a second terminal:

```bash
cd web && npm install && npm run dev
```

Open the address Vite prints and press **Run encrypted check**. Without the API, the web app plays a saved mock run so the screens still work.

After a run, check the encrypted answers against the plaintext ones:

```bash
python3 twin/verify.py
```

## Measured numbers

Umbra has run on the Fog seven times. Every run returned 6, 4 and 5, matching the plaintext answers, with all three pairs in one Fog job.

| Measure | Value |
|---|---|
| Wall time for the whole run, median of three timed runs | **8.3 s** (12.8, 8.3, 6.8) |
| Time the job spent running on the Fog | 4 to 9 s, plus 1 to 4 s in the queue |
| Encrypted file per manager | 2.0 MiB |
| Sent to the Fog | 17.3 MB: three encrypted lists, three encrypted noise files and the recorded job |
| Received back | 4.7 MB: three encrypted results |
| Largest error against the plaintext answer | 0.0003 (a match needs under 0.01) |
| Fog job IDs of the three timed runs | `acb3a757-a0f6-48b8-a231-24566e1b5cb2`, `f81a894e-eac6-45c5-aea7-e25ef1737f2b`, `0eb8221b-21ba-432b-9f21-c1a162d99e54` |

Dropping the evaluation key cut the recorded job from 703 instructions to 244 and its time on the Fog from about 10 s to about 5 s. Wall time varies with the Fog's queue, so we quote the median.

## Repository layout

| Folder | What |
|---|---|
| `fhe/` | The four encrypted programs: keygen, encrypt, server, decrypt |
| `run/` | The timed run script and the local API |
| `data/` | The managers' top tens and the run shape the UI reads |
| `twin/` | The plaintext answer, the verifier and the SEC source check |
| `web/` | The demo UI (Vite, React, shadcn/ui) |
| `docs/` | Pitch script and privacy model |

## Prior work

[Novus on overlap analytics](https://www.novus.com/blog/hedge-funds-investors-need-data) and [a multiparty computation paper on overlapping portfolios](https://eprint.iacr.org/2026/2879).
