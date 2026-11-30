import { useEffect, useState } from "react";
import { Box } from "@mui/material";
import { USER_BET_SETTINGS_API } from "@/constants/api-url";
import apiCaller from "@/services/api-caller";
import { calcAmounts } from "../martin-amounts.js";
import MartinLabouchereRows from "./MartinLabouchereRows";
import { GhClosingOptions, GhSegmentOptions, readGhFrontOptions } from "./GhFrontBetOptions";

const settingsEndpoint = USER_BET_SETTINGS_API.GET("gh");
const saveEndpoint = USER_BET_SETTINGS_API.GH_FRONT_BETTING;
const betTypes = [
  ["martin", "마틴"], ["kkangbet", "깡뱃"], ["fixed", "고정뱃"],
  ["manual", "수동"], ["cruise", "크루즈"], ["labouchere", "라보쉐르"],
];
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
    enabled: martin.enabled,
    bet_type: martin.bet_type,
    step_min: stepMin,
    step_max: Math.max(stepMin, stepBound(martin.step_max, 20)),
    amounts: stages.map((step) => martin.amounts[step - 1] ?? 0),
    labouchere: martin.labouchere ?? null,
  });
}

function amountAtStage(settings, stage) {
  return settings.amounts[(settings.bet_type === "fixed" ? settings.step_min : stage) - 1];
}

export default function GhFrontMartinSettings({ segmentHold }) {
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

  const commitAmount = (current) => {
    if (!editing || editing.value === "") return current;
    const value = Number(editing.value);
    if (!Number.isFinite(value) || value < 0 || value === amountAtStage(current, editing.step)) return current;
    return { ...current, amounts: calcAmounts(current.amounts, editing.step - 1, value,
      current.bet_type, current.step_min, current.step_max, true) };
  };
  const dirty = settings && JSON.stringify(commitAmount(settings)) !== JSON.stringify(saved);

  const save = async (event) => {
    event.preventDefault();
    if (!dirty || saving || (settings.bet_type === "labouchere" && settings.labouchere?.sequence === null)) return;
    const { frontOptions, ...martin } = commitAmount(settings);
    setSaving(true);
    setMessage(null);
    try {
      const { data } = await apiCaller.put(saveEndpoint, { ...frontOptions, martin_z2:
        martin.labouchere?.sequence === null ? { ...martin, labouchere: undefined } : martin });
      const confirmed = { ...readSettings(data?.martin_z2), frontOptions: readGhFrontOptions({
        ...data, gh_segment_pause: data.segment_pause,
      }) };
      setSaved(confirmed);
      setSettings(confirmed);
      setEditing(null);
      setMessage({ text: "저장했습니다. 다음 게임부터 적용됩니다." });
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
  const updateFrontOptions = (patch) => setSettings((current) => ({
    ...current, frontOptions: { ...current.frontOptions, ...patch },
  }));

  return <Box component="form" aria-label="마틴Z2 배팅 설정" onSubmit={save} sx={{ mt: 1, mb: 1.5, p: "5px", background: "#000", color: "#fff" }}>
    {settings && <GhSegmentOptions options={settings.frontOptions} hold={segmentHold} disabled={saving} onChange={updateFrontOptions}
      sharedControls={<Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
        <span>모든 글로벌히트 슬롯에 공통으로 적용되는 설정입니다.</span>
        <Box component="button" type="submit" sx={buttonSx} disabled={!dirty || saving ||
          (settings.bet_type === "labouchere" && settings.labouchere?.sequence === null)}>
          {saving ? "저장 중" : "저장"}
        </Box>
      </Box>} />}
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
              <td colSpan={5}><Box sx={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: "4px", p: "3px 6px" }}>
                {betTypes.map(([key, label]) => <Box key={key} component="button" type="button" sx={{ ...buttonSx, height: 30 }}
                  disabled={saving} aria-pressed={settings.bet_type === key} onClick={() => setSettings({ ...settings, bet_type: key })}>
                  {label}
                </Box>)}
              </Box></td>
            </tr>
            <tr>
              <th scope="row">단계설정</th>
              <td>최저</td><td style={{ background: green }}>{stageSelect("step_min", "마틴Z2 최저 단계", stages.slice(0, settings.step_max))}</td>
              <td>최고</td><td style={{ background: green }}>{stageSelect("step_max", "마틴Z2 최고 단계", stages.slice(settings.step_min - 1))}</td><td />
            </tr>
            {amountRows.map((row, rowIndex) => <tr key={row[0]}>
              {rowIndex === 0 && <th scope="rowgroup" rowSpan={amountRows.length}>금액설정</th>}
              {row.map((step) => {
                if (step < settings.step_min || step > settings.step_max) return <td key={step}>{step}:0.0P</td>;
                const value = editing?.step === step ? editing.value : amountAtStage(settings, step).toFixed(1);
                return <td key={step}>
                  <Box component="label" sx={{ display: "inline-flex", alignItems: "baseline", whiteSpace: "nowrap" }}>{step}:
                    <Box component="span" sx={{ position: "relative" }}>
                      <Box component="span" aria-hidden="true" sx={{ visibility: "hidden" }}>{value || "0"}</Box>
                      <Box component="input" type="number" min={0} step="any" inputMode="decimal"
                        aria-label={`마틴Z2 ${step}단계 금액`} disabled={saving} value={value}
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
            {settings.bet_type === "labouchere" && <MartinLabouchereRows label="마틴Z2" martin={settings} onChange={setSettings} />}
          </tbody>
        </Box>
      </Box>
      <GhClosingOptions options={settings.frontOptions} disabled={saving} onChange={updateFrontOptions} />
      {["manual", "cruise"].includes(settings.bet_type) && <Box sx={{ color: "#ffcf75", mt: 0.5, fontSize: 12 }}>
        TN999 배팅 주기는 마틴·깡뱃·고정뱃·라보쉐르를 지원합니다.
      </Box>}
    </>}
    {message && <Box role={message.error ? "alert" : "status"} sx={{ color: message.error ? "#ff7373" : "#81c784", mt: 0.5, fontSize: 12 }}>
      {message.text}
    </Box>}
  </Box>;
}
