import { Box } from "@mui/material";

const badgeColors = { P: "#06f", B: "#ed300a", N: "#595959" };

function PickBadge({ value, completed = false }) {
  return <Box component="span" sx={{
    display: "inline-grid", placeItems: "center", width: 26, height: 25,
    borderRadius: "5px", bgcolor: completed ? badgeColors.N : badgeColors[value], color: "#fff", fontWeight: 800,
  }}>{value}</Box>;
}

function StreakTable({ columns }) {
  return <Box component="table" aria-label="TN999 연승별 발생 및 이후 연패" sx={{
    borderCollapse: "collapse", tableLayout: "fixed", width: 614, flexShrink: 0,
    fontSize: 12, textAlign: "center", fontVariantNumeric: "tabular-nums",
    "& th, & td": { border: "1px solid #909090", height: 20, p: 0, fontWeight: 500, lineHeight: 1.15 },
    "& thead th": { height: 28, fontSize: 13 },
  }}>
    <thead>
      <tr>
        <th scope="col" style={{ color: "#ff421c", width: 54, fontWeight: 700 }}>TN999</th>
        {columns.map(({ wins }) => <th key={wins} scope="col">{wins}</th>)}
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">발생</th>
        {columns.map(({ wins, count }) => <td key={wins}>{count}</td>)}
      </tr>
    </tbody>
    <tbody>
      {Array.from({ length: 10 }, (_, i) => <tr key={i}>
        {i === 0 && <th scope="rowgroup" rowSpan={10}>
          <span style={{ writingMode: "vertical-rl", letterSpacing: "6px" }}>발생후진행된상황</span>
        </th>}
        {columns.map(({ wins, losses, ongoing }) => {
          if (ongoing) return <td key={wins} style={{ color: "#ff421c" }}>{i === 0 && "진행중"}</td>;
          const count = losses?.[i];
          return <td key={wins} style={{ color: count ? "#ffed00" : undefined }}>
            {i + 1}패({count || ""})
          </td>;
        })}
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
  const { current, after_wins: history, alternating, h31 } = analysis;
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
    <Box>31H : {h31 ? <>
      발동 ({h31.start}~{h31.end})
      {h31.picks.map((pick, i) => <PickBadge key={i} value={pick} completed={i < h31.completed} />)}
    </> : <PickBadge value="N" />}</Box>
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
