// Fastest Phone Normalizer: messy international numbers to E.164,
// one output line per input line, INVALID when it cannot be one.
//
// Rules from the kit examples (52k practice lines): separators are
// space, tab, -, ., / and parentheses; a single + may lead (even
// inside "(+44)"); 00 and 011 are international prefixes; a bare
// 10-digit number is NANP; other bare numbers carry their country
// code. An extension suffix (x, ext, ext., extension, #) of 1-6
// digits is dropped; any other letter or symbol is INVALID.
//
// The table is the generator's country set: calling code -> allowed
// national-number lengths, and whether one trunk 0 after the code
// is stripped. Italy keeps its leading zero as part of the number;
// Spain, Greece, Denmark, Norway, Poland, Mexico, Chile, Singapore,
// Portugal, Czechia and Hong Kong have no trunk to strip, so a 0
// there makes the length wrong. National numbers never start with
// 0 otherwise, and a NANP area code starts 2-9.
import { readFileSync } from "node:fs";

// [allowed NSN lengths, strip one trunk 0]
const CC: Record<string, [number[], boolean]> = {
  "1": [[10], false], "20": [[8, 9, 10], true],
  "212": [[9], true], "234": [[8, 10], true], "254": [[9], true],
  "27": [[9], true], "30": [[10], false], "31": [[9], true],
  "32": [[8, 9], true], "33": [[9], true], "34": [[9], false],
  "351": [[9], false], "353": [[7, 8, 9], true],
  "380": [[9], true], "39": [[6, 7, 8, 9, 10, 11], false],
  "40": [[9], true], "41": [[9], true], "420": [[9], false],
  "44": [[9, 10], true], "45": [[8], false],
  "46": [[7, 8, 9], true], "47": [[8], false],
  "48": [[9], false], "49": [[6, 7, 8, 9, 10, 11], true],
  "51": [[8, 9], true], "52": [[10], false],
  "55": [[10, 11], true], "56": [[9], false],
  "60": [[8, 9, 10], true], "61": [[9], true],
  "64": [[8, 9, 10], true], "65": [[8], false],
  "66": [[8, 9], true], "81": [[9, 10], true],
  "82": [[8, 9, 10], true], "84": [[9, 10], true],
  "852": [[8], false], "86": [[10, 11], true],
  "886": [[8, 9], true], "90": [[10], true], "91": [[10], true],
  "92": [[9, 10], true], "94": [[9], true], "966": [[9], true],
  "971": [[8, 9], true], "972": [[8, 9], true],
};

function validate(intl: string): string | null {
  for (const len of [3, 2, 1]) {
    const cc = intl.slice(0, len);
    const entry = CC[cc];
    if (!entry) continue;
    let nsn = intl.slice(len);
    if (entry[1] && nsn.startsWith("0")) nsn = nsn.slice(1);
    if (!entry[0].includes(nsn.length)) return null;
    if (cc === "1") {
      if (nsn[0] < "2") return null;
    } else if (cc !== "39" && nsn[0] === "0") {
      return null;
    }
    return "+" + cc + nsn;
  }
  return null;
}

function normalize(raw: string): string {
  let s = raw.trim();
  if (!s) return "INVALID";
  const ext = /(?:extension|ext\.?|x|#)[ \t]*(\d{1,6})$/i.exec(s);
  if (ext) s = s.slice(0, ext.index).trim();
  if (!s) return "INVALID";
  // Separators may lead, trail and repeat; only digits, separators
  // and one leading (after separators) + may remain.
  const compact = s.replace(/[ \t\-./()]/g, "");
  if (!/^\+?\d+$/.test(compact)) return "INVALID";
  if (compact[0] === "+") return validate(compact.slice(1)) ?? "INVALID";
  if (compact.startsWith("00")) return validate(compact.slice(2)) ?? "INVALID";
  if (compact.startsWith("011")) return validate(compact.slice(3)) ?? "INVALID";
  if (compact.length === 10) {
    // Bare 10 digits is NANP, never a country-code number.
    return compact[0] >= "2" ? "+1" + compact : "INVALID";
  }
  return validate(compact) ?? "INVALID";
}

const input = readFileSync(0, "utf8");
const lines = input.split("\n");
if (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
const out = lines.map((line) =>
  normalize(line.endsWith("\r") ? line.slice(0, -1) : line),
);
if (out.length > 0) process.stdout.write(out.join("\n") + "\n");
