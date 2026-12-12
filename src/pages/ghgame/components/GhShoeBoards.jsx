import { Box, Typography } from "@mui/material";

import { GhCircle, CELL_BG } from "./GhCircle";

const colors = { P: "#1976d2", B: "#d32f2f" };
const gridStyle = {
  display: "grid", gap: "1px", p: "1px", bgcolor: "#55606b", width: "fit-content",
};

export default function GhShoeBoards({ boards }) {
  if (!boards) return null;
  return <Box sx={{ mb: 1.5 }}>
    <Box aria-label="육매판 행별 패턴판" sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
      {boards.patterns.map((rows, index) => <Box key={index}>
        <Typography variant="caption" color={boards.active_pattern === index + 1 ? "#f44336" : "inherit"}>
          {index + 1}번
        </Typography>
        <Box data-gh-pattern-row={index} role="img" aria-label={`${index + 1}번 짝대기판`} sx={{ ...gridStyle, gridTemplateColumns: "repeat(8, 16px)", gridAutoRows: "16px" }}>
          {rows.flatMap((row, r) => Array.from(row, (side, c) => <Box key={`${r}-${c}`}
            title={boards.pattern_rounds?.[index]?.[r * 8 + c] ? `${boards.pattern_rounds[index][r * 8 + c]}회 · ${side}` : undefined}
            sx={{ bgcolor: "#11161d", display: "grid", placeItems: "center" }}>
            {colors[side] && <Box sx={{ width: 17, height: 4, bgcolor: colors[side], transform: "rotate(-40deg)" }} />}
          </Box>))}
        </Box>
      </Box>)}
    </Box>
    <Typography variant="caption" component="div" sx={{ mt: 1 }}>십매표</Typography>
    <Box sx={{ ...gridStyle, gridTemplateColumns: "repeat(7, 27px)", gridTemplateRows: "repeat(10, 27px)", gridAutoFlow: "column" }}>
      {Array.from({ length: 70 }, (_, index) => {
        const round = index + 1;
        const side = boards.ten_rounds[index];
        return <Box key={round} title={`${round}회 ${side || "대기"}`}
          sx={{ display: "grid", placeItems: "center", fontSize: 12,
            color: "#9aa4ae", bgcolor: CELL_BG[boards.ten_round_statuses?.[index]] || "#000" }}>
          {side ? <GhCircle type={side} size={22} label={round} /> : round}
        </Box>;
      })}
    </Box>
  </Box>;
}
