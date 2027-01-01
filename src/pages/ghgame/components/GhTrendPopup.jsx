import { useLayoutEffect, useRef, useState } from "react";
import { Box } from "@mui/material";

const cell = 15;
const width = 520;
const height = 190;
const hit = "#37d677";
const miss = "#ffdc45";
const ink = "#152538";

// 차트 기준 상대 위치를 저장해 페이지가 스크롤되거나 상단 내용이 바뀌어도 함께 이동한다.
function fit(panel, left, top) {
  const anchor = panel.parentElement;
  const pageTop = anchor.getBoundingClientRect().top + window.scrollY;
  return {
    left: Math.max(0, Math.min(left, anchor.clientWidth - panel.offsetWidth)),
    top: Math.max(-pageTop, top),
  };
}

function Summary({ summary, streak, stats }) {
  const lines = [
    ["전체", `${summary.total}전`],
    ["적중", `${summary.wins}승`, hit],
    ["미적중", `${summary.losses}패`, miss],
    ["진행", streak ? `${Math.abs(streak)}${streak > 0 ? "H" : "M"}` : "–", "#e6e4ff"],
    ["최대 연승", `${stats.max_wins}H`, hit],
    ["최대 연패", `${stats.max_losses}M`, miss],
  ];
  return <Box sx={{ display: "grid", alignContent: "space-evenly", px: 0.625, bgcolor: "#f0f4f8",
    borderRight: "1px solid #dbe2ea", overflowY: "auto", fontSize: 10.5 }}>
    {lines.map(([label, value, bg]) => (
      <Box key={label} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span>{label}</span>
        <Box component="strong" sx={{ textAlign: "center", minWidth: 32, bgcolor: bg, borderRadius: "3px", py: "2px" }}>{value}</Box>
      </Box>
    ))}
  </Box>;
}

function TrendRoad({ trend, coords }) {
  const viewport = useRef(null);
  const last = trend.at(-1);
  useLayoutEffect(() => {
    const el = viewport.current;
    const latest = el.lastElementChild;
    if (!latest) return;
    if (latest.offsetLeft < el.scrollLeft) el.scrollLeft = latest.offsetLeft;
    else if (latest.offsetLeft + latest.offsetWidth > el.scrollLeft + el.clientWidth)
      el.scrollLeft = latest.offsetLeft + latest.offsetWidth - el.clientWidth;
  }, [last.round, last.streak, coords]);

  const size = 21;
  return <Box ref={viewport} role="group" aria-label="적중·미적중 빅로드" sx={{
    position: "relative", display: "grid", gridTemplateRows: `repeat(6, ${size}px)`,
    gridAutoColumns: size + "px", overflow: "auto", scrollbarWidth: "thin",
    mx: "4px", mb: "9px",
    backgroundImage: "linear-gradient(to right, #dce4ed 1px, transparent 1px), linear-gradient(#dce4ed 1px, transparent 1px)",
    backgroundSize: `${size}px ${size}px`, backgroundAttachment: "local",
  }}>
    {trend.map(({ round, streak }, i) => {
      const [row, col] = coords[i];
      return <Box key={round} title={`${round}회 · ${Math.abs(streak)}${streak > 0 ? "연승" : "연패"}`}
        sx={{ gridRow: row + 1, gridColumn: col + 1, placeSelf: "center", borderRadius: "50%",
          width: 18, height: 18, lineHeight: "18px", textAlign: "center", fontSize: 10,
          fontWeight: 700, bgcolor: streak > 0 ? hit : miss }}>{round}</Box>;
    })}
  </Box>;
}

function TrendChart({ trend, stats, road }) {
  const peak = Math.max(stats.max_wins, stats.max_losses);
  const runs = stats.runs || [];
  return <Box sx={{ position: "relative", display: "grid", minWidth: 0, minHeight: 0,
    gridTemplateRows: "minmax(0, 1fr)", pt: road || (runs.length && peak >= 9) ? "24px" : 0 }}>
    {road ? <TrendRoad trend={trend} coords={road} /> : <StreakGrid trend={trend} stats={stats} />}
    {runs.length > 0 && <Box role="group" aria-label="연승·연패별 횟수" sx={{
      position: "absolute", left: road ? 8 : 31, right: 5, bottom: road ? "calc(100% - 21px)" : `min(calc(100% - 24px), ${(peak + 1) * cell}px)`,
      display: "flex", gap: "7px", overflowX: "auto", scrollbarWidth: "thin", whiteSpace: "nowrap",
      fontSize: 12, fontWeight: 600, lineHeight: "18px",
    }}>
      {runs.map(({ streak, count }) => (
        <span key={streak} title={`${Math.abs(streak)}${streak > 0 ? "연승" : "연패"} ${count}회`}
          style={{ color: streak > 0 ? "#00A627" : "#EB9700" }}>
          {Math.abs(streak)}{streak > 0 ? "H" : "M"}-{count}
        </span>
      ))}
    </Box>}
  </Box>;
}

function StreakGrid({ trend, stats }) {
  const viewport = useRef(null);
  const last = trend.at(-1);
  const rows = Math.max(9, stats.max_wins, stats.max_losses);
  // 서버의 연속 횟수가 1로 시작할 때마다 다음 열에 배치한다.
  const columns = [];
  for (const point of trend) {
    if (Math.abs(point.streak) === 1) columns.push([]);
    columns.at(-1).push(point);
  }

  useLayoutEffect(() => {
    const el = viewport.current;
    el.scrollLeft = el.scrollWidth;
    el.scrollTop = el.scrollHeight - Math.max(el.clientHeight, Math.abs(last.streak) * cell + 5);
  }, [last.round, last.streak]);

  return <Box ref={viewport} sx={{ overflow: "auto", minWidth: 0, scrollbarWidth: "thin" }}>
    <Box sx={{ display: "flex", alignItems: "end", position: "relative", width: "max-content",
      minWidth: "100%", height: rows * cell + 6, minHeight: "100%", boxSizing: "border-box",
      background: `repeating-linear-gradient(to top, #e1e7ee 0 1px, transparent 1px ${cell}px)` }}>
      <Box aria-hidden="true" sx={{ position: "sticky", left: 0, zIndex: 2, bgcolor: "#f5f7fa",
        width: 19, textAlign: "center", color: "#526277", fontSize: 10, lineHeight: `${cell}px` }}>
        {Array.from({ length: rows }, (_, i) => <div key={i}>{rows - i}</div>)}
      </Box>
      {columns.map(column => (
        <Box key={column[0].round} sx={{ display: "flex", flexDirection: "column-reverse" }}>
          {column.map(({ round, streak }) => (
            <Box key={round} title={`${round}회 · ${Math.abs(streak)}${streak > 0 ? "연승" : "연패"}`}
              sx={{ width: cell, height: cell, textAlign: "center", lineHeight: `${cell}px`,
                bgcolor: streak > 0 ? hit : miss, fontWeight: 700, fontSize: 10,
                boxShadow: "inset -1px -1px #ffffff9c" }}>{round}</Box>
          ))}
        </Box>
      ))}
      {[[stats.max_wins, "#00823c"], [stats.max_losses, "#d88b00"]].map(([level, color], i) =>
        level > 0 && <Box key={color} aria-hidden="true" sx={{ position: "absolute", left: 19, right: 0,
          bottom: level * cell, height: 2, pointerEvents: "none",
          background: `linear-gradient(to right, ${color} 0 5px, transparent 5px) 0 0 / 12px 2px repeat-x`,
          backgroundPositionX: i && stats.max_wins === stats.max_losses ? "6px" : "0px" }} />)}
    </Box>
  </Box>;
}

export default function GhTrendPopup({ board, comparison, front, onFront }) {
  const { summary, stats, trend, failed, strategy, toggleGraph } = comparison;
  const modeKey = `gh-trend:${board}:view`;
  const [roadMode, setRoadMode] = useState(() => sessionStorage.getItem(modeKey) === "road");
  function toggleView() {
    sessionStorage.setItem(modeKey, roadMode ? "graph" : "road");
    setRoadMode(!roadMode);
  }
  const panel = useRef(null);
  const drag = useRef(null);
  const key = `gh-trend:${board}:chart-position`;
  const [position, setPosition] = useState(() => JSON.parse(sessionStorage.getItem(key)));
  useLayoutEffect(() => {
    const element = panel.current;
    const resize = () => setPosition(pos => {
      if (!pos) return null;
      const next = fit(element, pos.left, pos.top);
      return next.left === pos.left && next.top === pos.top ? pos : next;
    });
    const observer = new ResizeObserver(resize);
    observer.observe(element.parentElement);
    resize();
    return () => observer.disconnect();
  }, []);

  function start(event) {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const rect = panel.current.getBoundingClientRect();
    drag.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
  function move(event) {
    if (!drag.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const anchor = panel.current.parentElement.getBoundingClientRect();
    const next = fit(panel.current, event.clientX - anchor.left - drag.current.x,
      event.clientY - anchor.top - drag.current.y);
    drag.current.position = next;
    setPosition(next);
  }
  function finish() {
    if (drag.current?.position) sessionStorage.setItem(key, JSON.stringify(drag.current.position));
    drag.current = null;
  }

  const title = `${board}매 그래프`;
  return <Box role="dialog" aria-label={title} ref={panel} style={position} onPointerDown={() => onFront(board)}
    sx={{ position: position ? "absolute" : "relative", flexShrink: 0, zIndex: theme => theme.zIndex.drawer + (front ? 2 : 1),
      width, height, maxWidth: "100%", maxHeight: "calc(100dvh - 12px)", boxSizing: "border-box",
      display: "grid", gridTemplateRows: "28px minmax(0, 1fr)", overflow: "hidden", bgcolor: "#fff",
      color: ink, borderRadius: 2, border: "1px solid #536171", boxShadow: 10, fontVariantNumeric: "tabular-nums" }}>
    <Box sx={{ display: "flex", bgcolor: "#25313f", color: "#fff", alignItems: "center" }}>
      <Box onPointerDown={start} onPointerMove={move} onLostPointerCapture={finish}
        sx={{ display: "flex", alignItems: "center", gap: 1, flex: 1, minWidth: 0, height: "100%", px: 1.5,
          touchAction: "none", userSelect: "none", cursor: "grab", "&:active": { cursor: "grabbing" }, fontSize: 12 }}>
        <span aria-hidden="true" style={{ color: "#abc1d7" }}>⠿</span>
        <strong style={{ whiteSpace: "nowrap" }}>{title}</strong>
        <Box component="span" sx={{ color: "#c5d4e5", fontSize: 12, overflow: "hidden",
          textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{strategy}</Box>
        {summary && <strong style={{ marginLeft: "auto" }}>{summary.win_rate}%</strong>}
      </Box>
      <Box component="button" type="button" onClick={toggleView}
        sx={{ px: 1, height: 21, borderRadius: "4px", border: "1px solid #8197ad",
          bgcolor: "#354b61", color: "#fff", fontSize: 11, fontWeight: 700, cursor: "pointer",
          "&:hover": { bgcolor: "#476583" } }}>
        {roadMode ? "그래프" : "빅로드"}
      </Box>
      <Box component="button" type="button" aria-label={`${title} 닫기`} onClick={toggleGraph}
        sx={{ width: 28, height: 28, background: "transparent", color: "inherit", border: 0,
          fontSize: 18, cursor: "pointer", "&:hover": { bgcolor: "#455569" } }}>×</Box>
    </Box>
    {summary && stats && trend ? (
      <Box sx={{ display: "grid", gridTemplateColumns: "90px minmax(0, 1fr)", minHeight: 0, gridTemplateRows: "minmax(0, 1fr)" }}>
        <Summary summary={summary} streak={trend.at(-1)?.streak} stats={stats} />
        {trend.length ? <TrendChart trend={trend} stats={stats} road={roadMode ? comparison.trendRoad : null} /> : <Empty>발동픽 대기</Empty>}
      </Box>
    ) : <Empty>{failed ? "조회 실패" : "조회 중"}</Empty>}
  </Box>;
}

function Empty({ children }) {
  return <Box sx={{ display: "grid", placeItems: "center", fontSize: 13, color: "#526277" }}>{children}</Box>;
}
