import { memo, useEffect, useRef, useState } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Tooltip } from "@mui/material";
import apiCaller from "@/services/api-caller";
import patternGuide from "@/assets/geumgang-patterns.png";
import title from "@/assets/geumgang-title.png";
import { GH_GAMES_API } from "@/constants/api-url";
import GhStrategyRounds, { RoundGuide } from "./GhStrategyRounds";
import useGhStrategySettings from "./useGhStrategySettings";
import "./geumgang.css";

const modes = [
  ["single_rate", "연속발동 없음", "승률우선"],
  ["continuous_rate", "연속발동 있음", "승률우선"],
  ["single_streak", "연속발동 없음", "연승우선"],
  ["continuous_streak", "연속발동 있음", "연승우선"],
];
const priorities = [
  ["dg_first", "연승 관계없이 DG 발동우선",
    "하단 연승우선 선택 시 1~4번 모두에 적용합니다. DG가 발동하면 다른 패턴의 연승 횟수가 더 많아도 DG를 우선합니다."],
  ["streak_first", "연승우선",
    "메인 금강석과 1~4번에서 현재 발동한 D·G·T·BL·DG 중 연속 히트 수가 가장 많은 패턴을 우선합니다. 미발동 회차에는 연승 기록을 유지합니다. 상단의 TN999 기준픽 선정 방식은 그대로 유지됩니다."],
  ["balls_first", "볼패턴수 우선",
    "여러 패턴이 발동했을 때 패턴을 이루는 볼 수를 우선 비교합니다. 연승 동률에만 적용하려면 아래 항목을 확인하세요."],
  ["same_streak", "연승 동률 시 볼패턴수 우선",
    "최다 연속 히트 수가 같고 픽 방향이 엇갈리면 볼 수가 많은 패턴을 우선합니다. T·BL은 현재 패턴의 볼만 셉니다. 볼 수도 같으면 파란색 우선순위를 따릅니다."],
  ["exclude_dg", "D 발동 중 DG 우선발동 제외",
    "D가 발동한 회차에는 즉시 DG 우선권을 해제하고, DG도 다른 패턴과 같은 기준으로 비교합니다."],
  ["use_special", "픽 발동 없을 시 특수패턴 사용",
    "일반 패턴에서 배팅픽이 나오지 않으면 아래 특수패턴 표에서 현재 기록과 일치하는 패턴의 픽을 찾습니다."],
  ["until_loss", "특수패턴 사용 시 첫 패까지 계속하기",
    "적중 후 매 회차 특수패턴을 먼저 검색합니다. 첫 미적중이나 일반 패턴 전환 시 우선 적용을 종료합니다."],
];

function tieOption(code, other) {
  return [code + "_" + other, code + "/" + other + " 동률 시 " + code,
    `${code}·${other} 두 패턴이 동률이면 ${code}의 픽을 우선합니다. 반대 항목은 자동 해제되며 순환하는 조합은 선택할 수 없습니다.`];
}

const defaults = [{ color: "Y", lines: 5, threshold: 2 }, { color: "G", lines: 3, threshold: 2 }];

function Count({ label, value, suffix, change }) {
  return <select aria-label={label} value={value} onChange={event => change(Number(event.target.value))}>
    {Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>{i + 1}{suffix}</option>)}
  </select>;
}

const colors = ["", "초", "황"];
const patternRows = 120;
const rowsPerTable = 20;
const tableStarts = Array.from({ length: patternRows / rowsPerTable }, (_, i) => 1 + i * rowsPerTable);
const patternColumns = 20;
const emptyRow = { cells: "", pick: "", reverse: true };

const assistRounds = Array.from({ length: 81 }, (_, i) => <option key={i} value={i}>{i}회차</option>);
const assistRates = Array.from({ length: 101 }, (_, i) => <option key={i} value={i}>{i}%</option>);

function ChartAssist({ name, value, onChange }) {
  const update = (key, val) => onChange({ ...value, [key]: val });
  return <div className="gg-assist" role="group" aria-label={name + " 어시"}>
    <div>
      <label><input type="checkbox" checked={!!value} aria-label={name + " 어시 사용"}
        onChange={event => onChange(event.target.checked
          ? { losses: 3, board: "6", round: 20, rate: 60 } : undefined)} />어시</label>
      {value && <>
        <select aria-label={name + " 어시 연패"} value={value.losses}
          onChange={event => update("losses", Number(event.target.value))}>
          {Array.from({ length: 9 }, (_, i) => <option key={i} value={i + 1}>{i + 1}연패</option>)}
        </select> 시
        <select aria-label={name + " 어시 검색 대상"} value={value.board}
          onChange={event => update("board", event.target.value)}>
          <option value="6">육매</option><option value="10">십매</option><option value="60">육십매</option>
        </select>
      </>}
    </div>
    {value && <>
      <div>전체 승률 검색 · 1등 배팅</div>
      <div>
        <select aria-label={name + " 어시 최소 회차"} value={value.round}
          onChange={event => update("round", Number(event.target.value))}>{assistRounds}</select> 이상
        <select aria-label={name + " 어시 최소 승률"} value={value.rate}
          onChange={event => update("rate", Number(event.target.value))}>{assistRates}</select> 이상
      </div>
    </>}
  </div>;
}

function BetGroup({ mode, number, label, group = {}, setDraft, wild, children }) {
  function change(patch) {
    setDraft(prev => ({ ...prev, [mode]: { ...prev[mode], ...patch } }));
  }

  const name = number ? `금강석${number}` : label;
  return <section aria-label={label}>
    <header>
      <h3 aria-label={number ? `금강석경국점 ${number}` : label}>
        {number ? <>金江石慶國點<span>{number}</span></> : label}
      </h3>
      <button type="button" aria-pressed={!!group.enabled} onClick={() => change({ enabled: !group.enabled })}>
        {group.enabled ? "사용함" : "사용안함"}
      </button>
      {wild && children}
    </header>
    {!wild && children}
    <div className="gg-goal">
      <b>배팅설정 (P)</b>
      <label>목표획득
        <input type="number" aria-label={name + " 목표획득"} min="0" step="0.1" inputMode="decimal"
          value={group.goal ?? ""} onChange={event => change({ goal: event.target.value })} />
      </label>
    </div>
    <GhStrategyRounds name={name} value={group} onChange={(key, value) => change({ [key]: value })} />
    <div className="gg-amounts">
      {Array.from({ length: 9 }, (_, j) => <label key={j}>{j + 1}단계
        <input type="number" step="0.1" inputMode="decimal" value={group.amounts?.[j] ?? ""}
          onChange={event => {
            const amounts = [...(group.amounts || [])];
            amounts[j] = event.target.value;
            change({ amounts });
          }} />
      </label>)}
    </div>
    <ChartAssist name={name} value={group.assist} onChange={assist => change({ assist })} />
  </section>;
}

function ColorCell({ label, value, update, onHold, wall, end }) {
  const timer = useRef(null);
  const held = useRef(false);
  const cancel = () => clearTimeout(timer.current);
  useEffect(() => () => clearTimeout(timer.current), []);

  function start(event) {
    if (!onHold || !event.isPrimary || event.button !== 0) return;
    const button = event.currentTarget;
    cancel();
    held.current = false;
    timer.current = setTimeout(() => {
      if (button.matches(":disabled")) return;
      held.current = true;
      onHold();
    }, 500);
  }

  return <td className={wall ? "gg-wall" : undefined} data-end={end || undefined}>
    <button type="button" data-color={value} aria-label={label + " " + (value || "빈칸")}
      aria-pressed={onHold ? !!end : undefined}
      onPointerDown={start} onPointerUp={cancel} onPointerLeave={cancel} onPointerCancel={cancel}
      onContextMenu={event => { if (onHold) event.preventDefault(); }}
      onClick={event => {
        if (held.current && event.detail !== 0) return;
        update(colors[(colors.indexOf(value) + 1) % colors.length]);
      }}>
      {value && <span className="gg-dot" data-color={value}>{value}</span>}
    </button>
  </td>;
}

function usePatternDuplicates(patterns, enabled) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!enabled || !patterns) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const { data } = await apiCaller.post(`${GH_GAMES_API.GEUMGANG_SETTINGS}/duplicates`, patterns);
        if (active) setResult({ patterns, duplicates: data.duplicates });
      } catch {
        if (active) setResult({ patterns, failed: true });
      }
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [patterns, enabled]);
  return result?.patterns === patterns ? result : null;
}

const PatternRow = memo(function PatternRow({
  number, row = emptyRow, setDraft, requestEdit, duplicates, highlight, setHovered,
}) {
  function change(key, value) {
    setDraft(prev => ({ ...prev, patterns: { ...prev.patterns, [number]: { ...row, [key]: value } } }));
  }
  const description = duplicates ? duplicates.join("·") + "번과 중복" : undefined;
  return <tr className={highlight ? "gg-pulse" : undefined}>
    <th scope="row" className={duplicates ? "gg-duplicate" : undefined} title={description}
      onPointerEnter={() => setHovered(number)} onPointerLeave={() => setHovered(null)}
      onPointerCancel={() => setHovered(null)}>
      <button type="button" aria-haspopup="dialog" aria-label={number + "번 특수패턴 편집"}
        aria-description={description}
        onFocus={event => { if (event.target.matches(":focus-visible")) setHovered(number); }}
        onBlur={() => setHovered(null)}
        onClick={() => { setHovered(null); requestEdit(number); }}>{number}</button>
    </th>
    {Array.from({ length: patternColumns }, (_, i) => <ColorCell key={i} label={number + "번 " + (i + 1) + "칸"}
      wall={i < row.wall_end} end={row.wall_end === i + 1}
      onHold={() => change("wall_end", i < row.wall_end ? 0 : i + 1)}
      value={row.cells[i]?.trim() || ""} update={value => {
        const cells = row.cells.padEnd(patternColumns).split("");
        cells[i] = value || " ";
        change("cells", cells.join("").trimEnd());
      }} />)}
    <ColorCell label={number + "번 픽"} value={row.pick} update={value => change("pick", value)} />
    <td><button type="button" aria-label={number + "번 반전"} aria-pressed={row.reverse}
      onClick={() => change("reverse", !row.reverse)}><span>{row.reverse ? "반" : "해제"}</span></button></td>
  </tr>;
});

export default function GhGeumgangSettings({ blocked, replay = null }) {
  const { open, setOpen, draft, setDraft, locked, loading, saving, error, persist } =
    useGhStrategySettings(GH_GAMES_API.GEUMGANG_SETTINGS, blocked, replay);
  const [expanded, setExpanded] = useState(false);
  const [rowNumber, setRowNumber] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editError, setEditError] = useState("");
  const [hovered, setHovered] = useState(null);
  const result = usePatternDuplicates(draft.patterns, open && expanded && !loading && !replay);
  const related = result?.duplicates?.[hovered];
  const selectedRow = draft.patterns?.[rowNumber] || emptyRow;
  const clearRow = !!(selectedRow.cells.trim() || selectedRow.pick || selectedRow.wall_end || !selectedRow.reverse);

  function cancelEdit() {
    if (editing) return;
    setRowNumber(null);
    setEditError("");
  }

  async function confirmEdit() {
    if (locked || loading || saving || editing || !rowNumber) return;
    setEditing(true);
    try {
      const action = clearRow ? "clear" : "shift";
      const { data } = await apiCaller.post(
        `${GH_GAMES_API.GEUMGANG_SETTINGS}/patterns/${rowNumber}/${action}`, draft.patterns || {},
      );
      setDraft(prev => ({ ...prev, patterns: data.patterns }));
      setRowNumber(null);
      setEditError("");
    } catch (err) {
      const detail = err.response?.data?.detail;
      setEditError(typeof detail === "string" ? detail : "패턴을 변경하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setEditing(false);
    }
  }

  useEffect(() => {
    if (!expanded || !open) setHovered(null);
  }, [expanded, open]);

  const toggleRef = useRef(null);
  useEffect(() => {
    if (expanded) toggleRef.current?.scrollIntoView({ block: "start" });
  }, [expanded]);

  const [changing, setChanging] = useState(false);
  const [warning, setWarning] = useState("");
  const conditions = draft.wild1?.conditions ?? defaults;
  function changeRule(index, patch) {
    setDraft(prev => ({ ...prev, wild1: { ...prev.wild1,
      conditions: conditions.map((rule, i) => index === i ? { ...rule, ...patch } : rule) } }));
  }
  async function toggle(key) {
    setChanging(true);
    setWarning("");
    try {
      const { data } = await apiCaller.post(GH_GAMES_API.GEUMGANG_SETTINGS + "/options/" + key, draft.options ?? {});
      setDraft(prev => ({ ...prev, options: data.options }));
    } catch (err) {
      setWarning(err.response?.data?.detail || "우선순위를 변경하지 못했습니다.");
    } finally {
      setChanging(false);
    }
  }
  function option([key, label, description]) {
    const disabled = (["same_streak", "dg_first", "exclude_dg"].includes(key) && !draft.options?.streak_first)
      || (key === "exclude_dg" && !draft.options?.dg_first);
    return <Tooltip key={key} describeChild arrow placement="top" disableInteractive title={
      <Box sx={{ fontSize: 13, lineHeight: 1.6, wordBreak: "keep-all", p: 0.5 }}>
        <strong>{label}</strong>
        <div>{description}</div>
      </Box>
    }>
      <label>
        <input type="checkbox" checked={!!draft.options?.[key]} aria-description={description}
          disabled={changing || disabled} onChange={() => toggle(key)} />
        {label}
      </label>
    </Tooltip>;
  }
  return <>
    <Box component="button" type="button" aria-haspopup="dialog" title="금강석 설정"
      onClick={() => { setWarning(""); setOpen(true); }} sx={{ cursor: "pointer", bgcolor: "#000", "&&": { p: 0, border: 0 } }}>
      <img src={title} alt="금강석" height="28" style={{ display: "block" }} />
    </Box>
    <Dialog open={open} onClose={() => !changing && persist(false)} aria-labelledby="geumgang-title" maxWidth="lg" fullWidth
      PaperProps={{ sx: { bgcolor: "#fff", color: "#14191f", backgroundImage: "none",
        m: 1, maxWidth: 1320, width: "calc(100% - 16px)" } }}>
      <DialogTitle id="geumgang-title" sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
        <img src={title} alt="금강석" width="196" />
        <Box component="span" sx={{ fontSize: 13, color: "#b42220" }}>사용함으로 설정한 항목은 전체 배팅액에 합산됩니다.</Box>
      </DialogTitle>
      <DialogContent dividers>

        {replay ? <Alert severity="info">
          리플레이 #{replay.gameId} · 저장된 설정만 표시합니다. 변경할 수 없습니다.
          {replay.minimum && ` · ${replay.minimum}볼패턴`}
        </Alert> : locked && !loading && !error && <Alert severity="info">게임 중에는 설정을 변경할 수 없습니다.</Alert>}
        {replay && !replay.settings ? <Alert severity="warning">이 게임에는 저장된 금강석 설정이 없습니다.</Alert>
          : loading ? "불러오는 중…" : <>
          <fieldset className="geumgang" disabled={locked || saving}>
            <div className="gg-modes">
              {modes.map(([key, trigger, priority], i) => (
                <BetGroup key={key} mode={key} number={i + 1} label={trigger + " " + priority}
                  group={draft[key]} setDraft={setDraft}>
                  <p>{trigger} · {priority}</p>
                </BetGroup>
              ))}
            </div>
            <div className="gg-lower">
              <div className="gg-options">
                <div>{priorities.map(option)}</div>
                {["T", "BL", "D", "G"].map(code => <div key={code}>
                  {["T", "BL", "D", "G", "DG"].filter(other => other !== code).map(other =>
                    option(tieOption(code, other)))}
                </div>)}
              </div>
              <div className="gg-wild">
                <BetGroup mode="wild1" label="와일드1" group={draft.wild1} setDraft={setDraft} wild>
                  <div className="gg-wild-conditions">
                    {conditions.map((rule, i) => (
                      <div key={i} className="gg-wild-condition">
                        <select aria-label={`와일드1-${i + 1} 색상`} value={rule.color}
                          onChange={event => changeRule(i, { color: event.target.value })}>
                          <option value="Y">황점</option><option value="G">초록점</option>
                        </select> 최근
                        <Count label={`와일드1-${i + 1} 검색 범위`} suffix="L" value={rule.lines}
                          change={lines => changeRule(i, { lines })} /> 검색
                        <Count label={`와일드1-${i + 1} 줄 길이`} suffix="줄" value={rule.threshold}
                          change={threshold => changeRule(i, { threshold })} />
                        {rule.color === "Y" ? "이하" : "이상"} <b>초록점 픽</b>
                      </div>
                    ))}
                  </div>
                </BetGroup>
                <BetGroup mode="wild2" label="와일드2" group={draft.wild2} setDraft={setDraft} wild>
                  <div className="gg-wild-condition" ><Count label="와일드2 연승" value={draft.wild2?.wins ?? 2} suffix="H"
                    change={wins => setDraft(prev => ({ ...prev, wild2: { ...prev.wild2, wins } }))} /> 후 메인 금강석 다음 발동픽에 배팅</div>
                </BetGroup>
              </div>
            </div>
            <div className="gg-modes">
              {["D", "G", "T", "BL"].map(code => (
                <BetGroup key={code} mode={"main_" + code} label={"경국점 " + code}
                  group={draft["main_" + code]} setDraft={setDraft}>
                  <p>메인 경국점 {code} 발동 시 배팅</p>
                </BetGroup>
              ))}
            </div>
          </fieldset>
          {!replay && <>
            <Box sx={{ fontSize: 12, color: "#45576a", lineHeight: 1.65 }}>
              <RoundGuide />
              <div>어시는 타이를 제외한 게임 회차와 번호별 실제 발동 승률을 기준으로 검색합니다.
                육매는 1~6번, 십매는 1~10번, 육십매는 두 판의 16개 번호를 비교합니다.</div>
              <div>처음 검색할 때 후보가 없으면 기본 배팅을 유지합니다. 1등을 정하면 해당 번호의 픽을 기다리고,
                미적중 시 재검색하며 적중 시 1단계 기본 조건으로 복귀합니다.</div>
              목표획득은 슈 누적 순이익 기준이며 0P 또는 빈칸이면 제한이 없습니다.
              <div>와일드1은 새 줄의 첫 공이 나오면 같은 색으로 완성된 이전 L줄을 확인합니다. 모두 조건을 만족하면 두 번째 공에 초록점으로 배팅합니다.
                황점 조건에서 미적중하면 세 번째 공에만 다음 단계 금액으로 초록점에 한 번 더 배팅합니다. 새 줄마다 조건을 다시 확인합니다.</div>
              <div>와일드1의 두 조건은 배팅설정을 공유하고 각 스택은 따로 진행합니다. 와일드2는 메인 금강석 최종픽이 설정한 횟수만큼 연속 적중하면 다음 발동픽 방향으로 배팅합니다.</div>
            </Box>
            <details style={{ fontSize: 13, padding: "8px 0" }}>
              <summary style={{ cursor: "pointer", color: "#143f70" }}>반복·반전 패턴 예시 1~18</summary>
              <img src={patternGuide} alt="금강석 시트의 반복·반전 예시" style={{ maxWidth: "100%", marginTop: 8 }} />
            </details>
          </>}
          <Button ref={toggleRef} variant="contained" sx={{ bgcolor: "#143f70", color: "#fff", mt: 1 }}
            aria-expanded={expanded} aria-controls={expanded ? "gg-patterns" : undefined}
            onClick={() => setExpanded(!expanded)}>
            특수패턴 {expanded ? "접기 ▲" : "펼치기 ▼"}
          </Button>
          {expanded && <fieldset id="gg-patterns" className="geumgang" disabled={locked || saving}>
            {!replay && <>
              <div className="gg-legend">
                <span>클릭 순서</span> 빈칸 → <span className="gg-dot" data-color="초">초</span> →
                <span className="gg-dot" data-color="황">황</span> → 빈칸
                <span>‘반’을 누르면 반전이 해제됩니다.</span>
              </div>
              <div className="gg-wall-guide">
                <strong>앞벽치기</strong>
                <div>반복 구간의 마지막 칸을 <b>0.5초</b> 길게 누르면 첫 칸부터 파란 테두리가 생깁니다.
                  테두리 안의 아무 칸이나 길게 누르면 해제되고, 바깥 칸을 길게 누르면 그 칸까지 구간이 늘어납니다.
                  <div>파란 구간은 한 번 이상 반복되고 나머지는 그대로 일치해야 합니다.
                    <span className="gg-wall-example"><b>초초황황</b>초 → <b>초초황황</b><b>초초황황</b>초</span>
                  </div>
                </div>
              </div>
              <p className="gg-row-guide">번호를 누르면 해당 행을 초기화합니다. 빈 행의 번호를 누르면 {patternRows}번까지 한 칸씩 위로 이동합니다.</p>
              {result?.failed
                ? <Alert severity="warning">중복 패턴을 확인하지 못했습니다. 표를 접었다 다시 펼쳐 주세요.</Alert>
                : <p className="gg-row-guide"><strong className="gg-duplicate-label">빨간 번호</strong>에 마우스를 올리면 동일 패턴·반전·앞벽치기를 포함하여 중복되는 행이 함께 깜박입니다.</p>}
            </>}
            <div className="gg-tables">
              {tableStarts.map(start => {
                const label = `특수패턴 지정 · ${start}~${start + rowsPerTable - 1}번`;
                return <div className="gg-scroll" key={start}>
                  <table aria-label={label}>
                    <thead><tr><th>번호</th><th colSpan={patternColumns}>{label}</th><th>픽</th><th>반전</th></tr></thead>
                    <tbody>{Array.from({ length: rowsPerTable }, (_, i) => {
                      const number = start + i;
                      return <PatternRow key={number} number={number} row={draft.patterns?.[number]}
                        setDraft={setDraft} requestEdit={setRowNumber}
                        duplicates={result?.duplicates?.[number]} setHovered={setHovered}
                        highlight={!!related && (number === hovered || related.includes(number))} />;
                    })}</tbody>
                  </table>
                </div>;
              })}
            </div>
          </fieldset>}
        </>}
      </DialogContent>
      {(warning || error) && <Alert severity="error" onClose={warning ? () => setWarning("") : undefined}>{warning || error}</Alert>}
      <DialogActions>
        <Button disabled={locked || loading || saving || changing} onClick={() => persist(true)} sx={{ color: "#bf2525", mr: "auto" }}>삭제</Button>
        <Box sx={{ fontSize: 12 }}>{saving ? "저장 중…" : !locked && "닫으면 자동 저장됩니다."}</Box>
        <Button sx={{ color: "#143f70" }} disabled={saving || changing} onClick={() => persist(false)}>닫기</Button>
      </DialogActions>
    </Dialog>
    <Dialog open={open && rowNumber !== null} onClose={cancelEdit} aria-labelledby="gg-row-title"
      maxWidth="xs" fullWidth PaperProps={{ sx: { bgcolor: "#fff", color: "#14191f", backgroundImage: "none" } }}>
      <DialogTitle id="gg-row-title" sx={{ fontSize: 17, fontWeight: 700 }}>
        {clearRow ? `${rowNumber}번 특수패턴을 삭제하시겠습니까?` : "아래 특수패턴을 한 칸씩 위로 이동하시겠습니까?"}
      </DialogTitle>
      <DialogContent sx={{ fontSize: 14 }}>
        {clearRow ? "이 행의 패턴, 픽, 반전, 앞벽치기 설정이 초기화됩니다."
          : rowNumber === patternRows ? `${patternRows}번은 마지막 행이므로 이동할 패턴이 없습니다.`
          : `${rowNumber + 1}번부터 ${patternRows}번까지 설정이 함께 이동하고 ${patternRows}번은 빈칸이 됩니다.`}
        {editError && <Alert severity="error">{editError}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button autoFocus disabled={editing} onClick={cancelEdit} sx={{ color: "#45576a" }}>취소</Button>
        <Button variant="contained" disabled={locked || loading || saving || editing} onClick={confirmEdit}
          sx={{ bgcolor: clearRow ? "#b42220" : "#143f70", color: "#fff" }}>확인</Button>
      </DialogActions>
    </Dialog>
  </>;
}
