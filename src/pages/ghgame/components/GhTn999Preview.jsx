import { useEffect, useRef, useState } from "react";
import { useAtom } from "jotai";
import { tn999MinimumAtom } from "../tn999-pattern";
import { Box } from "@mui/material";
import { GH_GAMES_API } from "@/constants/api-url";
import apiCaller from "@/services/api-caller";
import tn999Title from "@/assets/tn999-title.png";

const badgeColors = { P: "#06f", B: "#ed300a", N: "#595959" };

function PickBadge({ value }) {
  return <Box component="span" sx={{
    display: "inline-grid", placeItems: "center", width: 26, height: 25,
    borderRadius: "5px", bgcolor: badgeColors[value], color: "#fff", fontWeight: 800,
  }}>{value}</Box>;
}

const resultColors = { hit: "#32cd32", miss: "#ffff00" };
const geumgangBorders = { hit: "#FF0000", miss: "#0066FF" };

const patternColor = code => code === "BL" ? "#80deea" : "#c9b6f5";
const patternNames = { D: "데칼", G: "그림자", T: "그림패턴", DG: "DG", BL: "알패턴" };
const cellSize = 22; // SVG 내부 좌표
const maxCellPixels = 23;
const beadCellPixels = 19;
const baseColumns = 48;
const roadHeight = 6 * cellSize;

function useTn999Pattern(readOnly, replayMinimum) {
  const [minimum, setMinimum] = useAtom(tn999MinimumAtom);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    if (readOnly || status !== "loading") return;
    let active = true;
    apiCaller.get(GH_GAMES_API.TN999_PATTERN).then(({ data }) => {
      if (!active) return;
      setMinimum(data.minimum);
      setStatus("ready");
    }).catch(() => {
      if (active) setStatus("loadError");
    });
    return () => { active = false; };
  }, [status, setMinimum, readOnly]);
  useEffect(() => () => setMinimum(null), [setMinimum]);

  async function save(value) {
    setStatus("saving");
    try {
      const { data } = await apiCaller.put(GH_GAMES_API.TN999_PATTERN, { minimum: value });
      setMinimum(data.minimum);
      setStatus("ready");
    } catch {
      setStatus("saveError");
    }
  }

  return { minimum: readOnly ? replayMinimum ?? null : minimum, status, save, retry: () => setStatus("loading") };
}

const geumgangModes = {
  금강석1: "연발없음 승률",
  금강석2: "연속발동 승률",
  금강석3: "연발없음 연승",
  금강석4: "연속발동 연승",
};

function GeumgangHeader({ info }) {
  const mode = geumgangModes[info.name];
  return <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
    <Box component="h3" aria-label={`${info.name} ${mode}`} sx={{
      display: "flex", alignItems: "center", gap: 0.5, m: 0, color: "#FF9900",
      fontSize: 14, fontWeight: 500, whiteSpace: "nowrap",
    }}>
      <strong style={{ color: "#FF0000", fontSize: 15 }}>金江石慶國點</strong>
      <strong style={{ fontSize: 19 }}>{info.name.slice(-1)}</strong>
      {mode}
    </Box>
    <StackStatus info={info} finalPick />
  </Box>;
}

function StackStatus({ info, finalPick = false }) {
  if (!info) return null;
  return <Box role={finalPick ? "group" : undefined} aria-label={finalPick ? "금강석 최종 배팅픽" : undefined}
    title={finalPick ? "금강석 최종 배팅픽 · 단계 · 배팅액 · 누적 손익" : undefined}
    sx={{ display: "flex", alignItems: "center", gap: 1, px: 1, py: 0.5, borderRadius: 1,
    bgcolor: "#161d28", color: "#e4eaf3", fontSize: 13, fontVariantNumeric: "tabular-nums" }}>
    {!finalPick && <strong style={{ color: "#ffcc82" }}>{info.name}</strong>}
    <span>{!info.enabled ? "사용안함" : info.ended ? "슈 종료" : info.pattern || "대기"}</span>
    <PickBadge value={info.side || "N"} />
    <span>{info.step}단계</span><span>{info.amount.toFixed(1)}P</span>
    <span style={{ color: info.pnl < 0 ? "#ff8278" : "#65dfb1" }}>누적 {info.pnl.toFixed(1)}P</span>
  </Box>;
}

function PatternBoard({ road, columns, readOnly, settings, preview }) {
  const name = preview ? road.status.name : "TN999";
  const [showRounds, setShowRounds] = useState(false);
  const { minimum, status, save, retry } = settings;
  const patterns = road.patterns;
  const matches = { D: patterns?.D, G: patterns?.G, DG: patterns?.DG, ...patterns?.[minimum] };
  const active = Object.keys(patternNames).filter(code => matches[code]?.length);
  const container = useRef(null);
  const [boardWidth, setBoardWidth] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setBoardWidth(entry.contentRect.width));
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  // 양쪽 테두리를 빼고, 19px 칸에서의 구슬과 글자 크기를 유지한다.
  const beadScale = boardWidth > columns * beadCellPixels
    ? (columns * beadCellPixels - 2) / (boardWidth - 2) : 1;

  return <Box ref={container} component="section" aria-label={name + " 빅로드"} sx={{ minWidth: 0 }}>
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", mb: 0.75,
      fontSize: 14, fontWeight: 700, color: "#fff", fontVariantNumeric: "tabular-nums" }}>
      {road.wilds && <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, width: "100%" }}>
        {road.main_patterns?.map(info => <StackStatus info={info} key={info.name} />)}
        {road.wilds.map(info => <StackStatus info={info} key={info.name} />)}
      </Box>}
      {preview ? <GeumgangHeader info={road.status} />
        : <img src={tn999Title} alt="TN999" width="133" style={{ height: "auto" }} />}
      <span>발동 : <span style={{ color: "#b266ff" }}>{road.strategy || "—"}</span></span>
      <span style={{ color: "#00b765" }}>초록점 픽 <PickBadge value={road.pick || "N"} /></span>
      <span style={{ color: "#ffcf00" }}>황점 픽 <PickBadge value={road.yellow_pick || "N"} /></span>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", gap: 1, ml: "auto" }}>
        <Box role="group" aria-label={(preview ? name : "TN") + " 패턴 감지"} sx={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
          {Object.entries(patternNames).map(([code, name]) => {
            const detected = active.includes(code);
            const title = name + (detected ? " 감지" : " 미감지");
            const key = code === "T" || code === "BL" ? code + minimum : code;
            const hits = patterns?.hit_streaks?.[key];
            const pick = patterns?.next_picks?.[key];
            const pickTitle = pick && `${name} ${pick.color === "G" ? "초록점" : "황점"} ${pick.side}픽`;
            return <Box key={code} sx={{ display: "grid", gridTemplateRows: "20px 26px", gap: "3px",
              width: 54, boxSizing: "border-box", p: "3px", bgcolor: pick ? "#171a20" : "#121418", borderRadius: "5px" }}>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: hits ? "space-between" : "center" }}>
                <Box component="span" role="img" aria-label={title} title={title}
                  sx={{ display: "grid", placeItems: "center", width: 23, height: 20,
                    boxSizing: "border-box", fontSize: 12, borderRadius: "3px", border: "1px solid",
                    borderColor: detected ? patternColor(code) : "#626975", bgcolor: detected ? patternColor(code) : "#171a20",
                    color: detected ? "#21123b" : "#abb2bf" }}>{code}</Box>
                {hits > 0 && <Box component="span" aria-label={`${name} ${hits}연속 적중`}
                  sx={{ color: "#32cd32", fontSize: hits >= 10 ? 11 : 12, lineHeight: "16px" }}>{hits}H</Box>}
              </Box>
              {pick && <Box component="span" role="img" aria-label={pickTitle} title={pickTitle}
                sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "5px",
                  bgcolor: pick.side === "B" ? "#df2922" : "#1260f2", borderRadius: "5px",
                  color: "#fff", font: "900 20px/1 Arial, sans-serif" }}>
                <Box component="span" aria-hidden="true" sx={{ width: 10, height: 10, borderRadius: "50%",
                  bgcolor: pick.color === "G" ? "#32dc63" : "#ffe52a", boxShadow: "0 0 0 1px #0006" }} />
                {pick.side}
              </Box>}
            </Box>;
          })}
        </Box>
        {!preview && <Box role="group" aria-label="TN 빅로드 패턴" sx={{ display: "flex", gap: 1 }}>
          {[3, 4].map(size => (
            <Box component="label" key={size} sx={{ display: "flex", alignItems: "center", gap: 0.25,
              fontSize: 13, cursor: "pointer", minHeight: 26 }}>
              <input type="checkbox" checked={minimum === size}
                disabled={readOnly || (status !== "ready" && status !== "saveError")}
                onChange={event => save(event.target.checked ? size : null)}
                style={{ margin: 0, cursor: "pointer", accentColor: "#1565c0", colorScheme: "dark" }} />
              {size}볼패턴
            </Box>
          ))}
        </Box>}
        <Box component="button" type="button" aria-pressed={showRounds} onClick={() => setShowRounds(value => !value)}
          sx={{ border: "1px solid #74859a", borderRadius: 1, px: 1, height: 26,
            cursor: "pointer", bgcolor: showRounds ? "#1565c0" : "#20262e", color: "#fff", fontWeight: 700 }}>
          회차 표시
        </Box>
      </Box>
    </Box>
    {preview && road.geumgang_matches?.length > 0 &&
      <Box sx={{ fontSize: 13, color: "#a8d8ff", mb: 1 }}>
        특수패턴 일치 {road.geumgang_matches.map(({ number, inverse, repeats, pick }) =>
          `${number}번${inverse ? " 반전" : ""}${repeats ? " ×" + repeats : ""}${pick ? " → " + pick : ""}`
        ).join(" · ")}
      </Box>}
    {status === "loadError" && <Box role="alert" sx={{ color: "#ffb74d", mb: 1 }}>
      패턴 설정을 불러오지 못했습니다. <button type="button" onClick={retry}>다시 시도</button>
    </Box>}
    {status === "saveError" && <Box role="alert" sx={{ color: "#ffb74d", mb: 1 }}>
      패턴 설정을 저장하지 못했습니다. 다시 선택해 주세요.
    </Box>}
    {(preview ? ["T/BL"] : ["T", "BL"]).map(pattern => (
      <PatternRoad name={name} key={pattern} pattern={pattern} road={road} columns={columns}
        matches={matches} showRounds={showRounds} beadScale={beadScale} />
    ))}
  </Box>;
}

function PatternRoad({ name, pattern, road, columns, matches, showRounds, beadScale }) {
  const patterns = road.patterns;
  const decal = new Set(patterns?.decal);
  const shadow = new Set(patterns?.shadow);
  const width = columns * cellSize;
  const kinds = pattern.split("/");
  const codesToShow = ["D", "G", "DG", ...kinds];
  const caption = kinds.map(k => patternNames[k]).join(" · ");
  return <Box sx={{ mt: 0.75 }}>
    <Box sx={{ fontSize: 12, fontWeight: 700, color: patternColor(pattern), mb: 0.375 }}>
      {pattern} · {caption}
    </Box>
    <svg viewBox={`0 0 ${width} ${roadHeight}`} width="100%"
      style={{ display: "block", boxSizing: "border-box", border: "1px solid #777" }}
      aria-label={`${name} ${caption} 발동 기록`}>
      <g stroke="#777" strokeWidth="0.8">
        {Array.from({ length: columns - 1 }, (_, i) =>
          <path key={i} d={`M${(i + 1) * cellSize} 0v${roadHeight}`} />)}
        {Array.from({ length: 5 }, (_, i) =>
          <path key={i} d={`M0 ${(i + 1) * cellSize}h${width}`} />)}
      </g>
      {road.marks.map(({ row, col, round, side, strategy, result, final_result: finalResult }) => {
        const border = geumgangBorders[finalResult];
        const label = showRounds ? round : strategy;
        const codes = codesToShow.filter(code => matches[code]?.includes(round));
        const isDecal = decal.has(round);
        const isShadow = shadow.has(round);
        const showTriangle = isDecal || isShadow || codes.some(code => !kinds.includes(code));
        const backgrounds = kinds.filter(code => codes.includes(code));
        const title = [`${round}회`, side, strategy, result && (result === "hit" ? "적중" : "미적중"),
          border && (finalResult === "hit" ? "금강석 최종픽 적중" : "금강석 최종픽 미적중"),
          isDecal && "데칼 축", isShadow && "그림자 축", ...codes.map(code => patternNames[code])].filter(Boolean).join(" · ");
        return <g key={round} role="img" aria-label={title} transform={`translate(${col * cellSize} ${row * cellSize})`}>
          <title>{title}</title>
          {backgrounds.map((code, i) => <rect key={code} x={0.5 + i * 21 / backgrounds.length}
            y="0.5" width={21 / backgrounds.length} height="21" fill={patternColor(code)} />)}
          <g transform={`translate(11 11) scale(${beadScale})`}>
            <circle r="9.5" fill={resultColors[result] || badgeColors[side]}
              stroke={border} strokeWidth={border ? 3.5 : undefined} />
            <text y="0.5" textAnchor="middle" dominantBaseline="central"
              fill={result ? "#080808" : "#fff"} fontFamily="Arial, sans-serif"
              fontSize={String(label ?? "").length > 2 ? 8 : 11} fontWeight="bold">{label}</text>
          </g>
          {showTriangle && <path d="M0.5 21.5V13.5L6.5 21.5Z" fill="#ff9140"
            stroke="#000" strokeWidth="1" strokeLinejoin="round" />}
        </g>;
      })}
      {patterns?.guide_row && road.marks.length > 0 && <path
        d={`M0 ${patterns.guide_row * cellSize}h${width}`} stroke="white" strokeWidth="2"
        strokeDasharray="6 4" pointerEvents="none" />}
    </svg>
  </Box>;
}

function PatternStats({ road, name }) {
  const losses = road.loss_strategies;
  const leaders = road.top_strategies;
  return <Box component="section" aria-label={name + " 발동픽 통계"} sx={{
    display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 1.25, rowGap: 0.75, mt: 1,
    fontSize: 12, lineHeight: 1.4, fontWeight: 700, fontVariantNumeric: "tabular-nums",
    color: "#fff", wordBreak: "keep-all", overflowWrap: "anywhere",
    "& > * + *": { borderLeft: "1px solid #555", pl: 1.25 },
  }}>
    <span>현재 {road.streak || "없음"}</span>
    <span>전적 {road.total}/{road.hits}-{road.misses} ({road.win_rate}%)</span>
    {road.win_runs?.length > 0 && <Box component="section" aria-label={name + " 연승 횟수"}
      sx={{ display: "flex", flexWrap: "wrap", columnGap: 1, fontWeight: 400 }}>
      {road.win_runs.map(({ wins, count }) => (
        <span key={wins} aria-label={`${wins}연승 ${count}회`}>
          {wins}H(<strong style={{ color: "#ff421c" }}>{count}</strong>)
        </span>
      ))}
    </Box>}
    <span>최대연패 {road.max_losses ? `${road.max_losses}연패` : "없음"}</span>
    <span>연패픽 {losses?.length ? losses.join(", ") : "없음"}{losses?.length > 1 && " (혼재)"}</span>
    <span>최다적중 {leaders?.length
      ? `${leaders.join(", ")} (${leaders.length > 1 ? "각 " : ""}${road.top_hits}회)`
      : "없음"}</span>
  </Box>;
}

export default function GhTn999Preview({ road, readOnly = false }) {
  const settings = useTn999Pattern(readOnly, road?.replay_minimum);
  const columns = Math.max(baseColumns, road?.columns ?? 0);
  const boardStyle = {
    minWidth: 0, p: 1.25, boxSizing: "content-box", maxWidth: columns * maxCellPixels,
    border: "1px solid #929292", bgcolor: "#000", color: "#eee",
  };
  return <>
    <Box component="section" aria-label="TN999" sx={boardStyle}>
      {road && <>
        <PatternBoard road={road} columns={columns} readOnly={readOnly} settings={settings} />
        <PatternStats road={road} name="TN999" />
      </>}
    </Box>
    {road?.geumgang?.map(item => <Box key={item.status.name} component="section"
      aria-label={item.status.name} sx={boardStyle}>
      <PatternBoard road={item} columns={Math.max(baseColumns, item.columns)} readOnly={readOnly}
        preview settings={settings} />
      <PatternStats road={item} name={item.status.name} />
    </Box>)}
  </>;
}
