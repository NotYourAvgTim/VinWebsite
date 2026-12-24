const TRANSLITERATION = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8,
  J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9,
  S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9,
  0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9,
};

const WEIGHTS = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];

const YEAR_CODES = {
  A: [1980, 2010], B: [1981, 2011], C: [1982, 2012], D: [1983, 2013],
  E: [1984, 2014], F: [1985, 2015], G: [1986, 2016], H: [1987, 2017],
  J: [1988, 2018], K: [1989, 2019], L: [1990, 2020], M: [1991, 2021],
  N: [1992, 2022], P: [1993, 2023], R: [1994, 2024], S: [1995, 2025],
  T: [1996, 2026], V: [1997, 2027], W: [1998, 2028], X: [1999, 2029],
  Y: [2000, 2030],
  1: [2001, 2031], 2: [2002, 2032], 3: [2003, 2033], 4: [2004, 2034],
  5: [2005, 2035], 6: [2006, 2036], 7: [2007, 2037], 8: [2008, 2038],
  9: [2009, 2039],
};

function getRegion(firstChar) {
  if ('ABCDEFGH'.includes(firstChar)) return 'Africa';
  if ('JKLMNPR'.includes(firstChar)) return 'Asia';
  if ('STUVWXYZ'.includes(firstChar)) return 'Europe';
  if ('12345'.includes(firstChar)) return 'North America';
  if ('67'.includes(firstChar)) return 'Oceania';
  if ('89'.includes(firstChar)) return 'South America';
  return 'Unknown';
}

/**
 * Computes the ISO 3779 check digit (9th character) for a 17-character VIN.
 * @param {string} vin - Normalized 17-character VIN.
 * @returns {string} Expected check digit ('0'-'9' or 'X').
 */
function computeCheckDigit(vin) {
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    const value = TRANSLITERATION[vin[i]];
    sum += value * WEIGHTS[i];
  }
  const remainder = sum % 11;
  return remainder === 10 ? 'X' : String(remainder);
}

/**
 * Validates and locally decodes a Vehicle Identification Number (VIN).
 * @param {string} rawVin
 */
function validateVin(rawVin) {
  const normalized = String(rawVin || '').trim().toUpperCase();

  if (normalized.length !== 17) {
    return {
      normalized,
      valid: false,
      formatValid: false,
      checkDigitValid: false,
      expectedCheckDigit: null,
      actualCheckDigit: null,
      error: `VIN must be exactly 17 characters (got ${normalized.length}).`,
      structure: null,
    };
  }

  if (/[IOQ]/.test(normalized)) {
    return {
      normalized,
      valid: false,
      formatValid: false,
      checkDigitValid: false,
      expectedCheckDigit: null,
      actualCheckDigit: null,
      error: 'VIN cannot contain the letters I, O, or Q.',
      structure: null,
    };
  }

  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(normalized)) {
    return {
      normalized,
      valid: false,
      formatValid: false,
      checkDigitValid: false,
      expectedCheckDigit: null,
      actualCheckDigit: null,
      error: 'VIN must contain only alphanumeric characters (A-Z, 0-9, excluding I, O, Q).',
      structure: null,
    };
  }

  const expectedCheckDigit = computeCheckDigit(normalized);
  const actualCheckDigit = normalized[8];
  const checkDigitValid = expectedCheckDigit === actualCheckDigit;
  const isNorthAmerica = '12345'.includes(normalized[0]);
  const valid = isNorthAmerica ? checkDigitValid : true;
  const yearChar = normalized[9];
  const possibleModelYears = YEAR_CODES[yearChar] || [];

  return {
    normalized,
    valid,
    formatValid: true,
    checkDigitValid,
    expectedCheckDigit,
    actualCheckDigit,
    checkDigitWarning: !checkDigitValid && !isNorthAmerica
      ? `Position 9 ('${actualCheckDigit}') does not match ISO 3779 ('${expectedCheckDigit}'), which is common for non-North American VINs.`
      : null,
    error: !valid
      ? `Invalid check digit at position 9: expected '${expectedCheckDigit}', got '${actualCheckDigit}'.`
      : null,
    structure: {
      wmi: normalized.slice(0, 3),
      vds: normalized.slice(3, 9),
      vis: normalized.slice(9, 17),
      region: getRegion(normalized[0]),
      modelYearCode: yearChar,
      possibleModelYears,
      plantCode: normalized[10],
      serialNumber: normalized.slice(11, 17),
    },
  };
}

module.exports = {
  validateVin,
  computeCheckDigit,
};
