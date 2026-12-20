export const resolvePickMartinSummary = (roundState, autoStatus) => {
  const hz = roundState?.hz_current;
  if (hz) {
    return {
      step: hz.step ?? null,
      amount: autoStatus?.running ? autoStatus.pending_amount_p ?? 0 : hz.amount,
      direction: autoStatus?.running ? autoStatus.pending_direction : hz.direction,
    };
  }
  const pickMartin = roundState?.pick_martin;

  return {
    step: pickMartin?.step || 1,
    amount: pickMartin?.amount ?? 0,
    direction: autoStatus?.running
      ? autoStatus?.pending_direction
      : pickMartin?.direction,
  };
};
