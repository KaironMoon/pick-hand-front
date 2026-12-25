import { useState } from "react";
import { Box } from "@mui/material";
import GhControlCheckbox from "./GhControlCheckbox";
import GhSlotPickSource from "./GhSlotPickSource";

const previewTitle = "화면 배치 미리보기 · 기능 연결 예정";
const fieldSx = {
  width: 34, height: 21, boxSizing: "border-box", border: "1px solid #59616d",
  backgroundColor: "#16213e", color: "#c5cbd3", textAlign: "center", fontSize: 11,
  "&:disabled": { opacity: 1, WebkitTextFillColor: "#c5cbd3" },
};

const dimmableFieldSx = { ...fieldSx, "&:disabled": { opacity: 0.45 } };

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
    onKeyDown={(event) => { if (onBlur && event.key === "Enter") event.currentTarget.blur(); }}
    onChange={(event) => {
      const field = event.currentTarget;
      field.value = field.value.replace(/[^0-9]/g, "");
      onValueChange?.(field.value);
    }}
    sx={dimmableFieldSx}
  />;
}

function PreviewCheck({ label, ariaLabel = label, color = "#fff", checked, onChange, disabled }) {
  return <Box component="label" title={onChange ? undefined : previewTitle} sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, whiteSpace: "nowrap", color, fontSize: 11 }}>
    <GhControlCheckbox aria-label={ariaLabel} checked={checked} onChange={onChange} disabled={disabled} />
    <Box component="span" sx={{ minWidth: 30, textAlign: "center", backgroundColor: "#080a0d" }}>{label}</Box>
  </Box>;
}

const pickFilters = ["D", "G", "T", "J", "61"];
const additionalFilters = ["3J", "12", "P7", "B7", "3YJ", "32T", "DGT", "2J"];
const tileLabels = [...pickFilters, ...additionalFilters, "", ""];
const selectableFilters = [...pickFilters, ...additionalFilters];
const wagerSideColors = { P: "#1565d8", B: "#f44336" };

export function GhExcelStrategyTiles({ directions, sixOnePick, strategyStreaks }) {
  return <Box aria-label="엑셀 전략 표시판" sx={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: "6px", mb: "10px", width: "100%", minWidth: 372 }}>
    {tileLabels.map((label, index) => {
      const showsStreak = selectableFilters.includes(label);
      const direction = label === "61" ? sixOnePick : directions?.[label];
      const backgroundColor = (showsStreak && wagerSideColors[direction]) || "#fff";
      return <Box key={label || index} aria-hidden={label ? undefined : true} sx={{
        height: 22, borderRadius: "4px", backgroundColor,
        color: backgroundColor === "#fff" ? "#111" : "#fff",
        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700,
        whiteSpace: "nowrap",
      }}>{label}{showsStreak && ` - ${strategyStreaks?.[label === "61" ? "61H" : label] ?? "—"}`}</Box>;
    })}
  </Box>;
}

const conditionTileSx = { display: "flex", alignItems: "center", gap: 0.5, minWidth: 0, fontSize: 10, color: "#eee", whiteSpace: "nowrap" };

export function GhExcelPickupControls({ mode, source, count, disabled, remaining, onCountChange, onNumberBlur, onSourceChange, pickSourceController }) {
  const editing = mode === "pickup";
  const { settings, unavailable, save } = pickSourceController;
  const reversed = !!settings?.policy?.reverse_final_pick;
  return <Box aria-label="엑셀 픽받기 조건" title={remaining > 0 ? `픽받기 ${remaining}회 남음` : undefined}
    sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
    <Box component="select" disabled={!editing || disabled} aria-label="받을 픽 세션" value={source}
      onChange={(event) => onSourceChange(event.target.value)} sx={dimmableFieldSx}>
      <option value="">—</option>
      {["D", "G", "T", "P", "B"].map((pick) => <option key={pick}>{pick}</option>)}
    </Box>
    <Box component="label" sx={conditionTileSx}>
      <PreviewNumberInput label="픽받기 횟수" disabled={!editing || disabled} value={count}
        onBlur={onNumberBlur} onValueChange={onCountChange} /><span>회 픽받기</span>
    </Box>
    <Box component="button" type="button" aria-pressed={reversed} title="최종 픽 반대로 주기"
      disabled={unavailable || settings?.source !== "TN999"}
      onClick={() => save({ action: "policy", policy: { reverse_final_pick: !reversed } })} sx={{
      height: 21, minWidth: 66, border: "1px solid #c9a62a", borderRadius: "4px",
      backgroundColor: reversed ? "#ffdf35" : "#26282c", color: reversed ? "#513900" : "#ffe277",
      fontSize: 11, fontWeight: 700, whiteSpace: "nowrap", cursor: "pointer",
      "&:disabled": { opacity: 0.6, cursor: "default" },
    }}>전체 Z</Box>
  </Box>;
}

export function GhExcelLineControl({ value, max, onChange, disabled }) {
  const [draft, setDraft] = useState(null);
  return <Box component="label" sx={conditionTileSx}>
    <PreviewNumberInput label="라인유지 횟수" value={disabled ? (value ?? "") : (draft ?? value ?? "")} disabled={disabled}
      onValueChange={async (input) => {
        setDraft(input);
        const rows = Number(input);
        if (Number.isInteger(rows) && rows >= 1 && rows <= max && rows !== value) {
          await onChange(rows);
          setDraft(null);
        }
      }}
      onBlur={() => setDraft(null)} /><span>라인유지</span>
  </Box>;
}

export function GhExcelRecentControls({ mode, onModeChange, modesDisabled, recentRounds, losses, stopCount,
  enabled, disabled, enableDisabled, onEnabledChange, onNumberBlur, onChange }) {
  return <Box aria-label="엑셀 최근회차 조건" title={mode === "stop" ? "Gobhit 최근 배팅 결과의 패배 횟수로 정지합니다. 무배팅·타이는 제외합니다." : undefined} sx={{
    display: "flex", alignItems: "center", justifyContent: "flex-start",
    gap: 0.375, minHeight: 27, boxSizing: "border-box",
  }}>
      <GhControlCheckbox aria-label="정지 / 픽받기 사용" data-recent-action
        checked={enabled} disabled={enableDisabled} onChange={(event) => onEnabledChange(event.target.checked)} />
      <Box role="group" aria-label="최근회차 동작" sx={{ display: "flex", flex: "0 0 78px", gap: "2px" }}>
        {[["stop", "정지"], ["pickup", "픽받기"]].map(([key, label]) => (
          <Box key={key} component="button" type="button" data-recent-action aria-pressed={mode === key} disabled={modesDisabled} onClick={() => onModeChange(key)} sx={{
            flex: 1, minWidth: 0, height: 21, px: 0.25, fontSize: 10, fontWeight: 700, whiteSpace: "nowrap", cursor: "pointer",
            color: "#edf1f5", backgroundColor: mode === key ? "#16365c" : "#101318",
            border: `1px solid ${mode === key ? "#64b5f6" : "#59616d"}`, borderRadius: "2px",
            "&:focus-visible": { outline: "2px solid #90caf9", outlineOffset: 2 },
          }}>{label}</Box>
        ))}
      </Box>
      <Box component="label" sx={conditionTileSx}>
        <PreviewNumberInput label="최근회차 수" value={recentRounds} disabled={disabled} onBlur={onNumberBlur}
          onValueChange={(recent_rounds) => onChange({ recent_rounds })} /><span>최근회차</span>
      </Box>
      <Box component="label" sx={conditionTileSx}>
        <PreviewNumberInput label="패배 횟수" value={losses} disabled={disabled} onBlur={onNumberBlur} onValueChange={(losses) => onChange({ losses })} /><span>패 일때</span>
      </Box>
      <Box component="label" sx={conditionTileSx}>
        <PreviewNumberInput label="정지 횟수" value={stopCount} disabled={disabled || mode === "pickup"}
          onBlur={onNumberBlur} onValueChange={(count) => onChange({ count })} /><span>회 정지</span>
      </Box>
  </Box>;
}

const wildStrengthLabels = [["strong", "강"], ["medium", "중"], ["weak", "약"]];

function PolicyCount({ label, value, disabled, onSave }) {
  return <Box component="input" type="number" min={1} step={1} aria-label={label}
    defaultValue={value} key={value} disabled={disabled} sx={{ ...dimmableFieldSx, width: 46 }}
    onKeyDown={(event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        event.currentTarget.blur();
      }
    }}
    onBlur={async (event) => {
      const field = event.currentTarget;
      const count = field.valueAsNumber;
      if (!Number.isSafeInteger(count) || count < 1 || (count !== value && !await onSave(count))) {
        field.value = String(value);
      }
    }} />;
}

export function GhPickPriorityControls({ policy = {}, disabled, save, waitingWins }) {
  const update = patch => save({ action: "policy", policy: patch });
  const rowStyle = { display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" };
  const labelStyle = { ...conditionTileSx, fontSize: 11 };
  return <Box aria-label="TN999 공통 픽 설정" sx={{ gridColumn: "1 / -1", display: "grid", gap: 0.75 }}>
    <Box sx={rowStyle}>
      <Box component="label" sx={labelStyle}><GhControlCheckbox checked={!!policy.prefer_enabled}
        disabled={disabled} onChange={e => update({ prefer_enabled: e.target.checked })} />조건 발동 시 최우선</Box>
      <Box component="select" aria-label="최우선 픽" sx={{ ...fieldSx, width: 64 }} value={policy.preferred ?? "DGT"}
        disabled={disabled} onChange={e => update({ preferred: e.target.value })}>
        {selectableFilters.map(key => <option key={key}>{key}</option>)}
      </Box>
    </Box>
    <Box sx={rowStyle}>
      <Box component="label" sx={labelStyle}><GhControlCheckbox checked={!!policy.reverse}
        disabled={disabled} onChange={e => update({ reverse: e.target.checked })} />지정된 섹션 픽 반대로 주기</Box>
      <Box component="label" sx={labelStyle}><GhControlCheckbox checked={!!policy.wait_enabled}
        disabled={disabled} onChange={e => update({ wait_enabled: e.target.checked })} />연패 후 대기</Box>
      <Box component="label" sx={labelStyle}><PolicyCount label="대기 시작 연패 횟수" value={policy.losses ?? 3}
        disabled={disabled} onSave={losses => update({ losses })} />연패 시</Box>
      <Box component="label" sx={labelStyle}><PolicyCount label="재개할 누적 승수" value={policy.wins ?? 1}
        disabled={disabled} onSave={wins => update({ wins })} />승까지 대기</Box>
      {waitingWins > 0 && <span role="status">재개까지 {waitingWins}승</span>}
    </Box>
  </Box>;
}

export function GhExcelPickFilters({ pickSourceController, wildStrengths = [] }) {
  const { settings, unavailable, save } = pickSourceController;
  const selected = settings?.cycle_mode === "61-H" ? ["61"] : settings?.cycle_strategies ?? [];
  const modeDisabled = unavailable || settings?.source !== "TN999";
  const strategyCheck = (label) => <PreviewCheck key={label} label={label} checked={selected.includes(label)}
    disabled={modeDisabled} onChange={(event) => save({ action: "strategies",
      strategies: event.target.checked ? [...selected, label] : selected.filter((item) => item !== label) })} />;
  return <Box aria-label="엑셀 픽 조건 선택" sx={{ display: "grid", gridTemplateColumns: "repeat(10, minmax(0, 1fr))",
    alignItems: "center", columnGap: 0.5, rowGap: 0.75, width: "100%", py: 0.5, borderBottom: "1px solid #303842" }}>
    <Box sx={{ gridColumn: "span 2" }}>
      <GhSlotPickSource controller={pickSourceController} fieldSx={fieldSx} />
    </Box>
    <PreviewCheck label="전체" checked={selectableFilters.every((key) => selected.includes(key))} disabled={modeDisabled}
      onChange={(event) => save({ action: "strategies", strategies: event.target.checked ? selectableFilters : [] })} />
    {pickFilters.map(strategyCheck)}
    <Box sx={{ gridColumn: "span 2", display: "inline-flex", alignItems: "center", gap: "3px", flexShrink: 0 }}>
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
    <Box sx={{ gridColumn: "1 / -1", display: "grid", gridTemplateColumns: "repeat(10, minmax(0, 1fr))", columnGap: 0.5 }}>
      <Box sx={{ gridColumn: "span 2", display: "flex" }}
        title="신규 게임부터 적용 · B7·P7 발동 후 대기와 2J·3J 3연패 후 대기를 해제합니다.">
        <PreviewCheck label="연속발동" ariaLabel="연속발동" checked={settings?.continuous_trigger === true}
          disabled={pickSourceController.recentUnavailable || settings?.source !== "TN999"}
          onChange={event => save({ action: "continuous_trigger", continuous_trigger: event.target.checked })} />
      </Box>
      {additionalFilters.map(strategyCheck)}
    </Box>
  </Box>;
}
