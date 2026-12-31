import { Box } from "@mui/material";

const fields = [
  ["start_round", "시작", "이 회차부터 배팅합니다. 이전 회차는 기록만 계산합니다."],
  ["close_round", "마감", "이 회차의 결과까지 반영합니다. 미처리 회차를 지정하면 2단계 이상인 스택만 연장합니다."],
  ["end_round", "미처리", "연장 중 1단계로 복귀하면 종료합니다. 복귀하지 못해도 이 회차 결과까지 반영하고 종료합니다."],
];
const rounds = Array.from({ length: 81 }, (_, i) => <option key={i} value={i}>{i}회</option>);

export function RoundGuide() {
  return <div>타이를 제외하고 회차를 셉니다. 0회는 별도 설정 없이 전체 조건을 따릅니다.
    마감과 미처리를 모두 지정하면 마감 후 2단계 이상인 스택만 1단계 복귀 또는 미처리 회차까지 진행합니다.
    하나만 지정하면 해당 회차까지 진행합니다.</div>;
}

export default function GhStrategyRounds({ name, value, onChange, disabled }) {
  return <Box role="group" aria-label={name + " 회차 설정"} sx={{
    display: "flex", flexWrap: "wrap", gap: "4px 7px", my: 1, fontSize: 12, color: "#253955",
    "&& label": { display: "inline-flex", alignItems: "center", gap: "3px", m: 0, whiteSpace: "nowrap" },
    "&& select": { width: 52, height: 25, font: "inherit", color: "inherit", border: "1px solid #9ba9bb",
      bgcolor: "#eff3f8", borderRadius: "3px", textAlign: "center", cursor: "pointer" },
    "&& select:disabled": { cursor: "default", opacity: 0.65 },
  }}>
    {fields.map(([key, label, help]) => <label key={key} title={help}>
      {label}
      <select aria-label={name + " " + label + " 회차"} disabled={disabled} value={value[key] ?? 0}
        onChange={event => onChange(key, Number(event.target.value))}>{rounds}</select>
    </label>)}
  </Box>;
}
