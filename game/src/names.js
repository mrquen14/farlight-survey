// Names for the places in a sector, stitched from syllables so every seed has its own atlas.

const HEADS = ['Ve', 'Or', 'Kal', 'Thi', 'Sae', 'Mor', 'Ily', 'Qua', 'Zen', 'Ash', 'Bel', 'Cyr', 'Dra', 'Eo', 'Fen', 'Hal', 'Iso', 'Lum', 'Nyx', 'Pal', 'Rho', 'Syl', 'Tov', 'Ur', 'Wyn', 'Ost', 'Gal'];
const MIDDLES = ['ra', 'lo', 've', 'tha', 'an', 'ri', 'su', 'me', 'ka', 'do', 'li', 'ne', '', '', ''];
const TAILS = ['ssa', 'un', 'ion', 'ar', 'is', 'eth', 'os', 'ia', 'ex', 'ume', 'ora', 'yn', 'ade', 'iel'];
const NUMERALS = ['', '', '', ' II', ' III', ' IV', ' V', ' Prime', ' Minor'];
const HULKS = ['Patient Ember', 'Low Tide', 'Ninth Errand', 'Quiet Ledger', 'Saltglass', 'Long Vigil', 'Paper Moth', 'Second Dawn'];

/** A bare proper name, such as "Kalrassa". */
export function coinName(rng) {
  return rng.pick(HEADS) + rng.pick(MIDDLES) + rng.pick(TAILS);
}

/** The display name of a site of the given kind. */
export function nameSite(kind, rng) {
  const base = coinName(rng);
  switch (kind) {
    case 'station': return `Waystation ${base}`;
    case 'derelict': return `Hulk "${rng.pick(HULKS)}"`;
    case 'nebula': return `${base} Veil`;
    case 'spire': return `Spire of ${base}`;
    case 'gate': return 'The Farlight Gate';
    case 'star': return `${base} (home star)`;
    default: return base + rng.pick(NUMERALS);
  }
}
