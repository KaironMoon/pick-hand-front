import { useEffect, useRef, useState } from "react";
import { Box } from "@mui/material";

const badgeColors = { P: "#06f", B: "#ed300a", N: "#595959" };

function PickBadge({ value }) {
  return <Box component="span" sx={{
    display: "inline-grid", placeItems: "center", width: 26, height: 25,
    borderRadius: "5px", bgcolor: badgeColors[value], color: "#fff", fontWeight: 800,
  }}>{value}</Box>;
}

const resultColors = { hit: "#32cd32", miss: "#ffff00" };

const roadWidth = 24;

function Tn999Road({ road }) {
  const [showRounds, setShowRounds] = useState(false);
  const viewport = useRef(null);
  const lowerColumns = Math.max(roadWidth, road.columns - roadWidth);
  useEffect(() => {
    const node = viewport.current;
    node.scrollLeft = node.scrollWidth - node.clientWidth;
  }, [lowerColumns]);

  return <Box component="section" aria-label="TN999 빅로드" sx={{ width: 721, maxWidth: "100%", flexShrink: 0 }}>
    <Box sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap", mb: 0.75,
      fontSize: 14, fontWeight: 700, color: "#fff", fontVariantNumeric: "tabular-nums" }}>
      <span>발동 : <span style={{ color: "#b266ff" }}>{road.strategy || "—"}</span></span>
      <span>픽 : <PickBadge value={road.pick || "N"} /></span>
      <span>전적 : {road.total}/{road.hits}-{road.misses}</span>
      <span>승률 : {road.win_rate}%</span>
      <span>현재 : {road.streak || "없음"}</span>
      <Box component="button" type="button" aria-pressed={showRounds} onClick={() => setShowRounds(value => !value)}
        sx={{ ml: "auto", border: "1px solid #74859a", borderRadius: 1, px: 1, height: 26,
          cursor: "pointer", bgcolor: showRounds ? "#1565c0" : "#20262e", color: "#fff", fontWeight: 700 }}>
        회차 표시
      </Box>
    </Box>
    {[roadWidth, lowerColumns].map((columns, index) => {
      const offset = index * roadWidth;
      return <Box key={offset} ref={offset ? viewport : null} sx={{ overflowX: "auto", mt: offset ? 0.75 : 0 }}>
        <Box sx={{ display: "grid", width: "max-content", gridTemplateColumns: `repeat(${columns}, 30px)`,
          gridTemplateRows: "repeat(6, 25px)", placeItems: "center", borderRight: "1px solid #999",
          borderBottom: "1px solid #999", backgroundSize: "30px 25px",
          backgroundImage: "linear-gradient(#999 1px, transparent 1px), linear-gradient(90deg, #999 1px, transparent 1px)" }}>
          {road.marks.filter(mark => mark.col >= offset && mark.col < offset + columns).map(({ row, col, round, side, strategy, result }) => {
            const label = showRounds ? round : strategy;
            const title = [`${round}회`, side, strategy, result && (result === "hit" ? "적중" : "미적중")].filter(Boolean).join(" · ");
            return <Box key={round} role="img" aria-label={title} title={title} sx={{
              gridRow: row + 1, gridColumn: col - offset + 1, width: 21, height: 21, borderRadius: "50%",
              display: "grid", placeItems: "center", bgcolor: resultColors[result] || badgeColors[side],
              color: result ? "#080808" : "#fff", fontSize: String(label ?? "").length > 2 ? 9 : 12,
              fontWeight: 800, lineHeight: 1,
            }}>{label}</Box>;
          })}
        </Box>
      </Box>;
    })}
  </Box>;
}

export default function GhTn999Preview({ road }) {
  return <Box component="section" aria-label="TN999" sx={{
    overflowX: "auto", p: 1.25,
    border: "1px solid #929292", bgcolor: "#000", color: "#eee", whiteSpace: "nowrap",
  }}>
    <Box sx={{ display: "flex", alignItems: "flex-start", gap: 2 }}>
      {road && <Tn999Road road={road} />}
      {road?.win_runs?.length > 0 && <Box component="section" aria-label="TN999 연승 횟수"
        sx={{ display: "grid", gridTemplateColumns: "repeat(3, max-content)", columnGap: 2,
          rowGap: 1, mt: "32px", fontSize: 15, lineHeight: "25px", color: "#fff", fontVariantNumeric: "tabular-nums" }}>
        {road.win_runs.map(({ wins, count }) => (
          <span key={wins} aria-label={`${wins}연승 ${count}회`}>
            {wins}H(<strong style={{ color: "#ff421c" }}>{count}</strong>)
          </span>
        ))}
      </Box>}
    </Box>
  </Box>;
}
