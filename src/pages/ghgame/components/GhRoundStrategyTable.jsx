import { useLayoutEffect, useRef, useState } from "react";
import { Box, Button, Portal, Typography } from "@mui/material";

const resultColors = { P: "#4C65FF", B: "#E92221", T: "#25833c" };

function cellStyle(cell) {
  if (!cell) return undefined;
  if (cell.hit === undefined) {
    return { color: resultColors[cell.text] || "#888" };
  }
  const backgroundColor = cell.selected
    ? (cell.hit ? "#32D19D" : "#313300")
    : (cell.hit ? "#408F00" : "#626262");
  return { backgroundColor, color: "#fff" };
}

export default function GhRoundStrategyTable({ table, bigRoad, mode, disabled, onSelect, resultInputRow }) {
  const [pinned, setPinned] = useState(false);
  const [tableLeft, setTableLeft] = useState(0);
  const tableContainer = useRef(null);
  const toggleRef = useRef(null);
  useLayoutEffect(() => {
    if (!pinned) return;
    const container = tableContainer.current;
    const align = () => setTableLeft(container.getBoundingClientRect().left);
    align();
    const observer = new ResizeObserver(align);
    observer.observe(container);
    window.addEventListener("resize", align);
    window.addEventListener("scroll", align, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", align);
      window.removeEventListener("scroll", align, true);
    };
  }, [pinned]);
  const close = () => {
    setPinned(false);
    toggleRef.current?.focus({ preventScroll: true });
  };

  return (
    <Box component="section" aria-labelledby="gh-round-table-title" sx={{ mt: 2 }}>
      <Box sx={{ display: "flex", gap: 1, alignItems: "center", mb: 0.75 }}>
        <Typography component="h2" id="gh-round-table-title" variant="subtitle1">회차 표</Typography>
        <Button ref={toggleRef} size="small" variant="outlined" aria-pressed={pinned} onClick={() => setPinned(!pinned)}>
          빅로드
        </Button>
      </Box>
      {pinned && (
        <Portal>
          <Box component="aside" aria-label="고정 빅로드"
            style={{ left: tableLeft, maxWidth: `calc(100% - ${tableLeft}px)` }} sx={{
            position: "fixed", top: 0,
            width: "max-content", boxSizing: "border-box",
            maxHeight: "45dvh", display: "flex", flexDirection: "column", zIndex: theme => theme.zIndex.drawer + 1,
            bgcolor: "#000", border: "1px solid #616161", boxShadow: 4,
          }}>
            <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
              <Button size="small" onClick={close} aria-label="고정 빅로드 닫기">닫기</Button>
            </Box>
            <Box sx={{ overflow: "auto" }}>{bigRoad}</Box>
            <Box sx={{ flexShrink: 0, overflowX: "auto", px: 0.5, py: 0.5, color: "#edf1f5" }}>
              {resultInputRow}
            </Box>
          </Box>
        </Portal>
      )}
      <Box ref={tableContainer} sx={{
        width: "100%", minWidth: 0, overflowX: "auto",
        "& table": { borderCollapse: "separate", borderSpacing: 0, minWidth: "100%", bgcolor: "#000", color: "#fff", fontVariantNumeric: "tabular-nums" },
        "& th, & td": { borderRight: "1px solid #777", borderBottom: "1px solid #777", px: 0.75, py: 0.25, whiteSpace: "nowrap", textAlign: "center", fontSize: 12 },
        "& thead th": { color: "#ff613b", minWidth: 86, py: 0.75, borderTop: "1px solid #777" },
        "& tr > th:first-of-type": { position: "sticky", left: 0, bgcolor: "#000", minWidth: 54, textAlign: "left", borderLeft: "1px solid #777" },
      }}>
        <table aria-label="회차별 전략 성적">
          <thead>
            <tr><th scope="col">회차</th>{table.strategies.map(key => <th scope="col" key={key}>{key}</th>)}</tr>
          </thead>
          <tbody>
            {Array.from({ length: table.round_count }, (_, index) => {
              const row = table.rows[index];
              const current = row?.actual === null;
              const isTie = row?.actual === "T";
              const label = isTie ? "T" : `${row?.round ?? index + 1}회차`;
              return (
                <tr key={index} aria-current={row?.actual === null ? "step" : undefined}>
                  <th scope="row" style={{ backgroundColor: resultColors[row?.actual] }} aria-label={isTie ? "타이" : row?.actual ? `${label} ${row.actual}` : undefined}>
                    {label}
                    {current && mode === "리플레이" && <Box component="small" sx={{ display: "block" }}>리플레이</Box>}
                  </th>
                  {table.strategies.map(key => {
                    const cell = row?.values[key];
                    const changed = !current && row?.manual_strategy === key;
                    const description = cell?.hit === undefined ? undefined :
                      `${changed ? "직접 변경" : cell.selected ? "선택" : "미선택"} · ${cell.hit ? "적중" : "미적중"} · ${cell.text}`;
                    const chosen = current && row.selected_strategy === key;
                    if (current && !row.before_start && mode === "수동" && (cell?.text === "P" || cell?.text === "B")) {
                      const pickColor = resultColors[cell.text];
                      return (
                        <td key={key}>
                          <Button size="small" variant={chosen ? "contained" : "outlined"}
                            aria-label={`${key} ${cell.text} 수동 선택`} aria-pressed={chosen}
                            disabled={disabled} onClick={() => onSelect(row.round, key, cell.text)}
                            sx={{
                              minWidth: 44, py: 0, textTransform: "none",
                              color: chosen ? "#fff" : pickColor, border: "1px solid", borderColor: pickColor,
                              bgcolor: chosen ? pickColor : "transparent",
                              "&:hover": { borderColor: pickColor, bgcolor: chosen ? pickColor : `${pickColor}22` },
                            }}>
                            {chosen && "✓ "}{cell.text}
                          </Button>
                        </td>
                      );
                    }
                    return <td key={key} style={{ ...cellStyle(cell), ...(changed && { boxShadow: "inset 0 0 0 2px #fff" }) }}
                      aria-label={description} title={description}>{chosen && "✓ "}{cell?.text}</td>;
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Box>
    </Box>
  );
}
