import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle } from "@mui/material";
import { GH_GAMES_API } from "@/constants/api-url";
import hzTitle from "@/assets/hz-title.png";
import GhStrategyRounds, { RoundGuide } from "./GhStrategyRounds";
import useGhStrategySettings from "./useGhStrategySettings";

const endpoint = GH_GAMES_API.HZ_SETTINGS;
const assists = ["AS1", "AS2", "AS3"];
const patterns = ["초초황황초 → 초", "초황초황 → 초", "초초초황황황 → 초", "초초초초황황황 → 황",
  "초초초황초초초황 → 초", "초초초초황초초초 → 초", "초초초황황초초초 → 황"];

const strategies = ["1HZ", "23HZ", "1HZ 23HZ"];
const row = { display: "flex", alignItems: "center", gap: "4px" };

function HzFields({ name, value, onChange, disabled }) {
  const enabled = value.enabled ?? true;
  const set = (key, next) => onChange({ ...value, [key]: next });
  function field(key, label, index) {
    const title = name + " " + label;
    return <Box component="label" key={title} sx={{
      ...row, justifyContent: "space-between", color: "#14191f",
      fontWeight: index == null ? 700 : 500,
    }}>
      {label}
      <Box component="input" type="number" aria-label={title} disabled={disabled}
        inputMode="decimal" step={0.1}
        value={(index == null ? value[key] : value[key]?.[index]) ?? ""}
        onChange={event => {
          if (index == null) return set(key, event.target.value);
          const amounts = [...(value[key] || [])];
          amounts[index] = event.target.value;
          set(key, amounts);
        }}
        sx={{ width: 54, height: 27, boxSizing: "border-box",
          textAlign: "right", px: 0.5, color: "inherit", backgroundColor: disabled ? "#f2f4f6" : "#fff",
          font: "inherit", border: "1px solid", borderColor: "#9ba3ad",
          borderRadius: "2px", "&::-webkit-inner-spin-button": { appearance: "none" } }} />
    </Box>;
  }
  function check(key, label) {
    return <Box component="label" sx={{ ...row, cursor: disabled ? "default" : "pointer" }}>
      <input type="checkbox" aria-label={name + " " + label} style={{ margin: 0 }}
        disabled={disabled} checked={!!value[key]} onChange={event => set(key, event.target.checked)} />
      {label}
    </Box>;
  }
  function count(key, label) {
    return <select aria-label={name + " " + label} disabled={disabled} value={value[key] ?? ""}
      style={{ width: 40, height: 24 }} onChange={event => set(key, event.target.value)}>
      <option value=""></option>
      {Array.from({ length: 9 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
    </select>;
  }
  const stack = { display: "grid", gridAutoRows: "minmax(27px, auto)", rowGap: 1, alignItems: "center" };
  return <Box component="section" aria-label={name} sx={{ fontSize: { xs: 12, sm: 13 }, colorScheme: "light" }}>
    <Box sx={{ ...row, justifyContent: "space-between", flexWrap: "wrap", pb: 1, mb: 1.5,
      borderBottom: "1px solid #a2a8af", color: "#145bd1", fontSize: 12 }}>
      <Box sx={{ ...row, gap: 1 }}>
        <Box component="h3" sx={{ m: 0, fontSize: 16, color: "#14191f" }}>{name}</Box>
        <Box component="button" type="button" aria-label={name + " 사용 여부"} aria-pressed={enabled}
          disabled={disabled} onClick={() => set("enabled", !enabled)}
          sx={{ border: 0, borderRadius: "4px", px: 1, py: 0.5, minWidth: 62,
            bgcolor: enabled ? "#ff360a" : "#707780", color: enabled ? "#111" : "#fff",
            cursor: disabled ? "default" : "pointer", fontSize: 12, fontWeight: 700 }}>
          {enabled ? "사용함" : "사용안함"}
        </Box>
      </Box>
      {check("halve_goal", "손실합계 발동시 목표획득 50% 줄이기")}
    </Box>
    <GhStrategyRounds name={name} value={value} onChange={set} disabled={disabled} />
    <Box sx={{ ...stack, whiteSpace: "nowrap" }}>
      <Box sx={{ ...row, gap: 2 }}>
        {field("goal", "목표획득")}
        {field("loss_limit", "손실합계")}
      </Box>
      <Box sx={{ ...row, gap: 1, flexWrap: "wrap" }}>
        <strong>배팅설정</strong>
        <Box sx={{ color: "#b42220" }}>
          {check("stop_after_two_assists", "AS 2회 발생 시 1단계 복귀하면 종료")}
        </Box>
      </Box>
      {Array.from({ length: 9 }, (_, i) => <Box key={i} sx={{ ...row, gap: 1, flexWrap: "wrap" }}>
        <Box sx={{ width: 96 }}>{field("amounts", (i + 1) + "단계", i)}</Box>
        <Box sx={{ ...row, flex: 1, justifyContent: "space-between", color: "#145bd1", fontSize: 12 }}>
          미적 시
          {assists.map(as => <label key={as} style={{ ...row, gap: 1 }}>
            <input type="checkbox" disabled={disabled} style={{ margin: 0 }}
              aria-label={name + " " + (i + 1) + "단계 " + as}
              checked={value.assists?.[i] === as} onChange={event => {
                const next = [...(value.assists || [])];
                next[i] = event.target.checked ? as : null;
                onChange({ ...value, assists: next, assist_version: 2 });
              }} />{as}
          </label>)}
        </Box>
      </Box>)}
    </Box>
    <Box sx={{ ...row, flexWrap: "wrap", mt: 1.5, color: "#ae2924", fontSize: 12 }}>
      {check("wait_enabled", "손실합계 미사용시")}
      {count("wait_losses", "미적 횟수")} 미적이면 대기후 {count("wait_wins", "연승 횟수")} 승후 진행
    </Box>
  </Box>;
}

export default function GhHzSettings({ blocked }) {
  const { open, setOpen, saved, draft, setDraft, locked, loading, saving, error, persist } =
    useGhStrategySettings(endpoint, blocked);
  const configured = strategies.some(name => saved[name] && saved[name].enabled !== false);
  return <>
    <Box component="button" type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}
      title={configured ? "HZ 사용함" : "HZ 사용안함"}
      data-enabled={configured}>
      <img src={hzTitle} alt="六十點 (HZ)" />
    </Box>
    <Dialog open={open} onClose={() => persist(false)} aria-labelledby="hz-title" maxWidth="xl" fullWidth
      PaperProps={{ sx: { bgcolor: "#fff", color: "#14191f", backgroundImage: "none",
        maxWidth: 1390, m: { xs: 1, sm: 3 }, width: "calc(100% - 16px)" } }}>
      <DialogTitle id="hz-title" sx={{ fontSize: 18, fontWeight: 700, pb: 1, px: { xs: 1.5, sm: 3 } }}>
        1HZ · 23HZ
        <Box component="span" sx={{ display: { xs: "block", sm: "inline" }, ml: { sm: 2 }, fontSize: 13, color: "#b42220" }}>
          TN999 반대픽 · 1HZ는 1연승 직후, 23HZ는 2·3연승 직후
        </Box>
      </DialogTitle>
      <DialogContent sx={{ px: { xs: 1.5, sm: 3 } }}>
        {error && <Alert severity="error">{error}</Alert>}
        {locked && !loading && !error && <Alert severity="info">게임 중에는 설정을 변경할 수 없습니다.</Alert>}
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 370px), 1fr))",
          gap: 2, mt: 1, overflowX: "auto" }}>
          {strategies.map(name => <HzFields key={name} name={name} value={draft[name] || { enabled: false }}
            disabled={locked || loading || saving} onChange={value => setDraft({ ...draft, [name]: value })} />)}
        </Box>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 410px), 1fr))",
          gap: 2, mt: 2, borderTop: "1px solid #ddd", pt: 1.5, fontSize: 13, lineHeight: 1.9 }}>
          <Box sx={{ color: "#145bd1" }}>
            <strong>미적중 후 어시스트 · 단계별 하나 선택</strong>
            <div>AS1&emsp;새 점과 같은 색으로 픽 (초록점 → 초록점픽, 황점 → 황점픽)</div>
            <div>AS2&emsp;그림·알패턴과 지정·대칭 패턴을 함께 판정</div>
            <div style={{ paddingLeft: 42 }}>한쪽만 픽하거나 양쪽이 같으면 해당 색으로 진입하고, 서로 다르거나 둘 다 픽이 없으면 대기합니다.</div>
            <div style={{ paddingLeft: 42 }}>4볼 이상 최장 그림패턴(같은 색 순서)의 다음 색 중 다수 선택</div>
            <div style={{ paddingLeft: 42 }}>일치가 없거나 동률이면 알패턴(반전)의 다음 색을 뒤집어 비교합니다. 우세한 색이 없으면 그림·알패턴은 픽이 없습니다.</div>
            <div>AS3&emsp;한 줄에서 초록점 3개가 완성되면 한 번만 황점픽</div>
          </Box>
          <Box sx={{ color: "#71419c" }}>
            <strong>AS2 지정 패턴 · 1~7번은 줄 첫 공부터 비교하고 완성 즉시 판정 (반전 패턴은 픽도 반전)</strong>
            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))" }}>
              {patterns.map((pattern, i) => <div key={pattern}>{i + 1}. {Array.from(pattern, (c, j) =>
                <span key={j} style={{ color: c === "초" ? "#00833a" : c === "황" ? "#b65c00" : "inherit" }}>{c}</span>)}</div>)}
            </Box>
            10. 데칼(D) 대칭 3볼 이상&emsp;11. 그림자(G) 대칭 3볼 이상
            <div>10·11번은 마지막 줄이 꺾이지 않아도 대칭이 맞으면 바로 판정합니다.</div>
          </Box>
        </Box>
        <Box sx={{ fontSize: 12, mt: 2, color: "#505965", lineHeight: 1.7 }}>
          AS1은 미적중 후 새 점을 기다립니다. AS2·AS3은 현재 슈의 이전 TN999 발동 기록도 포함합니다.
          <br />하단 대기가 있으면 대기 종료 후부터 어시스트 조건을 확인합니다.
          <br />미적중한 단계에 다른 AS가 지정되어 있으면 변경하고, 미지정이면 사용 중인 AS를 유지합니다.
          <br />AS 진입 횟수는 슈마다 전략별로 집계합니다. 1단계 복귀 전에는 AS가 바뀌어도 한 번으로 셉니다.
          <br />어시스트 중에는 1HZ·23HZ 연승 조건을 적용하지 않고 선택한 AS 조건만 확인합니다.
          <br />조건을 충족하면 다음 발동에 다음 단계 금액으로 배팅합니다. 적중하면 1단계로 돌아가며 마지막 단계에서 미적중하면 해당 전략을 종료합니다.
          <RoundGuide />
          목표획득은 전략별 슈 누적 순이익 기준이며 0P이면 제한이 없습니다. 손실합계 초과 시 체크한 경우에만 목표를 한 번 절반으로 줄이고 단계는 유지합니다.
          <br />손실합계를 비워 두면 하단 대기를 사용할 수 있습니다. 금액은 0.1P 단위이며 오토에서만 배율을 적용합니다.
        </Box>
      </DialogContent>
      <DialogActions sx={{ borderTop: "1px solid #ddd", px: 2 }}>
        <Button disabled={locked || loading || saving} onClick={() => persist(true)}
          title="HZ 전체 초기화" sx={{ color: "#bf2525", mr: "auto" }}>삭제</Button>
        <Box sx={{ color: "#555", fontSize: 12 }}>{saving ? "저장 중…" : !locked && "닫으면 자동 저장됩니다."}</Box>
        <Button disabled={saving} onClick={() => persist(false)} sx={{ color: "#143f70", fontWeight: 700 }}>닫기</Button>
      </DialogActions>
    </Dialog>
  </>;
}
