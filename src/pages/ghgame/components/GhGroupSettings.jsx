import { Alert, Box, Button, Dialog, DialogActions, DialogContent } from "@mui/material";
import { GH_GAMES_API } from "@/constants/api-url";
import sixTitle from "@/assets/six-title.png";
import tenTitle from "@/assets/ten-title.png";
import GhStrategyRounds, { RoundGuide } from "./GhStrategyRounds";
import useGhStrategySettings from "./useGhStrategySettings";
import styles from "./GhGroupSettings.module.css";

const methods = [
  { id: "occurrence", name: "발생 개수 및 연패", count: 6 },
  { id: "rate", name: "전체 승률", count: 4 },
  { id: "line", name: "그래프 라인 우세", count: 4 },
  { id: "streak", name: "초선 및 연패", count: 2 },
  { id: "rank", name: "승률 순위 지정", count: 10 },
].map((method, index, all) => ({
  ...method,
  offset: all.slice(0, index).reduce((total, item) => total + item.count, 0),
}));
const plans = ["A", "B", "C", "D"];
const ballCounts = { 6: [2, 3, 4, 5, 6, 7, 8, 9, 10], 10: [2, 3, 4, 5, 6] };
const steps = Array.from({ length: 9 }, (_, i) => i + 1);
const rates = Array.from({ length: 101 }, (_, i) => i);
const colors = ["H", "M"];
const dot = value => value === "H" ? "초록점" : "황점";

function Amount({ label, value, onChange }) {
  return <input aria-label={label} type="number" min="0.1" step="0.1" inputMode="decimal"
    value={value ?? ""} onChange={event => onChange(event.target.value)} />;
}

function Amounts({ amounts, update }) {
  function change(plan, step, value) {
    const next = [...amounts[plan]];
    next[step - 1] = value;
    update("plans", { ...amounts, [plan]: next });
  }
  return <section className={styles.amounts} aria-label="공통 배팅금액">
    <h3>배팅금액 <small>단위 P</small></h3>
    <div className={styles.amountRow}><span>단계</span>{plans.map(plan => <b key={plan} data-plan={plan}>{plan}</b>)}</div>
    {steps.map(step => <div key={step} className={styles.amountRow}>
      <span>{step}단계</span>
      {plans.map(plan => <Amount key={plan} label={plan + " " + step + "단계 금액"}
        value={amounts[plan][step - 1]} onChange={value => change(plan, step, value)} />)}
    </div>)}
  </section>;
}

function Conditions({ method, rule, board, prefix, change }) {
  const numbers = Array.from({ length: board }, (_, i) => i + 1);
  const select = (key, label, values, format = String) =>
    <select aria-label={prefix + " " + label} value={rule[key] ?? ""}
      onChange={event => change(key, values[event.target.selectedIndex])}>
      {values.map(value => <option key={String(value)} value={value ?? ""}>{format(value)}</option>)}
    </select>;
  const pick = select("pick", "배팅 방향", colors, dot);
  const losses = select("losses", "연패 기준", [null, ...numbers], n => n ? n + "연패" : "전환 없음");
  const percent = n => n === null ? "%" : n + "%";
  switch (method.id) {
    case "occurrence":
      return <>
        {select("color", "발생 색상", colors, dot)} 발생
        {select("count", "발생 개수", numbers, n => n + "개")}일 때 {pick}
        <span className={styles.divider}>{losses}</span>
        {select("second_color", "연패 후 발생 색상", colors, dot)} 발생
        {select("second_count", "연패 후 발생 개수", numbers, n => n + "개")}일 때
        {select("second_pick", "연패 후 배팅 방향", colors, dot)}
      </>;
    case "rate":
      return <>전체 승률 {select("low", "이상 승률", [null, ...rates], percent)} 이상
        {select("high", "이하 승률", [null, ...rates], percent)} 이하일 때 {pick} 진입 후 1단계 복귀까지</>;
    case "line":
      return <>그래프 라인 {select("first", "시작 라인", numbers)}부터 {select("last", "끝 라인", numbers)}까지
        초록점/황점 발동 집계 {select("majority", "우세 방향", [true, false], v => v ? "우세" : "열세")} 진입 후 적중 시 종료</>;
    case "rank":
      return <>1~{board}번 중 볼 {select("balls", "볼 발동 개수", ballCounts[board], n => n + "개")} 발동 시 승률
        {rule.ranks.map((rank, index) => <select key={index} aria-label={prefix + " 순위 " + (index + 1)}
          value={rank ?? ""} onChange={event => change("ranks", rule.ranks.map((r, i) =>
            i === index ? Number(event.target.value) || null : r))}>
          <option value="">없음</option>
          {numbers.map(n => <option key={n} value={n} disabled={n !== rank && rule.ranks.includes(n)}>{n}등</option>)}
        </select>)}에만 {pick} 배팅
        <span className={styles.divider}>{losses}</span>
        {rule.losses != null && <>시 {select("second_pick", "연패 후 배팅 방향", colors, dot)} 배팅 (적중 시 처음 색으로 복귀)</>}
      </>;
    case "streak":
      return <>그래프 {select("color", "기준 색상", colors, dot)} {select("count", "연속 개수", numbers)}개일 때 {pick} 배팅
        <span className={styles.divider}>{losses} 줄 변경 시</span>
        {select("second_color", "연패 후 발생 색상", colors, dot)} 1개 발생 시
        {select("second_pick", "연패 후 배팅 방향", colors, dot)} 1회</>;
  }
}

function MethodRows({ method, board, label, rows, update }) {
  return <section aria-label={method.name} className={styles.rows}>
    <h3>{method.name}</h3>
    <div className={styles.header}><span>설정</span><span>획득목표</span><span>배팅설정</span><span>배팅 조건</span></div>
    {Array.from({ length: method.count }, (_, i) => {
      const row = i + 1;
      const id = method.offset + row;
      const prefix = label + "-" + id;
      const rule = rows[id];
      const change = (key, value) => update("rows", { ...rows, [id]: { ...rule, [key]: value } });
      return <div key={row} className={styles.row} role="group" aria-label={prefix}>
        <strong>{prefix}</strong>
        <Amount label={prefix + " 획득목표"} value={rule.goal} onChange={value => change("goal", value)} />
        <div className={styles.choice}>
          {plans.map(plan => <label key={plan} data-plan={plan}>
            <input type="checkbox" checked={rule.plan === plan}
              onChange={event => change("plan", event.target.checked ? plan : "")} value={plan} aria-label={prefix + " " + plan} />
            <span>{plan}</span>
          </label>)}
        </div>
        <div className={styles.conditions}>
          <Conditions method={method} rule={rule} change={change} board={board} prefix={prefix} />
        </div>
      </div>;
    })}
  </section>;
}

export default function GhGroupSettings({ label, blocked, autoZ }) {
  const board = label === "6A" ? 6 : 10;
  const { open, setOpen, saved, draft, setDraft, locked, loading, saving, persist, error } =
    useGhStrategySettings(GH_GAMES_API.GROUP_SETTINGS(board), blocked);
  const settings = draft[label] ?? {};
  const update = (key, value) => setDraft(current => ({
    ...current, [label]: { ...current[label], [key]: value },
  }));
  const close = () => persist(false);
  const disabled = locked || saving;
  return <>
    <Box component="button" type="button" aria-haspopup="dialog"
      title={autoZ ? board + "매차트 자동Z 사용 중 · 수동 테스트 금액 설정" : label + " 설정"}
      onClick={() => setOpen(true)}
      data-enabled={saved[label]?.enabled}>
      <img src={board === 6 ? sixTitle : tenTitle} alt={board === 6 ? "六枚慶國點 (6A)" : "十枚慶國點 (10A)"} />
    </Box>
    <Dialog open={open} onClose={close} maxWidth="xl" fullWidth
      PaperProps={{ "aria-label": label + " 설정", sx: {
        bgcolor: "#fff", color: "#14191f", backgroundImage: "none", maxWidth: 1360,
        m: { xs: 1, sm: 3 }, width: "calc(100% - 16px)",
      } }}>
      <DialogContent sx={{ px: { xs: 1.5, sm: 3 } }}>
        {autoZ && <Alert severity="info">자동Z 사용 중에는 오토플레이를 시작할 수 없습니다.</Alert>}
        {locked && !loading && !error && <Alert severity="info">게임 중에는 설정을 변경할 수 없습니다.</Alert>}
        {loading ? "불러오는 중…" : settings.rows && <div className={styles.panel}>
          <div className={styles.heading}>
            <h2><img src={board === 6 ? sixTitle : tenTitle} alt="" />{label} 오토 설정</h2>
            <span>{board}매 전체 그래프 기준</span>
            <button type="button" disabled={disabled} aria-pressed={!!settings.enabled}
              onClick={() => update("enabled", !settings.enabled)}>
              {settings.enabled ? "사용함" : "사용안함"}
            </button>
          </div>
          <GhStrategyRounds name={label} value={settings} onChange={update} disabled={disabled} />
          <div className={styles.layout}>
            <fieldset disabled={disabled}><Amounts amounts={settings.plans} update={update} /></fieldset>
            <fieldset disabled={disabled}>
              {methods.map(method => <MethodRows key={method.id} label={label} board={board} method={method} rows={settings.rows} update={update} />)}
            </fieldset>
          </div>
          <Box sx={{ fontSize: 12, mt: 2, color: "#505965" }}><RoundGuide /></Box>
        </div>}
      </DialogContent>
      {error && <Alert severity="error">{error}</Alert>}
      <DialogActions sx={{ borderTop: "1px solid #ddd", px: 2 }}>
        <Box sx={{ color: "#505965", fontSize: 12, mr: "auto" }}>{saving ? "저장 중…" : !locked && "닫으면 자동 저장됩니다."}</Box>
        {error && !locked && <Button disabled={saving} onClick={() => setOpen(false)}>변경 취소</Button>}
        <Button disabled={saving} onClick={close} sx={{ color: "#143f70", fontWeight: 700 }}>닫기</Button>
      </DialogActions>
    </Dialog>
  </>;
}
