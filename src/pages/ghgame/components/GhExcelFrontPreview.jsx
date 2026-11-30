import { useState } from "react";
import { Box } from "@mui/material";
import GhSlotPickSource from "./GhSlotPickSource";

const previewTitle = "화면 배치 미리보기 · 기능 연결 예정";
const previewCheckSx = {
  appearance: "none", margin: 0, width: 14, height: 14, flexShrink: 0,
  border: "2px solid #484d53", borderRadius: "2px", backgroundColor: "#0b0e12",
  display: "inline-grid", placeItems: "center", cursor: "pointer",
  "&:checked": { backgroundColor: "#1565c0", borderColor: "#64b5f6" },
  "&:checked::after": {
    content: '""', width: 4, height: 7, border: "solid #fff",
    borderWidth: "0 2px 2px 0", transform: "translateY(-1px) rotate(45deg)",
  },
  "&:focus-visible": { outline: "2px solid #90caf9", outlineOffset: 2 },
  "@media (forced-colors: active)": { appearance: "auto" },
};
const fieldSx = {
  width: 34, height: 21, boxSizing: "border-box", border: "1px solid #59616d",
  backgroundColor: "#16213e", color: "#c5cbd3", textAlign: "center", fontSize: 11,
  "&:disabled": { opacity: 1, WebkitTextFillColor: "#c5cbd3" },
};

function PreviewNumberInput({ label, disabled, readOnly, value, defaultValue, onValueChange, onBlur }) {
  return <Box
    component="input"
    type="text"
    inputMode="numeric"
    aria-label={label}
    placeholder="—"
    disabled={disabled}
    readOnly={readOnly}
    value={value}
    defaultValue={defaultValue}
    onBlur={onBlur}
    onChange={(event) => {
      const field = event.currentTarget;
      field.value = field.value.replace(/[^0-9]/g, "");
      onValueChange?.(field.value);
    }}
    sx={{ ...fieldSx, "&:disabled": { opacity: 0.45 } }}
  />;
}

function PreviewCheck({ label, color = "#fff", checked, onChange, disabled }) {
  return <Box component="label" title={onChange ? undefined : previewTitle} sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, whiteSpace: "nowrap", color, fontSize: 11 }}>
    <Box component="input" type="checkbox" aria-label={label} checked={checked} onChange={onChange} disabled={disabled}
      sx={{ ...previewCheckSx, "&:disabled": { opacity: 0.5, cursor: "default" } }} />
    <Box component="span" sx={{ minWidth: 30, textAlign: "center", backgroundColor: "#080a0d" }}>{label}</Box>
  </Box>;
}

const pickFilters = ["D", "G", "T", "J"];
const wagerSideColors = { P: "#1565d8", B: "#f44336" };

export function GhExcelStrategyTiles({ directions, sixOnePick, strategyStreaks }) {
  const rows = [
    [["D", "#ff0000"], ["G", "#004e9a"], ["T", "#ff0000"], ["J", "#fff"], ["2LINE", "#ff0000"]],
    [["PJ", "#fff"], ["BJ", "#fff"], ["PBJ5", "#fff"], ["99Z", "#fff"], ["6-1H", "#fff"]],
    [["AP", "#6373ba"], ["AB", "#6373ba"], ["", "#6373ba"], ["", "#6373ba"], ["", "#6373ba"]],
  ];
  return <Box aria-label="엑셀 전략 표시판" sx={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: "6px", mb: "10px", width: "100%", minWidth: 372 }}>
    {rows.flat().map(([label, defaultBackground], index) => {
      const showsStreak = pickFilters.includes(label) || label === "6-1H";
      const direction = label === "6-1H" ? sixOnePick : directions?.[label];
      const backgroundColor = showsStreak ? wagerSideColors[direction] ?? "#fff" : defaultBackground;
      const value = (showsStreak ? strategyStreaks?.[label] : direction) ?? "—";
      return <Box key={index} sx={{
        height: 22, borderRadius: "4px", backgroundColor,
        color: backgroundColor === "#fff" ? "#111" : backgroundColor === "#6373ba" ? "#101cff" : "#fff",
        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700,
        whiteSpace: "nowrap",
      }}>{label}{(showsStreak || ["PJ", "BJ", "AP", "AB"].includes(label))
        ? ` - ${value}` : ""}</Box>;
    })}
  </Box>;
}

const conditionTileSx = { display: "flex", alignItems: "center", gap: 0.5, minWidth: 0, fontSize: 10, color: "#eee", whiteSpace: "nowrap" };

export function GhExcelSaveButton({ label, disabled, onClick }) {
  return <Box component="button" type="button" aria-label={label} disabled={disabled} onClick={onClick}
    sx={{
      display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
      minWidth: 44, minHeight: 23, boxSizing: "border-box", px: 0.75, py: 0,
      border: "1px solid #ef5350", borderRadius: 0.5, backgroundColor: "#b71c1c",
      color: "#fff", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap", cursor: "pointer",
      "&:hover:not(:disabled)": { backgroundColor: "#c62828" },
      "&:focus-visible": { outline: "2px solid #ff8a80", outlineOffset: 2 },
      "&:disabled": { backgroundColor: "#602626", borderColor: "#955252", color: "#e5c0c0", cursor: "default" },
    }}>저장</Box>;
}

export function GhExcelPickupControls({ mode, source, count, disabled, remaining, onChange, onSave, saveDisabled }) {
  const editing = mode === "pickup";
  return <Box aria-label="엑셀 픽받기 조건" title={remaining > 0 ? `픽받기 ${remaining}회 남음` : undefined}
    sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
    <Box component="select" disabled={!editing || disabled} aria-label="받을 픽 세션" value={source}
      onChange={(event) => onChange({ source: event.target.value })} sx={fieldSx}>
      <option value="">—</option>
      {["D", "G", "T", "P", "B"].map((pick) => <option key={pick}>{pick}</option>)}
    </Box>
    <Box component="label" sx={conditionTileSx}>
      <PreviewNumberInput label="픽받기 횟수" disabled={!editing || disabled} value={count}
        onValueChange={(value) => onChange({ count: value })} /><span>회 픽받기</span>
    </Box>
    {editing && <GhExcelSaveButton label="픽받기 설정 저장" disabled={saveDisabled || disabled} onClick={onSave} />}
  </Box>;
}

export function GhExcelLineControl({ value, max, onChange }) {
  const [draft, setDraft] = useState(null);
  return <Box component="label" sx={conditionTileSx}>
    <PreviewNumberInput label="라인유지 횟수" value={draft ?? String(value)}
      onValueChange={(input) => {
        setDraft(input);
        const rows = Number(input);
        if (Number.isInteger(rows) && rows >= 1 && rows <= max) onChange(rows);
      }}
      onBlur={() => setDraft(null)} /><span>라인유지</span>
  </Box>;
}

export function GhExcelRecentControls({ mode, onModeChange, recentRounds, onRecentRoundsChange,
  pickupEnabled, pickupDisabled, onPickupEnabledChange, stopEnabled, stopDisabled, onStopEnabledChange, losses, onLossesChange }) {
  return <Box aria-label="엑셀 최근회차 조건" title={mode === "stop" ? "Gobhit 최근 배팅 결과의 패배 횟수로 정지합니다. 무배팅·타이는 제외합니다." : undefined} sx={{
    display: "flex", alignItems: "center", justifyContent: "space-between",
    gap: 0.5, minHeight: 27, boxSizing: "border-box", pl: 0.5,
  }}>
      {mode === "pickup"
        ? <Box component="input" type="checkbox" aria-label="픽받기 조건 사용" checked={pickupEnabled}
          disabled={pickupDisabled} onChange={(event) => onPickupEnabledChange(event.target.checked)} sx={previewCheckSx} />
        : <Box component="input" type="checkbox" aria-label="최근회차 조건 사용" checked={stopEnabled}
          disabled={stopDisabled} onChange={(event) => onStopEnabledChange(event.target.checked)} sx={previewCheckSx} />}
      <Box role="group" aria-label="최근회차 동작" sx={{ display: "flex", flex: "0 0 78px", gap: "2px" }}>
        {[["stop", "정지"], ["pickup", "픽받기"]].map(([key, label]) => (
          <Box key={key} component="button" type="button" aria-pressed={mode === key} onClick={() => onModeChange(key)} sx={{
            flex: 1, minWidth: 0, height: 21, px: 0.25, fontSize: 10, fontWeight: 700, whiteSpace: "nowrap", cursor: "pointer",
            color: "#edf1f5", backgroundColor: mode === key ? "#16365c" : "#101318",
            border: `1px solid ${mode === key ? "#64b5f6" : "#59616d"}`, borderRadius: "2px",
            "&:focus-visible": { outline: "2px solid #90caf9", outlineOffset: 2 },
          }}>{label}</Box>
        ))}
      </Box>
      <Box component="label" sx={conditionTileSx}>
        <PreviewNumberInput label="최근회차 수" value={recentRounds} disabled={mode === "pickup" ? pickupDisabled : stopDisabled}
          onValueChange={onRecentRoundsChange} /><span>최근회차</span>
      </Box>
      <Box component="label" sx={conditionTileSx}>
        <PreviewNumberInput label="패배 횟수" value={losses} disabled={mode === "pickup" ? pickupDisabled : stopDisabled} onValueChange={onLossesChange} /><span>패 일때</span>
      </Box>
      <Box component="label" sx={conditionTileSx}>
        <PreviewNumberInput label="정지 횟수" value={recentRounds} readOnly disabled={mode === "pickup"} /><span>회 정지</span>
      </Box>
  </Box>;
}

const wildStrengthLabels = [["strong", "강"], ["medium", "중"], ["weak", "약"]];

export function GhExcelPickFilters({ pickSourceController, wildStrengths = [] }) {
  const selectedSource = pickSourceController.settings;
  const sixOneSelected = selectedSource?.source === "TN999" && selectedSource.cycle_mode === "61-H";
  return <Box aria-label="엑셀 픽 조건 선택" sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 0.75, width: "100%", minHeight: 31, py: 0.5, borderBottom: "1px solid #303842" }}>
    <GhSlotPickSource controller={pickSourceController} checkSx={previewCheckSx} fieldSx={fieldSx}>
      {({ settings, unavailable, save }) => {
        const selected = settings?.cycle_strategies ?? [];
        const modeDisabled = unavailable || settings?.source !== "TN999";
        const modeChecked = settings?.source === "TN999" && settings?.cycle_enabled === true;
        return <>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            <Box component="input" type="checkbox" aria-label="N회 픽 조건" sx={previewCheckSx}
              checked={modeChecked} disabled={modeDisabled || !settings?.cycle_mode}
              onChange={(event) => save({ action: "enable", enabled: event.target.checked })} />
            <Box component="select" aria-label="픽 구간" value={settings?.source === "TN999" ? settings.cycle_mode ?? "" : ""}
              disabled={modeDisabled || modeChecked} onChange={(event) => save({ action: "mode", mode: event.target.value })}
              sx={{ ...fieldSx, width: 74, backgroundColor: "#050709" }}>
              <option value="" disabled>구간 선택</option>
              {["31-H", "41-H", "51-H", "61-H"].map((mode) => <option key={mode}>{mode}</option>)}
            </Box>
          </Box>
          <PreviewCheck label="전체" checked={!sixOneSelected && selected.length === pickFilters.length}
            disabled={modeDisabled || sixOneSelected}
            onChange={(event) => save({ action: "strategies", strategies: event.target.checked ? pickFilters : [] })} />
          {pickFilters.map((label) => (
            <PreviewCheck key={label} label={label} checked={!sixOneSelected && selected.includes(label)}
              disabled={modeDisabled || sixOneSelected}
              onChange={(event) => save({ action: "strategies", strategies: event.target.checked ? [...selected, label] : selected.filter((item) => item !== label) })} />
          ))}
        </>;
      }}
    </GhSlotPickSource>
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: "3px", flexShrink: 0 }}>
      <PreviewCheck label="와일드" color="#ff3030" />
      <Box role="group" aria-label="와일드 강·중·약 표시" sx={{ display: "inline-flex", gap: "2px" }}>
        {wildStrengthLabels.map(([strength, label]) => {
          const active = wildStrengths.includes(strength);
          return <Box component="span" key={strength} data-active={active} title={`와일드 ${label} ${active ? "발동" : "대기"}`}
            sx={{ minWidth: 15, px: "2px", border: "1px solid", borderColor: active ? "#ff4848" : "#303842",
              backgroundColor: active ? "#731b20" : "#080a0d", color: active ? "#fff" : "#e57373", fontSize: 10,
              fontWeight: active ? 700 : 400, textAlign: "center", whiteSpace: "nowrap" }}>{label}</Box>;
        })}
      </Box>
    </Box>
  </Box>;
}
