import { Box, Typography } from "@mui/material";

const colors = { P: "#1976d2", B: "#d32f2f" };
const gridStyle = {
  display: "grid", gap: "1px", p: "1px", bgcolor: "#55606b", width: "fit-content",
};

export default function GhShoeBoards({ boards }) {
  if (!boards) return null;
  return <Box sx={{ mb: 1.5 }}>
    <Box aria-label="육매판 행별 패턴판" sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
      {boards.patterns.map((rows, index) => <Box key={index}>
        <Typography variant="caption">{index + 1}번</Typography>
        <Box data-gh-pattern-row={index} role="img" aria-label={`${index + 1}번 짝대기판`} sx={{ ...gridStyle, gridTemplateColumns: "repeat(8, 16px)", gridAutoRows: "16px" }}>
          {rows.flatMap((row, r) => Array.from(row, (side, c) => <Box key={`${r}-${c}`}
            title={boards.pattern_rounds?.[index]?.[r * 8 + c] ? `${boards.pattern_rounds[index][r * 8 + c]}회 · ${side}` : undefined}
            sx={{ bgcolor: "#11161d", display: "grid", placeItems: "center" }}>
            {colors[side] && <Box sx={{ width: 17, height: 4, bgcolor: colors[side], transform: "rotate(-40deg)" }} />}
          </Box>))}
        </Box>
      </Box>)}
    </Box>
    <Typography variant="caption" component="div" sx={{ mt: 1 }}>10차표</Typography>
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
      {[0, 5].map(offset => <Box key={offset} sx={{ ...gridStyle, gridTemplateColumns: "repeat(7, 23px)" }}>
        {Array.from({ length: 35 }, (_, index) => {
          const round = offset + Math.floor(index / 7) + (index % 7) * 10 + 1;
          const side = boards.ten_rounds[round - 1];
          return <Box key={round} title={`${round}회 ${side || "대기"}`} sx={{ textAlign: "center", fontSize: 12,
            color: side ? "#fff" : "#9aa4ae", bgcolor: colors[side] || "#11161d" }}>{round}</Box>;
        })}
      </Box>)}
    </Box>
  </Box>;
}
