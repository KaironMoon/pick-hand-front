import { useEffect, useRef, useState } from "react";
import { Box } from "@mui/material";

const badgeColors = { P: "#06f", B: "#ed300a", N: "#595959" };

function PickBadge({ value }) {
  return <Box component="span" sx={{
    display: "inline-grid", placeItems: "center", width: 26, height: 25,
    borderRadius: "5px", bgcolor: badgeColors[value], color: "#fff", fontWeight: 800,
  }}>{value}</Box>;
}

function StreakTable({ columns }) {
  const visible = columns.filter(({ count }) => count > 0);
  return <Box component="table" aria-label="TN999 연승별 연패와 후속 연승" sx={{
    borderCollapse: "collapse", flexShrink: 0,
    fontSize: 12, textAlign: "center", fontVariantNumeric: "tabular-nums",
    "& th, & td": { border: "1px solid #909090", minWidth: 46, height: 20, p: 0, fontWeight: 500, lineHeight: 1.15 },
    "& thead th": { height: 28, fontSize: 13 },
    "& th.streak": { bgcolor: "#00cc00", color: "#005500", fontWeight: 700 },
    '& th[data-ongoing="true"]': { bgcolor: "#9966ff" },
    '& td[data-counted="true"]': { color: "#ffed00" },
    "& td.followup": { color: "#00cc88", fontWeight: 700 },
    '& td[data-ongoing="true"]': { bgcolor: "#9933ff", color: "#00ff99" },
  }}>
    <thead>
      <tr>
        <th scope="col" style={{ color: "#ff421c", width: 54, fontWeight: 700 }}>TN999</th>
        {visible.flatMap(({ wins, ongoing, situation_count }) => [
          <th key={wins} scope="col" className="streak" data-ongoing={ongoing}>{wins}</th>,
          ...Array.from({ length: situation_count }, (_, j) =>
            <th key={`${wins}-${j}`} scope="col">상황</th>),
        ])}
      </tr>
    </thead>
    <tbody>
      {Array.from({ length: 10 }, (_, i) => <tr key={i}>
        {i === 0 && <th scope="row">발생</th>}
        {i === 1 && <th scope="rowgroup" rowSpan={9}>
          <span style={{ display: "inline-block", writingMode: "vertical-rl", letterSpacing: "6px" }}>발생후진행된상황</span>
        </th>}
        {visible.flatMap(({ wins, losses, followups, situation_count }) => [
          <td key={wins} data-counted={!!losses[i]}>{i + 1}패({losses[i] || ""})</td>,
          ...Array.from({ length: situation_count }, (_, j) => {
            const next = followups[i][j];
            return <td key={`${wins}-${j}`} className="followup" data-ongoing={next?.ongoing}>
              {next && `${next.wins}H`}
            </td>;
          }),
        ])}
      </tr>)}
    </tbody>
  </Box>;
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

function Tn999Road({ road }) {
  const [showRounds, setShowRounds] = useState(false);
  const viewport = useRef(null);
  useEffect(() => {
    const node = viewport.current;
    node.scrollLeft = node.scrollWidth - node.clientWidth;
  }, [road.columns]);

  return <Box component="section" aria-label="TN999 빅로드" sx={{ width: 721, maxWidth: "100%", mt: 1 }}>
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
    <Box ref={viewport} sx={{ overflowX: "auto" }}>
      <Box sx={{ display: "grid", width: "max-content", gridTemplateColumns: `repeat(${road.columns}, 30px)`,
        gridTemplateRows: "repeat(6, 25px)", placeItems: "center", borderRight: "1px solid #999",
        borderBottom: "1px solid #999", backgroundSize: "30px 25px",
        backgroundImage: "linear-gradient(#999 1px, transparent 1px), linear-gradient(90deg, #999 1px, transparent 1px)" }}>
        {road.marks.map(({ row, col, round, side, strategy, result }) => {
          const label = showRounds ? round : strategy;
          const title = [`${round}회`, side, strategy, result && (result === "hit" ? "적중" : "미적중")].filter(Boolean).join(" · ");
          return <Box key={round} role="img" aria-label={title} title={title} sx={{
            gridRow: row + 1, gridColumn: col + 1, width: 21, height: 21, borderRadius: "50%",
            display: "grid", placeItems: "center", bgcolor: resultColors[result] || badgeColors[side],
            color: result ? "#080808" : "#fff", fontSize: String(label ?? "").length > 2 ? 9 : 12,
            fontWeight: 800, lineHeight: 1,
          }}>{label}</Box>;
        })}
      </Box>
    </Box>
  </Box>;
}

export default function GhTn999Preview({ columns, analysis, road }) {
  return <Box component="section" aria-label="TN999" sx={{
    overflowX: "auto", p: 1.25,
    border: "1px solid #929292", bgcolor: "#000", color: "#eee", whiteSpace: "nowrap",
  }}>
    <Box sx={{ display: "flex", alignItems: "flex-start", gap: 2 }}>
      {columns && <StreakTable columns={columns} />}
      {analysis && <Analysis analysis={analysis} />}
    </Box>
    {road && <Tn999Road road={road} />}
  </Box>;
}
