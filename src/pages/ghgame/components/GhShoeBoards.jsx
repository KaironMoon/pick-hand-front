import { useEffect, useState } from "react";
import { Box } from "@mui/material";

import { GH_GAMES_API } from "@/constants/api-url";
import apiCaller from "@/services/api-caller";
import { GhCircle, CELL_BG } from "./GhCircle";
import GhTrendPopup from "./GhTrendPopup";
import GhPatternStats from "./GhPatternStats";
import GhTn999Preview from "./GhTn999Preview";

const colors = { P: "#1976d2", B: "#d32f2f" };
const pickColors = { B: "#F79646", P: "#99CCFF" };
const gridStyle = {
  display: "grid", gap: "1px", p: "1px", width: "fit-content",
  "& > *": { outline: "1px solid #55606b" },
};

const chartStyle = {
  position: "relative", display: "flex", alignItems: "start", flexWrap: "wrap", gap: 1, minWidth: 0,
};
const sectionStyle = {
  flex: "1 1 1104px", minWidth: 0,
  border: "1px solid #414951", borderRadius: 1, p: 1, bgcolor: "#080b0f",
  overflowX: "auto",
};
const badgeStyle = {
  display: "inline-flex", alignItems: "center", justifyContent: "center",
  fontSize: 12, fontWeight: 700, borderRadius: "4px", height: 24, px: 1.25,
};

function useComparison(board, shoe, gameId, setFront, replaying, saved) {
  const storageKey = `gh-pattern-pick:${gameId}:${board}`;
  const graphKey = `gh-trend:${board}:open`;
  const [showGraph, setShowGraph] = useState(() => sessionStorage.getItem(graphKey) === "on");
  useEffect(() => {
    sessionStorage.setItem(graphKey, showGraph ? "on" : "off");
  }, [graphKey, showGraph]);
  const [pending, setPending] = useState(null);
  const rateKey = storageKey + ":original-rate";
  const [original, setOriginal] = useState(() => sessionStorage.getItem(rateKey) === "on");
  const [result, setResult] = useState(null);
  const settings = replaying ? saved?.auto_z : result?.auto_z;
  const manualKey = `${storageKey}:manual-z`;
  const [manualRows, setManualRows] = useState(() => {
    const saved = sessionStorage.getItem(manualKey);
    return saved ? saved.split(",").map(Number) : [];
  });
  useEffect(() => {
    if (replaying) return;
    if (settings?.enabled) sessionStorage.setItem(manualKey, manualRows.join(","));
    else if (settings) sessionStorage.removeItem(manualKey);
  }, [manualKey, settings, manualRows, replaying]);
  useEffect(() => {
    sessionStorage.setItem(rateKey, original ? "on" : "off");
  }, [original, rateKey]);
  const [showPick, setShowPick] = useState(true);
  const [enabled, setEnabled] = useState(true);
  useEffect(() => {
    // 그래프와 발동픽의 표시 여부와 관계없이 이력을 갱신한다.
    if (replaying || shoe == null || gameId == null) return;
    let active = true;
    let timer;
    async function refresh() {
      try {
        if (pending || !document.hidden) {
          const { data } = await apiCaller.post(GH_GAMES_API.PATTERN_COMPARE, {
            game_id: gameId, board, shoe, z_rows: manualRows, auto_z: pending, original_rate: original,
          });
          if (active) {
            setResult({ ...data, shoe, manualRows, storageKey });
          }
        }
      } catch {
        if (active) {
          if (pending) window.alert("자동Z 설정을 저장하지 못했습니다. 첫 결과 입력 전에만 변경할 수 있습니다.");
          setResult(previous => ({ shoe, manualRows, storageKey, failed: true,
            auto_z: previous?.auto_z, strategies: previous?.strategies }));
        }
      } finally {
        if (active && pending) setPending(null);
      }
      if (active) timer = setTimeout(refresh, 10000);
    }
    refresh();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [board, pending, shoe, manualRows, storageKey, gameId, replaying, original]);
  const current = replaying ? saved : result && result.shoe === shoe && result.manualRows === manualRows && result.storageKey === storageKey ? result : null;
  const strategies = replaying ? saved?.strategies : result?.storageKey === storageKey ? result.strategies : null;
  const locked = Boolean(strategies?.length);
  const autoZ = Boolean(settings?.enabled);
  const autoLock = replaying ? "리플레이에서는 저장된 픽만 표시합니다." : current?.auto_z_editable === false ? "자동Z는 게임 시작 시 첫 결과 입력 전에만 설정할 수 있습니다." : "";
  const lockReason = replaying ? autoLock : locked ? (autoZ ? "자동Z가 방향을 결정하고 선택한 전략의 금액을 적용합니다. 수동 Z는 설정할 수 없습니다."
    : `${strategies.join(" · ")} 전략 사용 중에는 수동 Z를 설정할 수 없습니다. 전략의 합산 방향에 따라 Z가 적용됩니다.`) : "";
  function changeZ(change) {
    if (replaying || locked) return window.alert(lockReason);
    if (current && !current.failed) change();
  }
  return {
    enabled,
    toggle: () => setEnabled(value => !value),
    showPick,
    strategy: locked ? strategies.join(" + ") : "",
    lockReason,
    zUnavailable: replaying || locked || !current || current.failed,
    zRows: current?.z_rows ?? (locked ? [] : manualRows),
    autoZ, autoLock, settings, original, setOriginal,
    saving: Boolean(pending) || !current?.auto_z_editable,
    updateAuto: patch => {
      if (autoLock) return window.alert(autoLock);
      if (!pending && current?.auto_z_editable) setPending({ ...settings, ...patch });
    },
    toggleZ: number => changeZ(() => setManualRows(rows => current.z_rows.includes(number)
      ? rows.filter(row => row !== number) : [...rows, number])),
    togglePick: () => setShowPick(value => !value),
    summary: current?.summary,
    greenPick: current?.green_pick,
    yellowPick: current?.yellow_pick,
    loading: !current,
    showGraph,
    toggleGraph: () => {
      if (!showGraph) setFront(board);
      setShowGraph(value => !value);
    },
    trend: current?.trend,
    trendRoad: current?.trend_road,
    patterns: current?.trend_patterns,
    replaying,
    stats: current?.trend_stats,
    failed: current?.failed,
    picks: showPick ? current : null,
    current: enabled && (current || {}),
  };
}

function ChartPick({ label, color, side, comparison }) {
  const pending = comparison.failed ? "조회 실패" : comparison.loading ? "조회 중" : null;
  return <Box component="span" title={pending || label} sx={{ ...badgeStyle, color, gap: 0.5, px: 0 }}>
    {label}
    <Box component="span" sx={{ display: "inline-grid", placeItems: "center", width: 22, height: 22,
      borderRadius: "4px", color: "#fff", bgcolor: colors[side] || "#595959", fontWeight: 800 }}>
      {pending ? "—" : side || "N"}
    </Box>
  </Box>;
}

function ChartHeading({ title, showRounds, onToggle, comparison, compact }) {
  const { summary } = comparison;
  const pick = comparison.picks?.preview?.side;
  const pickTitle = !comparison.showPick ? "표시 꺼짐" : comparison.picks?.failed ? "조회 실패"
    : !comparison.picks ? "조회 중" : pick || "대기";
  return <Box sx={{ display: "flex", flexWrap: "wrap", gap: compact ? "3px" : 0.5, mb: 1, whiteSpace: "nowrap",
    "& > *": compact ? { px: "3px", fontSize: 11 } : { px: 0.75 } }}>
    <Box component="h3" sx={{ ...badgeStyle, m: 0, color: "#fff", bgcolor: "#ad4037" }}>{title}</Box>
    {comparison.strategy && <Box component="span" title={comparison.lockReason}
      sx={{ ...badgeStyle, color: "#fff", bgcolor: "#174d40" }}>{comparison.strategy}</Box>}
    <Box component="button" type="button" aria-pressed={comparison.enabled} onClick={comparison.toggle}
      sx={{ ...badgeStyle, cursor: "pointer", color: "#fff", border: "1px solid #74859a",
        bgcolor: comparison.enabled ? "#1565c0" : "#20262e" }}>
      비교보기
    </Box>
    <Box component="button" type="button" aria-pressed={showRounds} onClick={onToggle}
      sx={{ ...badgeStyle, cursor: "pointer", color: "#fff", border: "1px solid #74859a",
        bgcolor: showRounds ? "#1565c0" : "#20262e" }}>
      회차 표시
    </Box>
    <Box component="button" type="button" aria-pressed={comparison.showPick} onClick={comparison.togglePick}
      title={`발동픽 · ${pickTitle}`}
      sx={{ ...badgeStyle, cursor: "pointer", color: "#fff", border: "1px solid #74859a",
        bgcolor: comparison.showPick ? "#1565c0" : "#20262e" }}>
      발동픽
    </Box>
    <Box component="button" type="button" aria-label={`${title} 그래프`}
      aria-pressed={comparison.showGraph} onClick={comparison.toggleGraph}
      sx={{ ...badgeStyle, cursor: "pointer", color: "#fff", border: "1px solid #74859a",
        bgcolor: comparison.showGraph ? "#1565c0" : "#20262e" }}>
      그래프
    </Box>
    {summary && <Box component="span" title="전체 픽수/승수-패수 (승률)"
      aria-label={`${title} 합계 ${summary.total}픽 ${summary.wins}승 ${summary.losses}패 승률 ${summary.win_rate}%`}
      sx={{ ...badgeStyle, ml: 0.5, color: "#fff", fontVariantNumeric: "tabular-nums",
        boxSizing: "border-box",
        "&&": { px: 1, fontSize: 13 } }}>
      전체 : {summary.total}/{summary.wins}-{summary.losses} ({summary.win_rate}%)
    </Box>}
    <Box component="button" type="button" aria-label={`${title} 자동Z`}
      aria-pressed={comparison.autoZ} onClick={() => comparison.updateAuto({ enabled: !comparison.autoZ })}
      aria-disabled={comparison.saving}
      title={comparison.autoLock || "상단 전략보다 우선합니다. 타이 제외 전체 결과 수가 설정한 볼 수에 도달하면 번호별 정픽 승률이 기준 이하일 때 반전"}
      sx={{ ...badgeStyle, cursor: comparison.saving ? "not-allowed" : "pointer", border: "1px solid #74859a",
        color: comparison.autoZ ? "#ffeb3b" : "#fff", bgcolor: comparison.autoZ ? "#1565c0" : "#20262e" }}>
      자동Z
    </Box>
    {comparison.autoZ && <Box sx={{ ...badgeStyle, gap: 0.5, color: "#fff",
      "& select": { bgcolor: "#20262e", color: "inherit", border: "1px solid #74859a", borderRadius: 1 } }}>
      <select aria-label={title + " 자동Z 승률"} value={comparison.settings.rate} disabled={comparison.saving}
        onChange={e => comparison.updateAuto({ rate: Number(e.target.value) })}>
        {Array.from({ length: 101 }, (_, n) => <option key={n} value={n}>{n}</option>)}
      </select>% 이하
      <select aria-label={title + " 자동Z 시작 볼"} value={comparison.settings.balls} disabled={comparison.saving}
        onChange={e => comparison.updateAuto({ balls: Number(e.target.value) })}>
        {[3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
      </select>볼부터
    </Box>}
    <Box component="label" title="체크하면 Z 반전을 포함한 번호별 승률을 표시합니다."
      sx={{ ...badgeStyle, color: "#fff", cursor: "pointer" }}>
      <input type="checkbox" aria-label={title + " 오리지널 승률"} checked={comparison.original}
        onChange={e => comparison.setOriginal(e.target.checked)} />오리지널 승률
    </Box>
    <Box sx={{ display: "inline-flex", gap: 1, alignItems: "center" }}>
      <ChartPick label="초록점 픽" color="#00b765" side={comparison.greenPick} comparison={comparison} />
      <ChartPick label="황점 픽" color="#ffcf00" side={comparison.yellowPick} comparison={comparison} />
    </Box>
  </Box>;
}

function ComparisonCounts({ comparison, number, ten, original }) {
  if (comparison.failed) return <span>조회 실패</span>;
  if (!comparison.rows && !comparison.summary) return <span>…</span>;
  const counts = comparison.rows?.[number - 1] ?? { total: 0, p: 0, b: 0 };
  const step = comparison.steps?.[number - 1];
  const rate = (original ? comparison.actual_win_rates : comparison.win_rates)?.[number - 1];
  const wins = comparison.wins?.[number - 1];
  return <>
    {comparison.rows ? <>
      {!ten && <span title="발동 건수">{counts.total}</span>}
      <span title="P 발동 건수" style={{ color: "#54a8ff" }}>{counts.p}</span>
      <span title="B 발동 건수" style={{ color: "#ff6868" }}>{counts.b}</span>
    </> : <span title="당시 패턴별 발동 건수는 저장되지 않았습니다.">—</span>}
    {step != null && <span title={`${number}번 발동픽 단계`}
      style={{ color: step === 1 ? "#edf1f5" : "#ffb74d" }}>{step}S</span>}
    {wins != null && <span title={`${number}번 누적 적중 횟수`}
      style={{ color: "#69e99f" }}>{wins}W</span>}
    {rate != null && <span title={`${number}번 ${original ? "Z 포함" : "정픽"} 승률`} style={{ color: "#fff" }}>{rate}%</span>}
  </>;
}

function PatternBoard({ rows, rounds, showRounds, number, active, matchedRounds, controls, ten = false }) {
  const { current: comparison, picks, zRows, toggleZ } = controls;
  const reversed = zRows.includes(number);
  const label = `${ten ? 10 : 6}매 ${number}번 발동픽 반전`;
  const preview = picks?.preview?.row === number ? picks.preview : null;
  return <Box>
    <Box sx={{ display: "flex", alignItems: "center", height: 20, mb: 0.5, gap: ten ? "2px" : "4px",
      fontSize: 11, fontWeight: 700, whiteSpace: "nowrap", color: "#edf1f5", fontVariantNumeric: "tabular-nums",
      textShadow: "0 0 2px #000, 0 1px 2px #000", bgcolor: "#080b0fa6" }}>
      <Box sx={{ ...badgeStyle, height: 20, minWidth: ten ? 19 : 30, px: ten ? 0 : 0.5,
        bgcolor: active ? "#d32f2f" : "#282e36", color: active ? "#fff" : "#d5dce4" }}>
        {number}{!ten && "번"}
      </Box>
      <Box component="button" type="button" aria-label={label}
        aria-disabled={controls.zUnavailable} title={controls.lockReason || label}
        aria-pressed={reversed} onClick={() => toggleZ(number)}
        sx={{ ...badgeStyle, height: 20, width: 20, px: 0, fontSize: 11, cursor: controls.lockReason ? "not-allowed" : "pointer",
          color: "#fff", border: "1px solid #74859a", bgcolor: reversed ? "#1565c0" : "#20262e" }}>
        Z
      </Box>
      {comparison && <ComparisonCounts original={controls.original} comparison={comparison} number={number} ten={ten} />}
    </Box>
    <Box data-gh-pattern-row={ten ? undefined : number - 1} role="img"
      aria-label={`${ten ? "십매 " : ""}${number}번 ${showRounds ? "회차판" : "짝대기판"}`}
      sx={{ ...gridStyle, ml: ten && number % 5 === 0 ? "auto" : undefined,
        outline: active ? "3px solid #FF0000" : undefined,
        gridTemplateColumns: `repeat(${rows[0].length}, 16px)`, gridAutoRows: "16px" }}>
      {rows.flatMap((row, r) => Array.from(row, (side, c) => {
        const position = r * row.length + c;
        const predicted = preview?.position === position;
        const round = predicted ? preview.round : rounds?.[position];
        const direction = predicted ? preview.side : side;
        const isZ = predicted ? reversed : picks?.z_rounds?.includes(round);
        const color = (isZ ? pickColors : colors)[direction];
        const status = picks?.statuses?.[round];
        const background = CELL_BG[status];
        const caption = predicted ? "발동픽" : status === "hit" ? "적중" : status === "miss" ? "미적중" : "";
        const matched = matchedRounds?.has(round);
        const diameter = predicted || status ? 14 : 16;
        return <Box key={`${r}-${c}`} title={round ? `${round}회 · ${direction}${isZ ? " · Z" : ""}${caption ? " · " + caption : ""}` : undefined}
          sx={{ bgcolor: background || (matched ? "#173B73" : "transparent"),
            boxShadow: predicted ? "inset 0 0 0 1px #fff" : undefined, display: "grid", placeItems: "center" }}>
          {color && (showRounds
            ? <Box sx={{ width: diameter, height: diameter, borderRadius: "50%", bgcolor: color,
                color: isZ ? "#111" : "#fff", fontSize: 10, fontWeight: 700, lineHeight: `${diameter}px`, textAlign: "center" }}>
                {round}
              </Box>
            : <Box sx={{ width: 17, height: 4, bgcolor: color, transform: "rotate(-40deg)" }} />)}
        </Box>;
      }))}
    </Box>
  </Box>;
}

const tenTableStyle = {
  ...gridStyle, gridTemplateRows: "repeat(10, 27px)", gridAutoColumns: "27px", gridAutoFlow: "column",
  textShadow: "0 0 2px #000, 0 1px 2px #000",
};

function TenRoundTable({ boards }) {
  return (
    <Box sx={tenTableStyle}>
      {Array.from({ length: 70 }, (_, index) => {
        const round = index + 1;
        const side = boards.ten_rounds[index];
        const background = CELL_BG[boards.ten_round_statuses?.[index]];
        return <Box key={round} title={`${round}회 ${side || "대기"}`}
          sx={{ display: "grid", placeItems: "center", fontSize: 12,
            color: "#c5cdd6", bgcolor: background || "transparent" }}>
          {side ? <GhCircle type={side} size={22} label={round} /> : round}
        </Box>;
      })}
    </Box>
  );
}

const axisLabels = {
  waiting: "대기", result: "결과", axis: "축", pick: "예상 픽", hit: "적중", miss: "미적중", stop: "2회 적중 종료",
};

function RoundRange({ label, children }) {
  return <Box sx={{ position: "relative", alignSelf: "flex-end" }}>
    <Box component="h4" sx={{ position: "absolute", bottom: "100%", m: 0, mb: 0.75,
      fontSize: 13, color: "#ff452b" }}>{label}</Box>
    {children}
  </Box>;
}

function TenAxisTable({ cells }) {
  return <Box component="section" aria-label="10매 축 픽" sx={{ ...tenTableStyle, alignSelf: "flex-end" }}>
    {cells.map(({ status, side }, index) => {
      const round = index + 1;
      const label = `${round}회 ${axisLabels[status]}${side ? " " + side : ""}`;
      return <Box key={round} role="img" aria-label={label} title={label}
        sx={{ display: "grid", placeItems: "center", fontSize: 12,
          color: "#c5cdd6", bgcolor: CELL_BG[status] || "transparent" }}>
        {status === "pick" || status === "axis" || status === "stop"
          ? <Box sx={{ width: 22, height: 22, borderRadius: "50%", display: "grid", placeItems: "center",
              bgcolor: status === "pick" ? pickColors[side] : status === "axis" ? colors[side] : "#9e9e9e",
              color: status === "pick" ? "#111" : "#fff", fontWeight: 700 }}>
              {status === "pick" ? round : status === "axis" ? "축" : "N"}
            </Box>
          : side ? <GhCircle type={side} size={22} label={round} /> : round}
      </Box>;
    })}
  </Box>;
}

export default function GhShoeBoards({ boards, gameId, onAutoZ, replaying = false }) {
  const [showSixRounds, setShowSixRounds] = useState(true);
  const [showTenRounds, setShowTenRounds] = useState(true);
  const [front, setFront] = useState(10);
  const six = useComparison(6, boards?.shoe, gameId, setFront, replaying, boards?.replay_charts?.[6]);
  const ten = useComparison(10, boards?.shoe, gameId, setFront, replaying, boards?.replay_charts?.[10]);
  useEffect(() => {
    if (!replaying) onAutoZ({ gameId, 6: six.autoZ, 10: ten.autoZ });
  }, [onAutoZ, gameId, six.autoZ, ten.autoZ, replaying]);
  if (!boards) return null;
  const matchedRounds = new Set(boards.matched_pattern_rounds);
  const tenMatchedRounds = new Set(boards.ten_matched_pattern_rounds);
  return <Box sx={{ mb: 1.5, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 1 }}>
    <Box sx={chartStyle}>
      <Box component="section" aria-label="육매판 행별 패턴판" sx={sectionStyle}>
        <ChartHeading title="6매차트" comparison={six} showRounds={showSixRounds}
          onToggle={() => setShowSixRounds((shown) => !shown)} />
        <Box sx={{ display: "flex", gap: 1, width: "max-content" }}>
          {boards.patterns.map((rows, index) => <PatternBoard key={index} rows={rows}
            controls={six} showRounds={showSixRounds} matchedRounds={matchedRounds}
            rounds={boards.pattern_rounds?.[index]} number={index + 1} active={boards.active_pattern === index + 1} />)}
        </Box>
      </Box>
      {six.showGraph && <GhTrendPopup board={6} comparison={six} front={front === 6} onFront={setFront} />}
    </Box>
    <Box sx={chartStyle}>
      <Box component="section" aria-label="10매차트" sx={sectionStyle}>
        <ChartHeading title="10매차트" comparison={ten} compact showRounds={showTenRounds}
          onToggle={() => setShowTenRounds((shown) => !shown)} />
        <Box sx={{ display: "flex", gap: 1, width: "max-content" }}>
          <TenRoundTable boards={boards} />
          <Box aria-label="십매표 행별 패턴판"
            sx={{ display: "grid", minWidth: 649, columnGap: 1,
            gridTemplateColumns: "repeat(5, max-content)", justifyContent: "space-between",
            gridTemplateRows: "auto 1fr auto", rowGap: 1 }}>
            <Box aria-hidden="true" sx={{ gridColumn: "1 / -1", gridRow: 2, border: "1px solid #55606b" }} />
            {boards.ten_patterns?.map((rows, index) => <PatternBoard key={index} ten rows={rows}
              active={boards.ten_active_pattern === index + 1} controls={ten} showRounds={showTenRounds} matchedRounds={tenMatchedRounds}
              rounds={boards.ten_pattern_rounds[index]} number={index + 1} />)}
          </Box>
          <RoundRange label="1120">
            <TenAxisTable cells={boards.ten_axis_cells.slice(0, 20)} />
          </RoundRange>
          <RoundRange label="3150">
            <Box sx={tenTableStyle}>
              {Array.from({ length: 20 }, (_, i) => (
                <Box key={i} sx={{ display: "grid", placeItems: "center", fontSize: 12,
                  color: "#edf1f5" }}>{31 + i}</Box>
              ))}
            </Box>
          </RoundRange>
        </Box>
      </Box>
      {ten.showGraph && <GhTrendPopup board={10} comparison={ten} front={front === 10} onFront={setFront} />}
    </Box>
    <GhTn999Preview road={boards.tn999_road} readOnly={replaying} />
    {!replaying && <GhPatternStats />}
  </Box>;
}
