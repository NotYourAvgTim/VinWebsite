const test = require('node:test');
const assert = require('node:assert/strict');
const { validateVin, computeCheckDigit } = require('../src/vinValidator');

test('validates known valid VINs and decodes structure', () => {
  const samples = [
    { vin: '1HGCM82633A004352', region: 'North America', yearCode: '3', wmi: '1HG' },
    { vin: '1FTFW1ET9DFC10312', region: 'North America', yearCode: 'D', wmi: '1FT' },
    { vin: '5YJ3E1EA2JF000316', region: 'North America', yearCode: 'J', wmi: '5YJ' },
  ];

  for (const sample of samples) {
    const res = validateVin(sample.vin);
    assert.equal(res.valid, true, `Expected ${sample.vin} to be valid: ${res.error}`);
    assert.equal(res.formatValid, true);
    assert.equal(res.checkDigitValid, true);
    assert.equal(res.structure.region, sample.region);
    assert.equal(res.structure.modelYearCode, sample.yearCode);
    assert.equal(res.structure.wmi, sample.wmi);
  }
});

test('normalizes lowercase and whitespace', () => {
  const res = validateVin('  1hgcm82633a004352  ');
  assert.equal(res.valid, true);
  assert.equal(res.normalized, '1HGCM82633A004352');
});

test('rejects invalid length', () => {
  const res = validateVin('1HGCM82633A00435');
  assert.equal(res.valid, false);
  assert.equal(res.formatValid, false);
  assert.match(res.error, /17 characters/);
});

test('rejects forbidden letters I, O, Q', () => {
  const res = validateVin('1HGCM82633A00435I');
  assert.equal(res.valid, false);
  assert.equal(res.formatValid, false);
  assert.match(res.error, /I, O, or Q/);
});

test('rejects invalid ISO 3779 check digit', () => {
  const res = validateVin('1HGCM82693A004352');
  assert.equal(res.valid, false);
  assert.equal(res.formatValid, true);
  assert.equal(res.checkDigitValid, false);
  assert.equal(res.expectedCheckDigit, '3');
  assert.equal(res.actualCheckDigit, '9');
});

test('computes X when remainder is 10', () => {
  // 1M8GDM9AXKP042788 is a standard NHTSA test VIN with check digit X
  assert.equal(computeCheckDigit('1M8GDM9AXKP042788'), 'X');
  assert.equal(validateVin('1M8GDM9AXKP042788').valid, true);
});

test('allows non-North American VINs with warning when check digit differs', () => {
  const res = validateVin('WVWZZZ1JZXW000001');
  assert.equal(res.valid, true);
  assert.equal(res.formatValid, true);
  assert.equal(res.checkDigitValid, false);
  assert.equal(res.structure.region, 'Europe');
  assert.ok(res.checkDigitWarning);
});
