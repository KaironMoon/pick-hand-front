import { useAtomValue } from "jotai";
import { tn999MinimumAtom } from "../tn999-pattern";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Typography } from "@mui/material";

const labels = {
  martin: "마틴", kkangbet: "깡뱃", fixed: "고정뱃", manual: "수동",
  cruise: "크루즈", labouchere: "라보쉐르", wild: "와일드", "41-H": "41H", "61-H": "61",
};

function SummaryTable({ title, headers, values, rowHeight }) {
  return <Box sx={{ overflowX: "auto", maxWidth: "100%" }}>
    <Box component="table" aria-label={title} sx={{
      borderCollapse: "collapse", bgcolor: "action.hover", fontSize: 14, textAlign: "center",
      "& tr": { height: rowHeight },
      "& th, & td": { px: 1.5, py: rowHeight ? 0 : 1, verticalAlign: "middle", whiteSpace: "nowrap" },
      "& th": { fontWeight: 600 }, "& td": { borderTop: 1, borderColor: "divider" },
    }}>
      <thead><tr>{headers.map(header => <th key={header} scope="col">{header}</th>)}</tr></thead>
      <tbody><tr>{values.map((value, index) => <td key={headers[index]}>{value}</td>)}</tr></tbody>
    </Box>
  </Box>;
}

const strategyGroups = [
  ["금강석1", "금강석2", "금강석3", "금강석4", "와일드1-1", "와일드1-2", "와일드2"],
  ["6A", "6G", "6G고정", "10A", "10G", "10G고정", "1HZ", "23HZ", "1HZ 23HZ"],
  ["16", "112", "10-1120", "10-3150", "TND", "TNG", "TNT", "金江石", "慶國"],
];
const sideColors = { P: "#58acff", B: "#ff7168" };
const points = value => `${value.toFixed(1)}P`;
const wagerRows = [
  ["소분류", bet => bet.subcategory],
  ["픽", bet => <strong style={{ color: sideColors[bet.side] }}>{bet.side}</strong>],
  ["픽유형", bet => bet.reversed == null ? "" : bet.reversed ? "반대픽" : "정픽"],
  ["배팅P", bet => bet.amount != null && points(bet.amount)],
];

function wagerTitle(bet) {
  return [bet.grade && `${bet.grade}등급`, bet.step && `${bet.step}단계`,
    bet.martin_goal != null && `마틴A 목표 ${points(bet.martin_goal)}`,
    { hit: "적중", miss: "미적중" }[bet.status]].filter(Boolean).join(" · ");
}

function StrategyWagerTable({ detail, replayMinimum }) {
  const liveMinimum = useAtomValue(tn999MinimumAtom);
  const minimum = replayMinimum === undefined ? liveMinimum : replayMinimum;
  const wagers = detail?.strategy_wagers ?? {};
  const held = detail?.bet_unavailable_reason;
  const graphNames = Object.keys(wagers).filter(name => /^(6|10)A-\d+$/.test(name))
    .sort((a, b) => a.localeCompare(b, "ko", { numeric: true }));
  const groups = [...strategyGroups];
  const patterns = ["경국점D", "경국점G", "경국점T", "경국점BL"];
  if (patterns.some(name => wagers[name])) groups.splice(1, 0, patterns);
  for (let i = 0; i < graphNames.length; i += 9) groups.push(graphNames.slice(i, i + 9));
  return <Box sx={{ overflowX: "auto", mb: 2 }}>
    <Box component="table" aria-label="전략별 배팅 상세" sx={{
      width: "100%", minWidth: 750, tableLayout: "fixed", borderCollapse: "collapse",
      bgcolor: "#36383b", color: "#fff", textAlign: "center", fontSize: 14, fontVariantNumeric: "tabular-nums",
      "& th, & td": { height: 32, p: 0, whiteSpace: "nowrap", border: "1px solid #797866" },
      "& tr:first-of-type th, & tfoot": { bgcolor: "#292b2f", fontWeight: 700 },
    }}>
      {groups.map(group => <tbody key={group[0]}>
        <tr><th scope="row">대분류</th>{group.map(name =>
          <th scope="col" key={name}>{name === "1HZ 23HZ" ? "1HZ23HZ" : name}</th>)}</tr>
        {wagerRows.map(([label, render]) => <tr key={label}>
          <th scope="row">{label}</th>
          {group.map(name => {
            const entry = wagers[name];
            const bet = entry?.match_size && (!minimum || entry.match_size < minimum) ? null : entry;
            return <td key={name} title={bet ? wagerTitle(bet) : undefined}>{bet && render(bet)}</td>;
          })}
        </tr>)}
      </tbody>)}
      <tfoot><tr>
        <th scope="row">최종합계</th>
        <td colSpan={3} style={{ color: !held ? sideColors[detail?.side] : undefined }}>
          {held ? "배팅 보류" : points(detail?.amount ?? 0)}
        </td>
        <th style={{ color: sideColors.P }}>Player</th>
        <td colSpan={2}>{points(held ? 0 : detail?.p_total ?? 0)}</td>
        <th style={{ color: sideColors.B }}>Banker</th>
        <td colSpan={2}>{points(held ? 0 : detail?.b_total ?? 0)}</td>
      </tr></tfoot>
    </Box>
  </Box>;
}

const sectionStyle = { display: "grid", gap: 1.5, py: 2 };

export default function GhRoundBetDetailDialog({ open, onClose, round, summary, wager, replayMinimum }) {
  const s = summary;
  const pick = s?.pick === "B" ? "Banker" : s?.pick === "P" ? "Player" : "";
  const mode = labels[s?.mode];
  const strategy = s?.strategy === "61H" ? "61" : s?.strategy;
  const selected = s?.source === "TN999" && s.selected_strategies
    ? s.selected_strategies.join(", ")
    : strategy;
  const method = labels[s?.method] ?? s?.method;
  const stageHeaders = s?.maximum
    ? Array.from({ length: s.maximum }, (_, i) => `마틴${i + 1}차`)
    : ["마틴 단계"];
  const stageValues = stageHeaders.map((_, i) => {
    const stage = s?.stages?.[i];
    return stage && `${stage.count}회(${stage.percent}%)`;
  });
  const block = s?.block;
  return <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" aria-labelledby="gh-round-bet-detail-title">
    <DialogTitle id="gh-round-bet-detail-title">{round}회차 배팅 상세</DialogTitle>
    <DialogContent dividers>
      <StrategyWagerTable detail={wager?.bet_detail} replayMinimum={replayMinimum} />
      <Divider />
      {(s || !wager?.group_bets?.length) && <Box component="section" sx={sectionStyle}>
        {s ? <>
          <Typography variant="h6">{wager?.pick_cycle?.hz_only ? "TN999 기준 픽" : "픽사용"}</Typography>
          <Typography fontWeight={600}>
            대분류 {s.source}&#x3000; 소분류 {selected || "—"}&#x3000; 배팅전략 {[s.mode === "61-H" || s.mode === s.method ? null : mode, method && `${method} ${s.maximum}단계`].filter(Boolean).join(" · ")}
          </Typography>
          <SummaryTable title="선택 회차 픽" headers={["소분류", "발동조건", "꼬리", "상태", "전적", "픽", "결과"]} values={[
            strategy, s.ranges.map(([from, to]) => from === to ? `${from}회차` : `${from}~${to}회차`).join(" · "),
            s.tail, s.streak, s.strategy && `(${s.hits + s.misses})${s.hits}-${s.misses}`,
            <Box key="pick" component="span" sx={{ color: s.pick === "B" ? "#ef5350" : "#42a5f5", fontWeight: 700 }}>{pick}</Box>,
            { hit: "적중", miss: "미적중" }[s.result],
          ]} />
        </> : <Typography>이 회차의 픽 기록이 없습니다.</Typography>}
        <SummaryTable title="마틴 단계별 적중" rowHeight={36}
          headers={[...stageHeaders, "마틴 이상"]}
          values={[...stageValues, s?.stages?.length ? `${s.busts}회` : null]} />
        <SummaryTable title="구간 성적" rowHeight={36} headers={["구간별", "발동횟수", "성공", "실패"]}
          values={[block && mode, ...["started", "success", "failed"].map(key =>
            block?.[key] != null ? `${block[key]}회` : null)]} />
      </Box>}
      {s && <>
        <Divider />
        <Box component="section" sx={sectionStyle}>
          <Typography variant="h6">픽미사용</Typography>
          <Typography>대분류 {s.unused_sources.join(", ") || "—"}&#x3000; 소분류 {s.unused_picks.join(", ") || "—"}</Typography>
        </Box>
        <Divider />
        <Box component="section" sx={sectionStyle}>
          <Typography variant="h6">배팅전략미사용</Typography>
          <Typography>{s.unused_methods.map(key => labels[key] ?? key).join(", ") || "—"}</Typography>
        </Box>
      </>}
    </DialogContent>
    <DialogActions><Button onClick={onClose}>닫기</Button></DialogActions>
  </Dialog>;
}
