import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

// Fastest Bulk IBAN Checksum Validator.
// Single pass over the raw input buffer. No per-line strings, no regex.
// Per line we track: stripped length, first two bytes, a pattern-bad flag,
// the mod-97 of the body (chars from index 4 on, letters expanded to two
// digits), and the values of the first four chars, which are appended to
// the checksum at end of line (the IBAN rearrangement). Non-ASCII bytes
// (>= 128) are never letters/digits here, so they fail the pattern and
// force CC = XX exactly as a decoded non-ASCII letter would; a line that
// passes the pattern is pure ASCII, so byte length equals char length.

// Byte -> checksum value: digit 0-9, letter (either case) 10-35, else -1.
const VAL = new Int8Array(256).fill(-1);
for (let i = 0; i < 10; i++) VAL[48 + i] = i;
for (let i = 0; i < 26; i++) {
  VAL[65 + i] = 10 + i;
  VAL[97 + i] = 10 + i;
}
// TRANS[mod * 36 + v] = next mod-97 after appending value v (one digit for
// v < 10, two digits for a letter). Replaces a modulo per character.
const TRANS = new Int32Array(97 * 36);
for (let m = 0; m < 97; m++) {
  for (let v = 0; v < 10; v++) TRANS[m * 36 + v] = (m * 10 + v) % 97;
  for (let v = 10; v < 36; v++) TRANS[m * 36 + v] = (m * 100 + v) % 97;
}

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const names = readdirSync(inDir);
let name = '';
for (let i = 0; i < names.length; i++) {
  if (names[i].endsWith('.in')) { name = names[i]; break; }
}
const buf = readFileSync(inDir + '/' + name);
const len = buf.length;

// Output: at most 11 bytes per line; grow by doubling if needed (a file of
// mostly empty lines). Typical IBAN lines shrink, so len is ample.
let cap = len + 64;
let out = Buffer.allocUnsafe(cap);
let op = 0;

let n = 0;        // stripped length of current line
let bad = 0;      // pattern violation flag
let mod = 0;      // mod-97 of body so far
let c0 = 0, c1 = 0; // first two stripped bytes, upper-cased (0 = none)
let v0 = 0, v1 = 0, v2 = 0, v3 = 0; // values of first four chars

function emit() {
  if (op + 11 > cap) {
    const bigger = Buffer.allocUnsafe(cap * 2 + 64);
    out.copy(bigger, 0, 0, op);
    out = bigger;
    cap = bigger.length;
  }
  let valid = 0;
  if (c0 >= 65 && c0 <= 90 && c1 >= 65 && c1 <= 90) {
    out[op++] = c0;
    out[op++] = c1;
    if (!bad && n >= 15 && n <= 34) {
      // Append first four chars (CC + check digits) to the checksum.
      // !bad guarantees v0, v1 are letters and v2, v3 are digits.
      let m = TRANS[mod * 36 + v0];
      m = TRANS[m * 36 + v1];
      m = TRANS[m * 36 + v2];
      m = TRANS[m * 36 + v3];
      valid = m === 1 ? 1 : 0;
    }
  } else {
    out[op++] = 88; // X
    out[op++] = 88;
  }
  out[op++] = 32; // space
  if (valid) {
    out[op++] = 86; out[op++] = 65; out[op++] = 76;
    out[op++] = 73; out[op++] = 68; out[op++] = 10;
  } else {
    out[op++] = 73; out[op++] = 78; out[op++] = 86; out[op++] = 65;
    out[op++] = 76; out[op++] = 73; out[op++] = 68; out[op++] = 10;
  }
  n = 0; bad = 0; mod = 0; c0 = 0; c1 = 0;
}

for (let i = 0; i < len; i++) {
  const b = buf[i];
  if (b === 10) { // LF: emit answer for the line
    emit();
  } else if (b !== 32) { // not a space: part of the stripped line
    const v = VAL[b];
    if (n >= 4) {
      if (v < 0) bad = 1;
      else mod = TRANS[mod * 36 + v];
    } else if (n >= 2) {
      if (v < 0 || v >= 10) bad = 1; // check digits must be digits
      if (n === 2) v2 = v; else v3 = v;
    } else {
      if (v < 10) bad = 1; // leading chars must be ASCII letters
      const up = v >= 10 ? v + 55 : b; // upper-cased byte if a letter
      if (n === 0) { c0 = up; v0 = v; } else { c1 = up; v1 = v; }
    }
    n++;
  }
}
// Spec guarantees a trailing LF; emit a partial final line if one appears.
if (len > 0 && buf[len - 1] !== 10) emit();

writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out.subarray(0, op));
