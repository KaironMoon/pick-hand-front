export const roundP1 = (value) => Math.round((Number(value) + Number.EPSILON) * 10) / 10;

export function calcAmounts(amounts, editedIdx, editedVal, betType, stepMin, stepMax, decimalP = false) {
  const normalize = decimalP ? roundP1 : Math.round;
  const newAmounts = [...amounts];
  newAmounts[editedIdx] = normalize(editedVal);
  const minIdx = stepMin - 1;
  const maxIdx = stepMax - 1;
  if (betType === "martin" || betType === "kkangbet") {
    for (let i = editedIdx + 1; i <= maxIdx; i++) newAmounts[i] = normalize(newAmounts[i - 1] * 2);
    for (let i = editedIdx - 1; i >= minIdx; i--) {
      newAmounts[i] = Math.max(normalize(newAmounts[i + 1] / 2), decimalP ? 0.1 : 1);
    }
  } else if (betType === "fixed") {
    for (let i = minIdx; i <= maxIdx; i++) newAmounts[i] = normalize(editedVal);
  }
  return newAmounts;
}
