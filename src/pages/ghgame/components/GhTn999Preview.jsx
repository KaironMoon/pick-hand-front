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

const patternColor = "#c9b6f5";
const patternNames = { D: "데칼", G: "그림자", T: "그림패턴", DG: "DG", BL: "알패턴" };
const roadWidth = 24;

function useTn999Pattern() {
  const [minimum, setMinimum] = useAtom(tn999MinimumAtom);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    if (status !== "loading") return;
    let active = true;
    apiCaller.get(GH_GAMES_API.TN999_PATTERN).then(({ data }) => {
      if (!active) return;
      setMinimum(data.minimum);
      setStatus("ready");
    }).catch(() => {
      if (active) setStatus("loadError");
    });
    return () => { active = false; };
  }, [status, setMinimum]);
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

  return { minimum, status, save, retry: () => setStatus("loading") };
}

function Tn999Road({ road }) {
  const [showRounds, setShowRounds] = useState(false);
  const { minimum, status, save, retry } = useTn999Pattern();
  const patterns = road.patterns;
  const matches = { D: patterns?.D, G: patterns?.G, DG: patterns?.DG, ...patterns?.[minimum] };
  const active = Object.keys(patternNames).filter(code => matches[code]?.length);
  const decal = new Set(patterns?.decal);
  const shadow = new Set(patterns?.shadow);
  const viewport = useRef(null);
  const lowerColumns = Math.max(roadWidth, road.columns - roadWidth);
  useEffect(() => {
    const node = viewport.current;
    node.scrollLeft = node.scrollWidth - node.clientWidth;
  }, [lowerColumns]);

  return <Box component="section" aria-label="TN999 빅로드" sx={{ width: 721, maxWidth: "100%", flexShrink: 0 }}>
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", mb: 0.75,
      fontSize: 14, fontWeight: 700, color: "#fff", fontVariantNumeric: "tabular-nums" }}>
      <img src={tn999Title} alt="TN999" width="133" style={{ height: "auto" }} />
      <span>발동 : <span style={{ color: "#b266ff" }}>{road.strategy || "—"}</span></span>
      <span style={{ color: "#00b765" }}>초록점 픽 <PickBadge value={road.pick || "N"} /></span>
      <span style={{ color: "#ffcf00" }}>황점 픽 <PickBadge value={road.yellow_pick || "N"} /></span>
      <Box role="group" aria-label="TN 패턴 감지" sx={{ display: "flex", gap: "3px" }}>
        {Object.entries(patternNames).map(([code, name]) => {
          const detected = active.includes(code);
          const title = name + (detected ? " 감지" : " 미감지");
          return <Box key={code} component="span" role="img" aria-label={title} title={title}
            sx={{ display: "grid", placeItems: "center", minWidth: 22, px: "3px", height: 22,
              boxSizing: "border-box", fontSize: 12, borderRadius: "3px", border: "1px solid",
              borderColor: detected ? patternColor : "#626975", bgcolor: detected ? patternColor : "#171a20",
              color: detected ? "#21123b" : "#abb2bf" }}>{code}</Box>;
        })}
      </Box>
      <Box role="group" aria-label="TN 빅로드 패턴" sx={{ display: "flex", gap: 1, ml: "auto" }}>
        {[3, 4].map(size => (
          <Box component="label" key={size} sx={{ display: "flex", alignItems: "center", gap: 0.25,
            fontSize: 13, cursor: "pointer", minHeight: 26 }}>
            <input type="checkbox" checked={minimum === size}
              disabled={status !== "ready" && status !== "saveError"}
              onChange={event => save(event.target.checked ? size : null)}
              style={{ margin: 0, cursor: "pointer", accentColor: "#1565c0", colorScheme: "dark" }} />
            {size}볼패턴
          </Box>
        ))}
      </Box>
      <Box component="button" type="button" aria-pressed={showRounds} onClick={() => setShowRounds(value => !value)}
        sx={{ border: "1px solid #74859a", borderRadius: 1, px: 1, height: 26,
          cursor: "pointer", bgcolor: showRounds ? "#1565c0" : "#20262e", color: "#fff", fontWeight: 700 }}>
        회차 표시
      </Box>
    </Box>
    {status === "loadError" && <Box role="alert" sx={{ color: "#ffb74d", mb: 1 }}>
      패턴 설정을 불러오지 못했습니다. <button type="button" onClick={retry}>다시 시도</button>
    </Box>}
    {status === "saveError" && <Box role="alert" sx={{ color: "#ffb74d", mb: 1 }}>
      패턴 설정을 저장하지 못했습니다. 다시 선택해 주세요.
    </Box>}
    {[roadWidth, lowerColumns].map((columns, index) => {
      const offset = index * roadWidth;
      const marks = road.marks.filter(mark => mark.col >= offset && mark.col < offset + columns);
      return <Box key={offset} ref={offset ? viewport : null} sx={{ overflowX: "auto", mt: offset ? 0.75 : 0 }}>
        <Box sx={{ position: "relative", display: "grid", width: "max-content", gridTemplateColumns: `repeat(${columns}, 30px)`,
          gridTemplateRows: "repeat(6, 25px)", placeItems: "center", borderRight: "1px solid #999",
          borderBottom: "1px solid #999", backgroundSize: "30px 25px",
          backgroundImage: "linear-gradient(#999 1px, transparent 1px), linear-gradient(90deg, #999 1px, transparent 1px)" }}>
          {patterns?.guide_row && marks.length > 0 && <Box aria-hidden="true" sx={{
            position: "absolute", top: patterns.guide_row * 25 - 1, left: 0, right: 0,
            borderTop: "3px dashed #fff", zIndex: 1, pointerEvents: "none",
          }} />}
          {marks.map(({ row, col, round, side, strategy, result }) => {
            const label = showRounds ? round : strategy;
            const codes = active.filter(code => matches[code].includes(round));
            const isDecal = decal.has(round);
            const isShadow = shadow.has(round);
            const showTriangle = isDecal || isShadow || codes.some(code => code === "D" || code === "G" || code === "DG");
            const showBackground = codes.includes("T") || codes.includes("BL");
            const title = [`${round}회`, side, strategy, result && (result === "hit" ? "적중" : "미적중"),
              isDecal && "데칼 축", isShadow && "그림자 축", ...codes.map(code => patternNames[code])].filter(Boolean).join(" · ");
            return <Box key={round} role="img" aria-label={title} title={title} sx={{
              gridRow: row + 1, gridColumn: col - offset + 1, position: "relative",
              width: 29, height: 24, justifySelf: "end", alignSelf: "end",
              display: "grid", placeItems: "center", bgcolor: showBackground ? patternColor : undefined,
              "&::after": showTriangle ? {
                content: '""', position: "absolute", bottom: 0, left: 0,
                borderBottom: "12px solid #ff9140", borderRight: "8px solid transparent",
              } : undefined,
            }}>
              <Box component="span" sx={{
                width: 21, height: 21, borderRadius: "50%", display: "grid", placeItems: "center",
                bgcolor: resultColors[result] || badgeColors[side], color: result ? "#080808" : "#fff",
                fontSize: String(label ?? "").length > 2 ? 9 : 12, fontWeight: 800, lineHeight: 1,
              }}>{label}</Box>
            </Box>;
          })}
        </Box>
      </Box>;
    })}
  </Box>;
}

const strategyButtons = [
  { label: "D2H", color: "#008bcc", border: "#fff" },
  { label: "G2H", color: "#ff421c", border: "#ffa338" },
  { label: "DG-W", color: "#aaa", border: "#d52b00" },
];

function Tn999Record({ road }) {
  return <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75, minHeight: 187,
    color: "#fff", fontSize: 14, fontWeight: 700, lineHeight: "25px", fontVariantNumeric: "tabular-nums" }}>
    <span>현재 : {road.streak || "없음"}</span>
    <Box sx={{ display: "flex", gap: 2 }}>
      <span>전적 : {road.total}/{road.hits}-{road.misses}</span>
      <span>승률 : {road.win_rate}%</span>
    </Box>
    {road.win_runs?.length > 0 && <Box component="section" aria-label="TN999 연승 횟수"
      sx={{ display: "grid", gridTemplateColumns: "repeat(3, max-content)", columnGap: 2,
        rowGap: 1, fontSize: 15, fontWeight: 400 }}>
      {road.win_runs.map(({ wins, count }) => (
        <span key={wins} aria-label={`${wins}연승 ${count}회`}>
          {wins}H(<strong style={{ color: "#ff421c" }}>{count}</strong>)
        </span>
      ))}
    </Box>}
    <Box sx={{ display: "flex", gap: 0.75, mt: "auto" }}>
      {strategyButtons.map(({ label, color, border }) => (
        <Box key={label} component="button" type="button" disabled title={label + " 준비 중"}
          sx={{ bgcolor: "#000", color, border: "1px solid", borderColor: border, borderRadius: 0,
            width: 48, height: 22, p: 0, fontSize: 14, fontWeight: 700, WebkitTextFillColor: color }}>
          {label}
        </Box>
      ))}
    </Box>
  </Box>;
}

function Tn999Stats({ road }) {
  const losses = road.loss_strategies;
  const leaders = road.top_strategies;
  return <Box sx={{ flex: "1 0 220px", maxWidth: 320 }}>
    <Tn999Record road={road} />
    <Box component="section" aria-label="TN999 발동픽 통계" sx={{
      mt: 1.5, display: "grid", gridTemplateColumns: "max-content 1fr", gap: 0.75,
      fontSize: 14, lineHeight: 1.6, color: "#fff", fontWeight: 700,
      fontVariantNumeric: "tabular-nums", whiteSpace: "normal", wordBreak: "keep-all",
    }}>
      <span>최대연패</span>
      <span>{road.max_losses ? `${road.max_losses}연패` : "없음"}</span>
      <span>연패시 발동픽명</span>
      <span>{losses?.length ? losses.join(", ") : "없음"}{losses?.length > 1 && " (혼재)"}</span>
      <span>최다적중 발동픽명</span>
      <span>{leaders?.length
        ? `${leaders.join(", ")} (${leaders.length > 1 ? "각 " : ""}${road.top_hits}회)`
        : "없음"}</span>
    </Box>
  </Box>;
}

export default function GhTn999Preview({ road }) {
  return <Box component="section" aria-label="TN999" sx={{
    display: "flex", alignItems: "flex-start", flexWrap: "wrap", gap: 2, overflowX: "auto", p: 1.25,
    border: "1px solid #929292", bgcolor: "#000", color: "#eee", whiteSpace: "nowrap",
  }}>
    {road && <>
      <Tn999Road road={road} />
      <Tn999Stats road={road} />
    </>}
  </Box>;
}
