// Generic numeric helpers; measurements must come from the target feature, not another skill.
export function rulerScale(measuredPixels, rulerPoints = 200) {
  if (![measuredPixels, rulerPoints].every(n => Number.isFinite(n) && n > 0)) throw new Error('invalid ruler');
  return measuredPixels / rulerPoints;
}
export function compareMeasurements(actual, expected, tolerance = 1) {
  return Object.entries(expected).map(([key, want]) => ({ key, expected: want, actual: actual[key],
    pass: Number.isFinite(actual[key]) && Number.isFinite(want) && Math.abs(actual[key] - want) <= tolerance }));
}
