import { useEffect, useId, useState } from "react";
import { Box } from "@mui/material";
import { USER_BET_SETTINGS_API } from "@/constants/api-url";
import apiCaller from "@/services/api-caller";
import { calcAmounts } from "../martin-amounts.js";
import { GhPickPriorityControls } from "./GhExcelFrontPreview";
import MartinLabouchereRows from "./MartinLabouchereRows";
import { GhClosingOptions, GhSegmentOptions, readGhFrontOptions } from "./GhFrontBetOptions";

const settingsEndpoint = USER_BET_SETTINGS_API.GET("gh");
const saveEndpoint = USER_BET_SETTINGS_API.GH_FRONT_BETTING;
const betTypes = [
  ["martin", "마틴"], ["kkangbet", "깡뱃"], ["fixed", "고정뱃"],
  ["manual", "수동"], ["cruise", "크루즈"], ["labouchere", "라보쉐르"],
];
const wildStrengths = [["strong", "강"], ["medium", "중"], ["weak", "약"]];
const stages = Array.from({ length: 20 }, (_, index) => index + 1);
const amountRows = [0, 5, 10, 15].map((start) => stages.slice(start, start + 5));
const border = "1px solid #555";
const green = "#4caf50";
const buttonSx = {
  background: "#000", color: "#fff", border, minHeight: 26, px: 1, fontFamily: "inherit", fontSize: 13,
  cursor: "pointer", "&[aria-pressed=true]": { background: green, color: "#1b2e1b" },
  "&:disabled": { opacity: 0.55, cursor: "default" },
};
const tagSx = { display: "inline-grid", placeItems: "center", height: 29, px: 1.25, borderRadius: "4px", fontSize: 14, fontWeight: 700 };

function errorMessage(error, fallback) {
  const detail = error?.response?.data?.detail;
  return typeof detail === "string" ? detail : detail?.[0]?.msg || fallback;
}

function readSettings(data) {
  if (typeof data?.enabled !== "boolean" || !betTypes.some(([key]) => key === data.bet_type)
    || !stages.includes(data.step_min) || !stages.includes(data.step_max) || data.step_min > data.step_max
    || !Array.isArray(data.amounts) || data.amounts.length !== stages.length
    || !data.amounts.every((amount) => Number.isFinite(amount) && amount >= 0)) {
    throw new TypeError("Invalid Martin Z2 settings response");
  }
  return data;
}

function readExistingSetup(config) {
  const martin = config?.martin_z2;
  if (!Array.isArray(martin?.amounts)) throw new TypeError("Missing Martin Z2 configuration");
  const stepBound = (value, fallback) => Math.max(1, Math.min(20, Math.trunc(Number(value)) || fallback));
  const stepMin = stepBound(martin.step_min, 1);
  return readSettings({
    t_wait_after_first_hit: martin.t_wait_after_first_hit === true,
    wild_amounts: martin.wild_amounts ?? {},
    four_turn_amounts: martin.four_turn_amounts ?? null,
    enabled: martin.enabled,
    bet_type: martin.bet_type,
    step_min: stepMin,
    step_max: Math.max(stepMin, stepBound(martin.step_max, 20)),
    amounts: stages.map((step) => martin.amounts[step - 1] ?? 0),
    labouchere: martin.labouchere ?? null,
  });
}

function amountAtStage(settings, stage, fourTurn) {
  if (fourTurn) return (settings.four_turn_amounts ?? settings.amounts)[stage - 1];
  return settings.amounts[(settings.bet_type === "fixed" ? settings.step_min : stage) - 1];
}

export default function GhFrontMartinSettings({ gameId, emptyGame, onApplied, segmentHold, isGobhit, pickSourceController, waitingWins }) {
  const [saved, setSaved] = useState(null);
  const [settings, setSettings] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let active = true;
    apiCaller.get(settingsEndpoint).then(({ data }) => {
      if (!active) return;
      const loaded = { ...readExistingSetup(data?.config), frontOptions: readGhFrontOptions(data?.config) };
      setSaved(loaded);
      setSettings(loaded);
    }).catch((error) => {
      if (active) setMessage({ error: true, text: errorMessage(error, "마틴Z2 설정을 불러오지 못했습니다.") });
    });
    return () => { active = false; };
  }, [loadAttempt]);

  const priorityGroup = useId();
  const selectedCount = pickSourceController.settings?.cycle_mode === "61-H" ? 1 : (pickSourceController.settings?.cycle_strategies?.length ?? 0);
  const tn999 = pickSourceController.settings?.source === "TN999";
  const showWildAmounts = tn999 || isGobhit;
  const fourTurn = tn999 && pickSourceController.settings?.cycle_mode === "41-H";
  const firstStage = fourTurn ? 1 : settings?.step_min;
  const lastStage = fourTurn ? 4 : settings?.step_max;
  const selectBetType = async (key) => {
    if (key === "41-H" || fourTurn) {
      if (!await pickSourceController.save({ action: "funding", mode: key === "41-H" ? "41-H" : "Z2" })) return;
    }
    if (key !== "41-H") setSettings(current => ({ ...current, bet_type: key }));
  };
  const commitAmount = (current) => {
    if (!editing || editing.value === "") return current;
    const value = Number(editing.value);
    if (!Number.isFinite(value) || value < 0 || value === amountAtStage(current, editing.step, fourTurn)) return current;
    if (fourTurn) {
      const amounts = [...(current.four_turn_amounts ?? current.amounts)];
      amounts[editing.step - 1] = value;
      return { ...current, four_turn_amounts: amounts };
    }
    return { ...current, amounts: calcAmounts(current.amounts, editing.step - 1, value,
      current.bet_type, current.step_min, current.step_max, true) };
  };
  const dirty = settings && JSON.stringify(commitAmount(settings)) !== JSON.stringify(saved);

  const canSave = settings && (dirty || emptyGame);

  const save = async (event) => {
    event.preventDefault();
    if (!canSave || saving || (!fourTurn && settings.bet_type === "labouchere" && settings.labouchere?.sequence === null)) return;
    const { frontOptions, ...martin } = commitAmount(settings);
    setSaving(true);
    setMessage(null);
    try {
      const { data } = await apiCaller.put(saveEndpoint, { ...frontOptions, martin_z2:
        martin.labouchere?.sequence === null ? { ...martin, labouchere: undefined } : martin }, { params: { game_id: gameId } });
      const confirmed = { ...readSettings(data?.martin_z2), frontOptions: readGhFrontOptions({
        ...data, gh_segment_pause: data.segment_pause,
      }) };
      setSaved(confirmed);
      setSettings(confirmed);
      setEditing(null);
      if (data.applied_game_id != null) {
        setMessage({ text: "저장했습니다. 현재 게임에 적용됐습니다." });
        await onApplied(data.applied_game_id);
      } else {
        setMessage({ text: "저장했습니다. 다음 게임부터 적용됩니다." });
      }
    } catch (error) {
      setMessage({ error: true, text: errorMessage(error, "마틴Z2 설정을 저장하지 못했습니다.") });
    } finally {
      setSaving(false);
    }
  };

  const stageSelect = (key, label, options) => (
    <Box component="select" aria-label={label} value={settings[key]} disabled={saving}
      onChange={(event) => setSettings({ ...settings, [key]: Number(event.target.value) })}
      sx={{ display: "block", width: "100%", height: 25, p: 0, appearance: "none", background: green,
        color: "#1b2e1b", textAlign: "center", border: 0, font: "inherit", cursor: "pointer",
        "&:focus-visible": { outline: "2px solid #c5e9c5", outlineOffset: -2 } }}>
      {options.map((step) => <option key={step} value={step}>{step}단계</option>)}
    </Box>
  );
  const wildAmountField = (index) => {
    const [key, label] = wildStrengths[index];
    return <Box component="label" sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
      와일드{label}
      <Box component="input" type="number" min={0} step="any" aria-label={`와일드${label} 금액`}
        value={settings.wild_amounts?.[key] ?? ""} disabled={saving}
        onChange={({ target }) => {
          if (!target.validity.valid) return;
          const amounts = { ...settings.wild_amounts };
          if (target.value === "") delete amounts[key];
          else amounts[key] = target.valueAsNumber;
          setSettings({ ...settings, wild_amounts: amounts });
        }}
        sx={{ flex: 1, width: 0, minWidth: 32, bgcolor: "#111", color: "#fff", border, font: "inherit" }} />P
    </Box>;
  };
  const updateFrontOptions = (patch) => setSettings((current) => ({
    ...current, frontOptions: { ...current.frontOptions, ...patch },
  }));

  return <Box component="form" aria-label="마틴Z2 배팅 설정" onSubmit={save} sx={{ mt: 1, mb: 1.5, p: "5px", background: "#000", color: "#fff" }}>
    {settings && <GhSegmentOptions options={settings.frontOptions} hold={segmentHold} disabled={saving} onChange={updateFrontOptions}
      sharedControls={<Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
        <span>모든 글로벌히트 슬롯에 공통으로 적용되는 설정입니다.</span>
        <Box component="button" type="submit"
          sx={{ ...buttonSx, background: canSave ? green : "#555", color: canSave ? "#102110" : "#fff" }}
          disabled={!canSave || saving ||
          (!fourTurn && settings.bet_type === "labouchere" && settings.labouchere?.sequence === null)}>
          {saving ? "저장 중" : "저장"}
        </Box>
      </Box>} />}
    {settings && <Box component="label" sx={{ display: "flex", alignItems: "center", gap: 0.5, mb: 1 }}>
      <input type="checkbox" checked={settings.t_wait_after_first_hit === true} disabled={saving}
        onChange={event => setSettings({ ...settings, t_wait_after_first_hit: event.target.checked })} />
      TN999 사용시 1자적중이면 다음픽 중단하고 새로운 발동 진행하기
    </Box>}
    <Box role="radiogroup" aria-label="다중 픽 우선순위" sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1, mb: 1 }}>
      <span>다중 픽 우선순위</span>
      {[["streak", "연속승리 우선"], ["rate", "승률 우선"]].map(([key, label]) =>
        <Box key={key} component="label" sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}>
          <input type="radio" name={priorityGroup} checked={(pickSourceController.settings?.policy?.rank ?? "streak") === key}
            disabled={!tn999 || pickSourceController.unavailable || selectedCount < 2} onChange={() => pickSourceController.save({ action: "policy", policy: { rank: key } })} />{label}
        </Box>)}
    </Box>
    <GhPickPriorityControls policy={pickSourceController.settings?.policy ?? {}}
      disabled={!tn999 || pickSourceController.unavailable} save={pickSourceController.save} waitingWins={waitingWins} />
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", mb: "6px" }}>
      <Box component="h2" sx={{ ...tagSx, m: 0, minWidth: 68, color: "#fff", background: "#1565c0" }}>마틴Z2</Box>
      {settings && <Box component="button" type="button" aria-pressed={settings.enabled} disabled={saving}
        onClick={() => setSettings({ ...settings, enabled: !settings.enabled })}
        sx={{ ...buttonSx, ...tagSx, minWidth: 67, border: 0, background: "#333", color: "#ccc" }}>
        {settings.enabled ? "사용함" : "사용안함"}
      </Box>}
      {!settings && !message && <Box role="status" sx={{ fontSize: 12 }}>설정을 불러오는 중</Box>}
      {!settings && message && <Box component="button" type="button" sx={buttonSx} onClick={() => {
        setMessage(null);
        setLoadAttempt((attempt) => attempt + 1);
      }}>다시 불러오기</Box>}
    </Box>
    {settings && <>
      <Box sx={{ overflowX: "auto" }}>
        <Box component="table" sx={{ width: "100%", minWidth: 540, tableLayout: "fixed", borderCollapse: "collapse",
          background: "#000", fontSize: 13, "& th, & td": { border, textAlign: "center", height: 26.5, p: 0 },
          "& th": { textAlign: "left", pl: "6px", color: "#c62828", background: "#0a0a0a" },
          "& tr:nth-of-type(2) > *": { height: 26 },
        }}>
          <colgroup><col style={{ width: "16.5%" }} /><col span={5} /></colgroup>
          <tbody>
            <tr>
              <th scope="row">배팅종류</th>
              <td colSpan={5}><Box sx={{ display: "grid", gridTemplateColumns: `repeat(${tn999 ? 7 : 6}, minmax(0, 1fr))`, gap: "4px", p: "3px 6px" }}>
                {(tn999 ? [...betTypes, ["41-H", "41H"]] : betTypes).map(([key, label]) => <Box key={key} component="button" type="button" sx={{ ...buttonSx, height: 30 }}
                  disabled={saving || ((key === "41-H" || fourTurn) && pickSourceController.unavailable)}
                  aria-pressed={(fourTurn ? "41-H" : settings.bet_type) === key} onClick={() => selectBetType(key)}>
                  {label}
                </Box>)}
              </Box></td>
            </tr>
            <tr>
              <th scope="row">단계설정</th>
              <td>최저</td><td style={{ background: green }}>{fourTurn ? "1단계" : stageSelect("step_min", "마틴Z2 최저 단계", stages.slice(0, settings.step_max))}</td>
              <td>최고</td><td style={{ background: green }}>{fourTurn ? "4단계" : stageSelect("step_max", "마틴Z2 최고 단계", stages.slice(settings.step_min - 1))}</td><td />
            </tr>
            {amountRows.map((row, rowIndex) => <tr key={row[0]}>
              {showWildAmounts ? <th scope="row">{rowIndex === 0 ? "금액설정" : wildAmountField(rowIndex - 1)}</th>
                : rowIndex === 0 && <th scope="rowgroup" rowSpan={amountRows.length}>금액설정</th>}
              {row.map((step) => {
                if (step < firstStage || step > lastStage) return <td key={step}>{step}:0.0P</td>;
                const value = editing?.step === step ? editing.value : amountAtStage(settings, step, fourTurn).toFixed(1);
                return <td key={step}>
                  <Box component="label" sx={{ display: "inline-flex", alignItems: "baseline", whiteSpace: "nowrap" }}>{step}:
                    <Box component="span" sx={{ position: "relative" }}>
                      <Box component="span" aria-hidden="true" sx={{ visibility: "hidden" }}>{value || "0"}</Box>
                      <Box component="input" type="number" min={0} step="any" inputMode="decimal"
                        aria-label={`${fourTurn ? "41H" : "마틴Z2"} ${step}단계 금액`} disabled={saving} value={value}
                        onChange={(event) => setEditing({ step, value: event.target.value })}
                        onBlur={() => { setSettings(commitAmount(settings)); setEditing(null); }}
                        sx={{ position: "absolute", inset: 0, width: "100%", minWidth: 0, color: "inherit",
                          background: "transparent", border: 0, m: 0, p: 0, font: "inherit", textAlign: "center",
                          appearance: "textfield", "&::-webkit-inner-spin-button": { appearance: "none" },
                          "&:focus": { outline: "1px solid #66b96b" }, "&:disabled": { opacity: 0.8 } }} />
                    </Box>P
                  </Box>
                </td>;
              })}
            </tr>)}
            {!fourTurn && settings.bet_type === "labouchere" && <MartinLabouchereRows label="마틴Z2" martin={settings} onChange={setSettings} />}
          </tbody>
        </Box>
      </Box>
      <GhClosingOptions options={settings.frontOptions} disabled={saving} onChange={updateFrontOptions} />
    </>}
    {message && <Box role={message.error ? "alert" : "status"} sx={{ color: message.error ? "#ff7373" : "#81c784", mt: 0.5, fontSize: 12 }}>
      {message.text}
    </Box>}
  </Box>;
}
