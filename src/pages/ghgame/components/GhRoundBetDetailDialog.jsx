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

const sectionStyle = { display: "grid", gap: 1.5, py: 2 };

export default function GhRoundBetDetailDialog({ open, onClose, round, summary, wager }) {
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
  const base = wager?.group_base ?? wager;
  return <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" aria-labelledby="gh-round-bet-detail-title">
    <DialogTitle id="gh-round-bet-detail-title">{round}회차 배팅 상세</DialogTitle>
    <DialogContent dividers>
      {wager?.group_bets?.length > 0 && <Box sx={{ mb: 2 }}>
        {wager.group_bets.map(bet => <Typography key={bet.strategy}>
          {bet.strategy}{bet.martin_goal != null && ` · 마틴A (목표 ${bet.martin_goal}P)`} · {bet.row}번{bet.grade && ` · ${bet.grade}등급`}{bet.step && ` · ${bet.step}단계`}{bet.reversed === false ? " (정방향)" : bet.reversed && " (Z)"} · {bet.side} {bet.amount}P
        </Typography>)}
        {base.amount > 0 && <Typography>기존 배팅 · {base.side} {base.amount}P</Typography>}
        <Typography fontWeight={700}>최종 계산 · {wager.amount > 0 && !wager.bet_unavailable_reason
          ? `${wager.side} ${wager.amount}P` : "배팅 없음"}</Typography>
      </Box>}
      {wager?.pick_cycle?.hz_only && <Typography fontWeight={700} sx={{ mb: 2 }}>
        {wager.hz && !wager.bet_unavailable_reason
          ? (wager.hz.bets || [wager.hz]).map(bet => <span key={bet.strategy} style={{ display: "block" }}>
            {bet.strategy} · {bet.assist || (bet.orange ? "주황색" : "기본")} {bet.step}단계 · {bet.side ?? base.side} {bet.amount ?? base.amount}P{" "}
            {({ hit: "적중", miss: "미적중" })[bet.status ?? (wager.group_base ? null : wager.status)]}
          </span>)
          : !wager.hz_assist_wait && "HZ 대기"}
        {Object.entries(wager.hz_assist_wait ?? {}).map(([name, as]) =>
          <span key={name} style={{ display: "block" }}>{name} · {as} 대기</span>)}
      </Typography>}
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
