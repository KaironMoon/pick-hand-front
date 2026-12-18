import { useEffect, useState } from "react";
import { Box } from "@mui/material";

import { GH_GAMES_API } from "@/constants/api-url";
import apiCaller from "@/services/api-caller";
import { GhCircle, CELL_BG } from "./GhCircle";
import GhPatternStats from "./GhPatternStats";
import GhTn999Preview from "./GhTn999Preview";

const colors = { P: "#1976d2", B: "#d32f2f" };
const gridStyle = {
  display: "grid", gap: "1px", p: "1px", bgcolor: "#55606b", width: "fit-content",
};

const sectionStyle = {
  border: "1px solid #414951", borderRadius: 1, p: 1, bgcolor: "#080b0f",
  overflowX: "auto",
};
const badgeStyle = {
  display: "inline-flex", alignItems: "center", justifyContent: "center",
  fontSize: 12, fontWeight: 700, borderRadius: "4px", height: 24, px: 1.25,
};

function useComparison(board, shoe) {
  const [enabled, setEnabled] = useState(true);
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!enabled || shoe == null) return;
    let active = true;
    let timer;
    async function refresh() {
      try {
        if (!document.hidden) {
          const { data } = await apiCaller.get(GH_GAMES_API.PATTERN_COMPARE, { board, shoe });
          if (active) setResult({ shoe, rows: data.rows });
        }
      } catch {
        if (active) setResult({ shoe, failed: true });
      }
      if (active) timer = setTimeout(refresh, 10000);
    }
    refresh();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [board, enabled, shoe]);
  return {
    enabled,
    toggle() {
      setResult(null);
      setEnabled(value => !value);
    },
    current: enabled && (result && result.shoe === shoe ? result : {}),
  };
}

function ChartHeading({ title, showRounds, onToggle, comparison, compact }) {
  return <Box sx={{ display: "flex", gap: compact ? "3px" : 0.5, mb: 1, whiteSpace: "nowrap",
    "& > *": compact ? { px: "3px", fontSize: 11 } : { px: 0.75 } }}>
    <Box component="h3" sx={{ ...badgeStyle, m: 0, color: "#fff", bgcolor: "#ad4037" }}>{title}</Box>
    <Box component="button" type="button" aria-pressed={comparison.enabled} onClick={comparison.toggle}
      sx={{ ...badgeStyle, cursor: "pointer", color: "#fff", border: "1px solid #74859a",
        bgcolor: comparison.enabled ? "#1565c0" : "#20262e" }}>
      비교보기
    </Box>
    <Box component="button" type="button" aria-pressed={showRounds} onClick={onToggle}
      sx={{ ...badgeStyle, cursor: "pointer", color: "#fff", border: "1px solid #74859a",
        bgcolor: showRounds ? "#1565c0" : "#20262e" }}>
      회차 표시
    </Box>
  </Box>;
}

function ComparisonCounts({ comparison, number, ten }) {
  if (comparison.failed) return <span>조회 실패</span>;
  if (!comparison.rows) return <span>…</span>;
  const counts = comparison.rows[number - 1] ?? { total: 0, p: 0, b: 0 };
  return <>
    {!ten && <span>발동 {counts.total}</span>}
    <span style={{ color: "#54a8ff" }}>P {counts.p}</span>
    <span style={{ color: "#ff6868" }}>B {counts.b}</span>
  </>;
}

function PatternBoard({ rows, rounds, showRounds, number, active, matchedRounds, comparison, ten = false }) {
  return <Box>
    <Box sx={{ display: "flex", alignItems: "center", height: 20, mb: 0.5, gap: "4px",
      fontSize: 11, fontWeight: 700, whiteSpace: "nowrap", color: "#edf1f5", fontVariantNumeric: "tabular-nums" }}>
      <Box sx={{ ...badgeStyle, height: 20, minWidth: 36, px: 0.5,
        bgcolor: active ? "#d32f2f" : "#282e36", color: active ? "#fff" : "#d5dce4" }}>
        {number}번
      </Box>
      {comparison && <ComparisonCounts comparison={comparison} number={number} ten={ten} />}
    </Box>
    <Box data-gh-pattern-row={ten ? undefined : number - 1} role="img"
      aria-label={`${ten ? "십매 " : ""}${number}번 ${showRounds ? "회차판" : "짝대기판"}`}
      sx={{ ...gridStyle, gridTemplateColumns: `repeat(${rows[0].length}, 16px)`, gridAutoRows: "16px" }}>
      {rows.flatMap((row, r) => Array.from(row, (side, c) => {
        const round = rounds?.[r * row.length + c];
        const matched = matchedRounds?.has(round);
        return <Box key={`${r}-${c}`} title={round ? `${round}회 · ${side}` : undefined}
          sx={{ bgcolor: matched ? "#173B73" : "#11161d", display: "grid", placeItems: "center" }}>
          {colors[side] && (showRounds
            ? <Box sx={{ width: 16, height: 16, borderRadius: "50%", bgcolor: colors[side],
                color: "#fff", fontSize: 10, fontWeight: 700, lineHeight: "16px", textAlign: "center" }}>
                {round}
              </Box>
            : <Box sx={{ width: 17, height: 4, bgcolor: colors[side], transform: "rotate(-40deg)" }} />)}
        </Box>;
      }))}
    </Box>
  </Box>;
}

function TenRoundTable({ boards }) {
  return (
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
  );
}

export default function GhShoeBoards({ boards }) {
  const [showSixRounds, setShowSixRounds] = useState(true);
  const [showTenRounds, setShowTenRounds] = useState(true);
  const six = useComparison(6, boards?.shoe);
  const ten = useComparison(10, boards?.shoe);
  if (!boards) return null;
  const matchedRounds = new Set(boards.matched_pattern_rounds);
  const tenMatchedRounds = new Set(boards.ten_matched_pattern_rounds);
  return <Box sx={{ mb: 1.5, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 1 }}>
    <Box component="section" aria-label="육매판 행별 패턴판" sx={sectionStyle}>
      <ChartHeading title="6매차트" comparison={six} showRounds={showSixRounds}
        onToggle={() => setShowSixRounds((shown) => !shown)} />
      <Box sx={{ display: "flex", gap: 1 }}>
        {boards.patterns.map((rows, index) => <PatternBoard key={index} rows={rows}
          comparison={six.current} showRounds={showSixRounds} matchedRounds={matchedRounds}
          rounds={boards.pattern_rounds?.[index]} number={index + 1} active={boards.active_pattern === index + 1} />)}
      </Box>
    </Box>
    <Box component="section" aria-label="10매차트" sx={sectionStyle}>
      <Box sx={{ display: "flex", gap: 2, width: 862 }}>
        <Box>
          <ChartHeading title="10매차트" comparison={ten} compact showRounds={showTenRounds}
            onToggle={() => setShowTenRounds((shown) => !shown)} />
          <TenRoundTable boards={boards} />
        </Box>
        <Box aria-label="십매표 행별 패턴판" sx={{ display: "grid", flex: 1,
          gridTemplateColumns: "repeat(5, max-content)", justifyContent: "space-between",
          alignContent: "space-between", pt: 1 }}>
          {boards.ten_patterns?.map((rows, index) => <PatternBoard key={index} ten rows={rows}
            active={boards.ten_active_pattern === index + 1} comparison={ten.current} showRounds={showTenRounds} matchedRounds={tenMatchedRounds}
            rounds={boards.ten_pattern_rounds[index]} number={index + 1} />)}
        </Box>
      </Box>
    </Box>
    <GhTn999Preview columns={boards.tn999_streaks} analysis={boards.tn999_analysis} />
    <GhPatternStats />
  </Box>;
}
