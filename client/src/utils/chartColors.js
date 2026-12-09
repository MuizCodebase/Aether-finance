// A single-hue ramp plus one warm note, so a chart reads as one portfolio rather
// than a bag of unrelated colours. Cash is the warm note because it is the
// non-crypto part of net worth and deserves its own signal.
// The ramp widens in hue and steps in lightness so adjacent slices stay
// distinguishable, while never dropping so dark that a slice vanishes into the
// paper. That matters on the crypto page, where there is no Cash slice.
const RAMP = [
  "hsl(158 32% 63%)",
  "hsl(172 26% 52%)",
  "hsl(186 24% 62%)",
  "hsl(202 22% 48%)",
  "hsl(214 16% 64%)",
  "hsl(220 13% 42%)",
];

const CASH = "hsl(38 46% 72%)";

// Cash always takes the warm note; everything else walks the ramp in order.
export function getSliceColor(name, index) {
  if (name === "Cash") return CASH;
  return RAMP[index % RAMP.length];
}