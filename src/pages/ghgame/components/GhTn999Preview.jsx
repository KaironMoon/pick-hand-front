import { useEffect, useRef, useState } from "react";
import { Box } from "@mui/material";

const badgeColors = { P: "#06f", B: "#ed300a", N: "#595959" };

function PickBadge({ value }) {
  return <Box component="span" sx={{
    display: "inline-grid", placeItems: "center", width: 26, height: 25,
    borderRadius: "5px", bgcolor: badgeColors[value], color: "#fff", fontWeight: 800,
  }}>{value}</Box>;
}

function PickDirection({ signal }) {
  return <>
    <Box component="span" sx={{ border: "2px solid #792ba6", color: "#df98ff", borderRadius: "5px", px: 0.75, py: 0.25 }}>
      {signal.direction}
    </Box>
    <PickBadge value={signal.pick ?? "N"} />
  </>;
}

function Analysis({ analysis }) {
  const { current, after_wins: history, alternating, alternating_stats: stats } = analysis;
  const choice = history?.choice;
  return <Box sx={{ fontSize: 14, lineHeight: 1.3,
    "& > div": { display: "flex", alignItems: "center", gap: 0.75, minHeight: 31 } }}>
    <Box sx={{ color: "#ff421c", fontSize: 16 }}>현재 : {current ?? "없음"}</Box>
    {history && <Box sx={{ flexWrap: "wrap" }}>
      {history.wins}연승뒤 승 : {history.hits ? history.streaks.map(({ wins, count }) => `${wins}연승 ${count}회`).join(", ") : "없음"}
      <Box component="span" sx={{ ml: 2 }}>{history.wins}연승뒤 패 : {history.misses ? `${history.misses}회` : "없음"}</Box>
    </Box>}
    {choice?.count === 1 && <Box>선택지 : 한 개 ({choice.outcome}) <PickDirection signal={choice} /></Box>}
    {choice?.count === 2 && <Box>선택지두개일때 방향 : <PickDirection signal={choice} /></Box>}
    <Box>적미적미 발동 : {alternating ? <PickDirection signal={alternating} /> : <PickBadge value="N" />}</Box>
    {stats && <>
      <Box>발동 횟수 : {stats.total}회{stats.pending && " (첫 결과 대기)"}</Box>
      {stats.streaks.map(({ wins, count, ongoing }) => (
        <Box key={wins}>
          <Box component="span" sx={ongoing ? { bgcolor: "#9933ff", color: "#00ff99", px: 0.5, fontWeight: 700 } : {}}>
            {wins}연승 : {count}회
          </Box>
        </Box>
      ))}
    </>}
  </Box>;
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

export default function GhTn999Preview({ analysis, road }) {
  return <Box component="section" aria-label="TN999" sx={{
    overflowX: "auto", p: 1.25,
    border: "1px solid #929292", bgcolor: "#000", color: "#eee", whiteSpace: "nowrap",
  }}>
    <Box sx={{ display: "flex", alignItems: "flex-start", gap: 2 }}>
      {road && <Tn999Road road={road} />}
      {analysis && <Analysis analysis={analysis} />}
    </Box>
  </Box>;
}
