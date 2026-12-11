import { Box } from "@mui/material";

const windows = [[5, 10], [11, 20], [21, 30], [31, 40], [41, 50], [51, 60]];
const closeFields = [
  ["auto_goal_amount", "전체 목표금액 (P)", 0.1],
  ["auto_loss_stop_amount", "전체 손실종료조건", 0.1],
  ["auto_start_round", "시작회차", 1],
  ["auto_close_round", "마감회차", 1],
  ["auto_end_round", "미달 마감 회차", 1],
];
const inputSx = { width: "4.5ch", color: "#fff", background: "#000", border: "1px solid #555", font: "inherit", px: 0.4 };

export function readGhFrontOptions(config) {
  const segment = config?.gh_segment_pause;
  return {
    segment_pause: {
      opening_two_losses: segment?.opening_two_losses === true,
      rules: windows.map((_, index) => ({
        enabled: segment?.rules?.[index]?.enabled === true,
        threshold: Number(segment?.rules?.[index]?.threshold) || 0,
      })),
    },
    auto_goal_amount: Number(config?.auto_goal_amount) || 0,
    auto_loss_stop_amount: Number(config?.auto_loss_stop_amount) || 0,
    auto_start_round: Number(config?.auto_start_round) || 0,
    auto_close_round: Number(config?.auto_close_round) || 0,
    auto_end_round: Number(config?.auto_end_round) || 0,
  };
}

export function GhSegmentOptions({ options, hold, disabled, onChange, sharedControls }) {
  const { segment_pause: { rules, opening_two_losses } } = options;
  const updateRule = (index, patch) => onChange({ segment_pause: {
    opening_two_losses, rules: rules.map((rule, position) => position === index ? { ...rule, ...patch } : rule),
  } });
  return <Box sx={{ mb: 1.25, fontSize: 12 }}>
    {sharedControls}
    <Box aria-label="구간별 배팅쉬기 설정" sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(3, minmax(0, 1fr))" }, rowGap: 0.7, columnGap: 1, mt: 0.75 }}>
      {windows.map(([start, end], index) => <Box key={start} sx={{ display: "flex", alignItems: "center", gap: 0.4, whiteSpace: "nowrap" }}>
        <Box component="label" sx={{ display: "inline-flex", alignItems: "center" }}>
          <input type="checkbox" checked={rules[index].enabled} disabled={disabled} aria-label={`${index + 1}구간 승률 조건 사용`}
            onChange={(event) => updateRule(index, { enabled: event.target.checked })} />
          {index + 1}구간({start}~{end}) 승률
        </Box>
        <Box component="input" type="number" min={0} max={100} step="any" value={rules[index].threshold} disabled={disabled}
          aria-label={`${index + 1}구간 승률 기준`} onChange={(event) => updateRule(index, { threshold: Number(event.target.value) })} sx={inputSx} />
        <span>% 미만이면 {index + 2}구간 배팅쉬기</span>
      </Box>)}
      <Box component="label" sx={{ display: "flex", alignItems: "center" }}>
        <input type="checkbox" checked={opening_two_losses} disabled={disabled}
          onChange={(event) => onChange({ segment_pause: { opening_two_losses: event.target.checked, rules } })} />
        1구간(1~10) 게임 시작 2연패면 배팅쉬기
      </Box>
    </Box>
    {hold && <Box role="status" sx={{ color: "#ffcf75", mt: 0.65 }}>
      {hold.from_round}~{hold.until_round}회 {hold.reason === "preparation" ? "준비 대기" : "배팅쉬기 · RE 승패 집계"}
      {hold.reason === "low_win_rate" && ` · ${hold.source_start}~${hold.source_end}회 ${hold.scored}전 ${hold.wins}승 (기준 ${hold.threshold}%)`}
      {hold.reason === "opening_two_losses" && " · 5·6회 연패"}
    </Box>}
  </Box>;
}

export function GhCurrentBetConditions({ config, roundState }) {
  const options = {
    auto_goal_amount: roundState?.overall_stop?.configured_target,
    auto_loss_stop_amount: roundState?.overall_stop?.configured_loss_limit,
    auto_start_round: roundState?.auto_start_round,
    ...config,
  };
  return <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 1.5, px: 1, py: 0.7,
    border: "1px solid rgba(255,193,7,.3)", borderRadius: 1, fontSize: 12 }}>
    <strong>현재 게임 배팅조건</strong>
    {closeFields.map(([key, label]) => {
      const amount = options[key];
      const value = amount == null ? "—" : Number(amount) ? (key === "auto_loss_stop_amount" ? `−${amount}` : amount)
        : key === "auto_start_round" ? "기본값 · 5회부터" : "사용안함";
      return <span key={key}>{label} {value}</span>;
    })}
  </Box>;
}

export function GhClosingOptions({ options, disabled, onChange }) {
  return <Box aria-label="전체 시작 및 마감 조건" sx={{ overflowX: "auto", mt: 0.75 }}>
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: 1,
      alignItems: "center", border: "1px solid #555", px: 1, py: 0.75, fontSize: 12 }}>
      {closeFields.map(([key, label, step]) => <Box component="label" key={key} sx={{ display: "flex", alignItems: "center", gap: 1, whiteSpace: "nowrap" }}>
        <span>{label}</span>
        {key === "auto_loss_stop_amount" && <span>−</span>}
        <Box component="input" type="number" min={0} step={step} value={options[key]} disabled={disabled} aria-label={label}
          onChange={(event) => onChange({ [key]: Number(event.target.value) })}
          sx={{ ...inputSx, minWidth: "6ch", width: 140, maxWidth: "42%", borderRadius: "4px", background: "#16213e", borderColor: "#2a3a5a", py: 0.3 }} />
        {!options[key] && <Box component="span" sx={{ color: "#aaa" }}>{key === "auto_start_round" ? "(기본값 · 5회부터)" : "(사용안함)"}</Box>}
      </Box>)}
    </Box>
  </Box>;
}
