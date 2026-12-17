# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Joppy26/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Joppy26/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Bounty: https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9

Validates every input line as an IBAN: spaces stripped, upper-cased, must be
15-34 chars matching `^[A-Z]{2}\d{2}[A-Z0-9]+$` with the rearranged
mod-97 checksum equal to 1. Answers `<CC> VALID` or `<CC> INVALID` per line
(`XX` when the first two stripped characters are not both ASCII letters).

The solver is a single pass over the raw input buffer: no per-line strings,
no regex. A 256-entry table maps each byte to its checksum value (digit
0-9, letter 10-35, else invalid), and a 97x36 transition table gives the
next mod-97 state per character, so there is no modulo in the hot loop.
The first four characters are appended to the checksum at end of line
(the IBAN rearrangement). Output is written into one preallocated buffer
and flushed with a single write.

## Run

```sh
node main.ts
```

Reads the single `<id>.in` file in `MAKEFUN_INPUT_DIR` (fallback `/input`)
and writes `<id>.out` to `MAKEFUN_OUTPUT_DIR` (fallback `/output`).
Requires Node.js 22; standard library only.
