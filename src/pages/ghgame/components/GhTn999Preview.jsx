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

export default function GhTn999Preview({ columns, analysis }) {
  return <Box component="section" aria-label="TN999" sx={{
    display: "flex", alignItems: "flex-start", gap: 2, overflowX: "auto", p: 1.25,
    border: "1px solid #929292", bgcolor: "#000", color: "#eee", whiteSpace: "nowrap",
  }}>
    {columns && <StreakTable columns={columns} />}
    {analysis && <Analysis analysis={analysis} />}
  </Box>;
}
