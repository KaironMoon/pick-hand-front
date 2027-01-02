import { Box } from "@mui/material";
import { patternColor, patternNames } from "./roadPattern";

export function RoadPatterns({ label, patterns, settings, readOnly, controls = true, compact = false }) {
  const { minimum, status, save } = settings;
  return <>
    <Box role="group" aria-label={label + " 패턴 감지"} sx={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
      {Object.entries(patternNames).map(([code, name]) => {
        const detected = !!(patterns?.[code] ?? patterns?.[minimum]?.[code])?.length;
        const title = name + (detected ? " 감지" : " 미감지");
        const key = code === "T" || code === "BL" ? code + minimum : code;
        const hits = patterns?.hit_streaks?.[key];
        const pick = patterns?.next_picks?.[key];
        const pickTitle = pick && `${name} ${pick.color === "G" ? "초록점" : "황점"} ${pick.side}픽`;
        return <Box key={code} sx={{ display: "grid", gridTemplateRows: compact ? "16px 19px" : "20px 26px", gap: "3px",
          width: compact ? 44 : 54, boxSizing: "border-box", p: "3px", bgcolor: pick ? "#171a20" : "#121418", borderRadius: "5px" }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: hits ? "space-between" : "center" }}>
            <Box component="span" role="img" aria-label={title} title={title}
              sx={{ display: "grid", placeItems: "center", width: compact ? 19 : 23, height: compact ? 16 : 20,
                boxSizing: "border-box", fontSize: compact ? 10 : 12, borderRadius: "3px", border: "1px solid",
                borderColor: detected ? patternColor(code) : "#626975", bgcolor: detected ? patternColor(code) : "#171a20",
                color: detected ? "#21123b" : "#abb2bf" }}>{code}</Box>
            {hits > 0 && <Box component="span" aria-label={`${name} ${hits}연속 적중`}
              sx={{ color: "#32cd32", fontSize: hits >= 10 ? 11 : 12, lineHeight: "16px" }}>{hits}H</Box>}
          </Box>
          {pick && <Box component="span" role="img" aria-label={pickTitle} title={pickTitle}
            sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "5px",
              bgcolor: pick.side === "B" ? "#df2922" : "#1260f2", borderRadius: "5px",
              color: "#fff", font: compact ? "900 15px/1 Arial, sans-serif" : "900 20px/1 Arial, sans-serif" }}>
            <Box component="span" aria-hidden="true" sx={{ width: 10, height: 10, borderRadius: "50%",
              bgcolor: pick.color === "G" ? "#32dc63" : "#ffe52a", boxShadow: "0 0 0 1px #0006" }} />
            {pick.side}
          </Box>}
        </Box>;
      })}
    </Box>
    {controls && <Box role="group" aria-label={label + " 빅로드 패턴"} sx={{ display: "flex", gap: 1 }}>
      {[3, 4].map(size => (
        <Box component="label" key={size} sx={{ display: "flex", alignItems: "center", gap: 0.25,
          fontSize: compact ? 11 : 13, cursor: "pointer", minHeight: 26 }}>
          <input type="checkbox" checked={minimum === size}
            disabled={readOnly || (status !== "ready" && status !== "saveError")}
            onChange={event => save(event.target.checked ? size : null)}
            style={{ margin: 0, cursor: "pointer", accentColor: "#1565c0", colorScheme: "dark" }} />
          {size}볼패턴
        </Box>
      ))}
    </Box>}
  </>;
}

export function PatternError({ settings }) {
  const { status, retry } = settings;
  return <>
    {status === "loadError" && <Box role="alert" sx={{ color: "#ffb74d", mb: 1 }}>
      패턴 설정을 불러오지 못했습니다. <button type="button" onClick={retry}>다시 시도</button>
    </Box>}
    {status === "saveError" && <Box role="alert" sx={{ color: "#ffb74d", mb: 1 }}>
      패턴 설정을 저장하지 못했습니다. 다시 선택해 주세요.
    </Box>}
  </>;
}
