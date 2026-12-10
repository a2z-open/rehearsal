# Umbra: privacy model

## Who holds what

| Party | Holds | Learns |
|---|---|---|
| Each manager | Its own top ten, and the pension's public key | Nothing about any other manager |
| The evaluator, running on the Fog | The encrypted files and the pension's public key | Nothing. It holds no secret key and no evaluation key. |
| The pension | The only secret key | One count per approved pair. Not which stocks are shared. |

## The protocol

1. The SEC publishes a list of 23,719 securities that managers report on. Everyone uses it as a shared numbering, so each security has a slot from 0 to 23,718. One encrypted file has 32,768 slots, so the whole list fits in one.
2. The pension makes a key pair (CKKS, ring dimension 65,536). It keeps the secret key and gives out the public key.
3. Each manager writes a 1 in the slots of its ten largest positions and a 0 everywhere else, and encrypts that with the pension's public key on its own machine.
4. Each manager sends its encrypted file to the evaluator, never to the pension, because the pension's key could open it.
5. For each pair, the evaluator multiplies the two encrypted files slot by slot. A slot holds 1 only where both managers hold the stock. It then adds fresh random noise that sums to zero across all slots.
6. The pension decrypts each result and adds up the slots. The noise cancels and the count is left. A single slot on its own shows only noise.

## The noise

- 32,768 Gaussian values with standard deviation 16,000, shifted so they sum to exactly zero.
- Continuous, never rounded. The multiplication error in a slot is a little larger where a manager holds the stock, and rounded noise would let the pension read that.
- Fresh for every pair.
- Engine confirmed it fits and decodes: the largest single slot seen was about 84,000 against a limit of 131,072, and on the Fog the totals came out within 0.0003 of 6, 5 and 4.
- From that noise size we calculate roughly a 1 in 10,000 chance of telling two candidate lists apart from one result. This is calculated, not measured. A larger encrypted file would push it far lower.

## What we assume

- The evaluator and the pension do not work together. If they did, the pension's key could open the managers' files.
- Everyone follows the protocol.
- A manager could lie about its top ten. A real deployment would have its administrator or custodian sign the list.

## What the count itself reveals

A count is information. A count of 10 against a known list gives the list away, and someone could probe with made-up lists. A real deployment limits this:

- The evaluator accepts only signed-in managers.
- One snapshot per manager per quarter.
- Only pairs both managers approved.

In the demo these limits are a label on screen, not built.

## What the web app never shows

The list of which stocks two managers share is never written to `out/run.json` or any file the web app reads. The pension view never shows it in any state. A manager's own view shows only its own ten positions.
