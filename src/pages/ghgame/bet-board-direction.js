// Display the server's final combined board direction without recalculating it.
export const resolveBetBoardDirection = (roundState) => (
  roundState?.round_amount_table?.total_side ?? null
);

// The cycle direction is available even when its wager amount is zero.
export function planned41hDirection(cycle) {
  return !cycle?.hz_only && cycle?.mode === "41-H" ? cycle.direction ?? null : null;
}

export function resultChipDirection(boardPick, cycle, automatic) {
  return !automatic && !cycle?.hz_only && cycle?.manual ? cycle.direction : boardPick;
}
