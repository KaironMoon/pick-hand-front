import { useId, useState } from "react";
import { Box } from "@mui/material";

const trendColors = { win: "#34e399", loss: "#ff5969", rate: "#ffdc52" };

export function TrendBoard({ trend, children, label, sx }) {
  return <Box aria-label={label} sx={{ position: "relative", isolation: "isolate", ...sx }}>
    {!!trend?.length && <TrendLines trend={trend} />}
    {children}
  </Box>;
}

function TrendLines({ trend, scale }) {
  const id = useId();
  const first = trend?.[0];
  const last = trend?.at(-1);
  const peak = scale?.peak ?? Math.max(1, ...(trend ?? []).map(point => Math.abs(point.streak)));
  const x = point => scale ? scale.position(point.round) * 10
    : first === last ? 500 : 3 + 994 * (point.round - first.round) / (last.round - first.round);
  const streakY = point => 50 - 46 * point.streak / peak;
  const rateY = point => 96 - 0.92 * point.win_rate;
  const line = y => trend.map(point => `${x(point)},${y(point)}`).join(" ");
  const paint = `url(#${id})`;
  return <svg viewBox="0 0 1000 100" preserveAspectRatio="none"
      style={{ position: "absolute", top: scale ? 0 : 24, left: 0, width: "100%", height: scale ? "100%" : "calc(100% - 24px)", zIndex: scale ? 0 : -1, pointerEvents: "none" }}
      role="img" aria-label={`${scale ? "비교" : "전체"} 발동픽 추이 · ${last.round}회 ${Math.abs(last.streak)}연${last.streak > 0 ? "승" : "패"} · 누적 승률 ${last.win_rate}%`}>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="100">
          <stop offset="50%" stopColor={trendColors.win} />
          <stop offset="50%" stopColor={trendColors.loss} />
        </linearGradient>
      </defs>
      <path d="M0 50H1000" stroke="#fff" strokeOpacity=".65" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
      {first !== last && <>
        <polygon points={`${x(first)},50 ${line(streakY)} ${x(last)},50`} fill={paint} fillOpacity=".27" />
        <polyline points={line(streakY)} fill="none" stroke={paint} strokeOpacity=".9" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
        <polyline points={line(rateY)} fill="none" stroke={trendColors.rate} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </>}
      {[streakY, rateY].map((y, i) => <path key={i} d={`M${x(last)} ${y(last)}h0.01`}
        stroke={i ? trendColors.rate : paint} strokeWidth={i ? 4 : 6} strokeLinecap="round" vectorEffect="non-scaling-stroke" />)}
    </svg>;
}

export function TrendLegend() {
  return <Box sx={{ display: "flex", gap: 1, alignItems: "center", fontWeight: 700 }}
      title="전체 발동픽 기준 · 흰 점선은 연승·연패 0 및 승률 50%">
      <span style={{ color: trendColors.win }}>▲ 연승</span>
      <span style={{ color: trendColors.loss }}>▼ 연패</span>
      <span style={{ color: trendColors.rate }}>━ 누적 승률</span>
    </Box>;
}

function TrendPanel({ board, comparison, scale, selected, onSelect }) {
  const { trend, stats, failed } = comparison;
  const last = trend?.at(-1);
  const point = selected == null ? last : trend?.find(item => item.round === selected);
  const empty = failed ? "조회 실패" : !trend ? "조회 중" : "발동픽 대기";
  const { start, end, peak, position, ticks } = scale;
  function inspect(event) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const fraction = (event.clientX - left) / width;
    onSelect(start + Math.round(Math.min(1, Math.max(0, fraction)) * (end - start)));
  }
  return <Box component="section" aria-label={`${board}매 추이`} sx={{ pt: 1, borderTop: "1px solid #303b47" }}>
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1, mb: 1 }}>
      <strong style={{ fontSize: 14 }}>{board}매{comparison.strategy && ` · ${comparison.strategy}`}</strong>
      {stats && <span style={{ color: "#bac6d2" }}>최대 {stats.max_wins}연승 · {stats.max_losses}연패</span>}
      <Box sx={{ ml: "auto", display: "flex", gap: 1, fontWeight: 700 }}>
        {last && <>
          <span>{selected ?? last.round}회</span>
          {point ? <>
            <span style={{ color: point.streak > 0 ? trendColors.win : trendColors.loss }}>
              {Math.abs(point.streak)}연{point.streak > 0 ? "승" : "패"}
            </span>
            <span style={{ color: trendColors.rate }}>승률 {point.win_rate}%</span>
          </> : <span>픽 없음</span>}
        </>}
      </Box>
    </Box>
    <Box onPointerMove={inspect} onPointerDown={inspect} onPointerLeave={() => onSelect(null)}
      sx={{ position: "relative", height: 148, ml: "30px", mr: "44px", mb: "26px",
        fontSize: 11, color: "#aabacb", cursor: "crosshair", touchAction: "pan-y", userSelect: "none" }}>
      {[4, 50, 96].map((top, index) => <Box key={top} sx={{ position: "absolute", top: top + "%",
        width: "100%", borderTop: "1px solid #29353f", lineHeight: "14px" }}>
        <span style={{ position: "absolute", right: "calc(100% + 8px)", top: -8 }}>{[`+${peak}`, 0, -peak][index]}</span>
        <span style={{ position: "absolute", left: "calc(100% + 8px)", top: -8 }}>{[100, 50, 0][index]}%</span>
      </Box>)}
      {ticks.map(round => <Box key={round} sx={{ position: "absolute", top: "4%", bottom: "4%",
        left: position(round) + "%", borderLeft: "1px solid #202c37" }}>
        <span style={{ position: "absolute", top: "calc(100% + 7px)", transform: "translateX(-50%)", whiteSpace: "nowrap" }}>{round}회</span>
      </Box>)}
      {last ? <TrendLines trend={trend} scale={scale} /> :
        <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>{empty}</Box>}
      {selected != null && <Box aria-hidden="true" sx={{ position: "absolute", insetBlock: 0,
        left: position(selected) + "%", borderLeft: "1px dashed #dae6f5", pointerEvents: "none" }} />}
    </Box>
  </Box>;
}

export default function GhTrendComparison({ six, ten }) {
  const [round, setRound] = useState(null);
  const boards = [six, ten];
  const end = Math.max(1, ...boards.map(b => b.stats?.rounds ?? 0));
  const start = Math.min(...boards.map(b => b.trend?.[0]?.round ?? Infinity));
  const first = Number.isFinite(start) ? start : 1;
  const peak = Math.max(1, ...boards.flatMap(b => [b.stats?.max_wins ?? 0, b.stats?.max_losses ?? 0]));
  const position = n => end === first ? 50 : 100 * (n - first) / (end - first);
  const intervals = Math.min(5, end - first);
  const ticks = Array.from({ length: intervals + 1 }, (_, i) => first + Math.round(i * (end - first) / (intervals || 1)));
  const scale = { start: first, end, peak, position, ticks };
  const selected = round >= first && round <= end ? round : null;
  return <Box component="section" aria-label="발동픽 추이 비교" sx={{ border: "1px solid #414951", borderRadius: 1,
    bgcolor: "#080b0f", color: "#edf1f5", px: 1.5, fontSize: 12, fontVariantNumeric: "tabular-nums" }}>
    <Box sx={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 1, py: 1 }}>
      <strong style={{ fontSize: 14 }}>발동픽 추이 비교</strong>
      <TrendLegend />
    </Box>
    {boards.map((comparison, i) => <TrendPanel key={i} board={i === 0 ? 6 : 10}
      comparison={comparison} scale={scale} selected={selected} onSelect={setRound} />)}
  </Box>;
}
