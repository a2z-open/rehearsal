# Umbra: three-minute pitch

Read numbers off the screen, never from memory. If the badge says Replay, say "this is a replay of a saved Fog run" out loud.

Targets add up to 2:50, which leaves ten seconds of slack.

## 0:00 to 0:30 · The problem

**On screen:** press **Run encrypted check**, then point at the timeline.

> On November 5, crowded hedge fund trades sold off. Two well-known managers shared six of their ten largest positions. Nobody outside could see that until November 16, when the September filings went public.
>
> A pension paying both of them was paying two sets of fees for the same six stocks, and found out six weeks late.

## 0:30 to 1:15 · How it works

**On screen:** "View as" Altimeter, then back to Pension.

> This is what a manager sees. Its own ten positions, private to this machine. It encrypts them here, with the pension's public key, and sends one encrypted file to an evaluator. Never to the pension.
>
> The pension holds the only key. The evaluator, running on Niobium's Fog, multiplies the encrypted lists slot by slot, so a slot survives only where both managers hold the stock. It adds noise that cancels when you sum. The pension decrypts one number per pair.

## 1:15 to 2:05 · The result

**On screen:** the three result cards, then the proof panel.

> Six, five and four. The proof panel puts each decrypted value beside the plaintext answer, and the error is under a thousandth.
>
> Here is the Fog job ID. The whole run takes about six seconds, the median of five timed Fog runs, and the bar shows where the time goes. Each encrypted file is about two mebibytes. The evaluator does not even hold an evaluation key, only encrypted files.

## 2:05 to 2:50 · The decision and why everyone says yes

**On screen:** the decision banner, then the "Why each side wants this" table.

> The committee's rule is six or more shared positions means a diversification review. So the committee asks the candidate: "Six of your ten largest positions are already top-ten positions at another manager we pay. What diversification would this mandate add?"
>
> Why does everyone agree to this? The pension sees crowding before the vote, not after. The candidate stays on the shortlist without handing over its book, and a low count becomes a sales point it can prove. The current manager's client asked, and saying yes costs one number. Each side gives up one count per pair it approved. No names, no sizes.
>
> Umbra. In an eclipse, the umbra is where one body fully covers another. We measure how much two managers cover each other without showing either one.

## If a judge asks

- **What does the evaluator hold?** Encrypted files and the pension's public key. No secret key and no evaluation key. Leaving the key out also cut the Fog job from 703 instructions to 193.
- **What does the pension learn?** One count per approved pair. Not which stocks.
- **Can someone probe with fake lists?** In a real deployment the evaluator accepts only signed-in managers, one snapshot per quarter, and only pairs both managers approved. In the demo that is a label, not built.
- **How strong is the noise?** About 16,000 times the 0 or 1 it hides. From that we calculate roughly a 1 in 10,000 chance of telling two candidate lists apart from one result. That is calculated, not measured. A larger encrypted file would push it far lower.
- **Why doesn't the Fog add up the slots?** That needs 15 rotations and 15 extra keys of about 6 MiB each. Zero-sum noise gives the pension the same single number with one multiply and one add, and it is faster.
- **Was the overlap growing?** For the candidate, yes. On June 30 Altimeter shared 5 top-ten positions with Tiger Global and 2 with Coatue. On September 30 it shared 6 and 4. Coatue and Tiger Global went the other way, from 6 to 5. These are plaintext answers from the June 30 filings (`data/managers_june.json`), not Fog runs. The 5 with Tiger Global is cross-checked against our source file. The counts that involve Coatue are rebuilt from Coatue's own filing and are not cross-checked, so lead with the 5 to 6.
- **Could a manager lie about its top ten?** Yes. A real deployment would have its administrator or custodian sign the list.

## If the Fog is slow on stage

Press **Replay saved run**. The badge turns blue and says Replay. Say: "The Fog is slow right now, so this is the saved run from earlier, with its real timings and job ID."

## Facts, with sources (open each link before quoting)

- November 5, 2026 selloff in crowded trades: [S3 Partners](https://www.s3partners.com/articles/when-crowding-gets-punished), [Citi weekly bulletin](https://www.docs.citi.com/WealthOCIO/20261110_CIO_Weekly_Bulletin.pdf).
- September 30 holdings, public November 16: [Altimeter](https://www.sec.gov/Archives/edgar/data/1541617/000154161726000010/0001541617-26-000010-index.html), [Tiger Global](https://www.sec.gov/Archives/edgar/data/1167483/000091957426008062/0000919574-26-008062-index.htm), [Coatue](https://www.sec.gov/Archives/edgar/data/1135730/000091957426007862/0000919574-26-007862-index.htm).
- The six shared positions were 65.3% of Altimeter's and 49.9% of Tiger Global's reported long stock holdings.
- The filings show quarter-end overlap only. They do not show what either manager held on November 5.
- Example buyer: [Teacher Retirement System of Texas](https://trs.texas.gov/files/documents/popular-annual-financial-report-2026.pdf#page=16).
- Prior work: [Novus on overlap analytics](https://www.novus.com/blog/hedge-funds-investors-need-data), [multiparty computation on overlapping portfolios](https://eprint.iacr.org/2026/2879).
