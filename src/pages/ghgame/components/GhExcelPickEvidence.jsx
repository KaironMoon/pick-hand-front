import { Box, Typography } from "@mui/material";

const sixWaitReason = {
  preparation: "기준 결과를 모으는 첫 6판",
  block_hit: "이 구간에서 이미 적중해 다음 구간까지 대기",
  reference_tie: "기준 회차가 타이라 배팅 대기",
};

const sixResults = { hit: "적중", miss: "미적중", tie: "타이" };
const strategyNames = { D: "D · 데칼", G: "G · 그림자", T: "T · 패턴", J: "J" };

export function GhSixOneEvidence({ evidence }) {
  if (!evidence) return null;
  const { shoe_round: round, reference_round: reference, reference_result: referenceResult, pick, actual, result, reason, block_result: blockResult } = evidence;
  return <Box>
    <Typography variant="subtitle1" fontWeight={700}>61 계산 근거</Typography>
    <Typography variant="body2">
      육매 {round}회차{evidence.skipped_tie_round && ` · 왼쪽 ${evidence.skipped_tie_round}회차 (T)`}{reference ? ` · 기준 ${reference}회차 (${referenceResult})` : ""}
    </Typography>
    <Typography variant="body2">{pick ? `반대 픽 ${pick}` : sixWaitReason[reason]}</Typography>
    {actual && <Typography variant="body2">실제 결과 {actual}{result ? ` · ${sixResults[result]}` : ""}</Typography>}
    {blockResult && <Typography variant="body2">구간 결과 · {blockResult === "hit" ? "성공" : "실패"}</Typography>}
  </Box>;
}

export function GhTn999Evidence({ calculation, nextRound }) {
  if (!calculation) return null;
  const { selected, pick, evidence, ties } = calculation;
  return <Box>
    <Typography variant="subtitle1" fontWeight={700}>TN999 픽 성립 근거</Typography>
    <Typography variant="body2">
      {selected ? `${strategyNames[selected]} · ${nextRound}회차 계산 픽 ${pick}` : "다음 픽 대기"}
    </Typography>
    {evidence?.axes?.map(([start, end], index) => <Typography key={start} variant="body2">
      {evidence.axes.length > 1 ? `축 ${index + 1}` : "축"} · {start === end ? `${start}회차` : `${start}~${end}회차`}
    </Typography>)}
    {evidence?.matched_after_axis !== undefined && (
      <Typography variant="body2">축 뒤 {evidence.matched_after_axis}개 일치</Typography>
    )}
    {evidence?.kind === "alternating" && <Typography variant="body2">퐁당퐁당 · {evidence.pattern}</Typography>}
    {evidence?.pattern && evidence.kind !== "alternating" && (
      <Typography variant="body2">
        {evidence.pattern} · {evidence.reverse ? "반전 패턴" : "같은 패턴"} · P {evidence.p_count}회 / B {evidence.b_count}회
      </Typography>
    )}
    {evidence?.previous_result && (
      <Typography variant="body2">직전 결과 {evidence.previous_result} · {evidence.mode === "line" ? "줄 모드" : "번갈아 가는 모드"}</Typography>
    )}
    {ties?.length > 0 && <Typography variant="body2" color="text.secondary">동률로 대기 · {ties.join(" · ")}</Typography>}
  </Box>;
}
