import { useEffect, useState } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle } from "@mui/material";
import { GH_GAMES_API } from "@/constants/api-url";
import apiCaller from "@/services/api-caller";

const endpoint = GH_GAMES_API.HZ_SETTINGS;
const orange = "#bd5a00";

const strategies = ["1HZ", "23HZ", "1HZ 23HZ"];
const row = { display: "flex", alignItems: "center", gap: "4px" };

function HzFields({ name, value, onChange, disabled }) {
  const set = (key, next) => onChange({ ...value, [key]: next });
  function field(key, label, index, group = 0) {
    const recovery = key === "loss_limit" || key.startsWith("orange");
    const inactive = disabled || group > 0;
    const title = name + (recovery ? " 주황색 " + (group + 1) + "세트 " : " 기본 ") + label;
    return <Box component="label" key={title} sx={{
      ...row, justifyContent: "space-between", color: recovery ? orange : "#14191f",
      fontWeight: index == null ? 700 : 500,
    }}>
      {label}
      <Box component="input" type="number" aria-label={title} disabled={inactive}
        inputMode={key.endsWith("goal") ? "numeric" : "decimal"} step={key.endsWith("goal") ? 1 : 0.1}
        value={group ? "" : (index == null ? value[key] : value[key]?.[index]) ?? ""}
        onChange={event => {
          if (index == null) return set(key, event.target.value);
          const amounts = [...(value[key] || [])];
          amounts[index] = event.target.value;
          set(key, amounts);
        }}
        sx={{ width: recovery && key !== "loss_limit" ? 46 : 56, height: 27, boxSizing: "border-box",
          textAlign: "right", px: 0.5, color: "inherit", backgroundColor: inactive ? "#f2f4f6" : "#fff",
          font: "inherit", border: "1px solid", borderColor: recovery ? "#ec9600" : "#9ba3ad",
          borderRadius: "2px", "&::-webkit-inner-spin-button": { appearance: "none" } }} />
    </Box>;
  }
  function check(key, label) {
    return <Box component="label" sx={{ ...row, cursor: disabled ? "default" : "pointer" }}>
      <input type="checkbox" aria-label={name + " " + label} style={{ margin: 0 }}
        disabled={disabled} checked={!!value[key]} onChange={event => set(key, event.target.checked)} />
      {label}
    </Box>;
  }
  function count(key, label) {
    return <select aria-label={name + " " + label} disabled={disabled} value={value[key] ?? ""}
      style={{ width: 40, height: 24 }} onChange={event => set(key, event.target.value)}>
      <option value=""></option>
      {Array.from({ length: 9 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
    </select>;
  }
  const stack = { display: "grid", gridAutoRows: "27px", rowGap: 1, alignItems: "center" };
  return <Box component="section" aria-label={name} sx={{ fontSize: { xs: 12, sm: 13 }, colorScheme: "light" }}>
    <Box sx={{ ...row, justifyContent: "space-between", flexWrap: "wrap", pb: 1, mb: 1.5,
      borderBottom: "1px solid #a2a8af", color: "#145bd1", fontSize: 12 }}>
      <Box component="h3" sx={{ m: 0, fontSize: 16, color: "#14191f" }}>{name}</Box>
      {check("halve_goal", "손실합계 발동시 목표획득 50% 줄이기")}
    </Box>
    <Box sx={{ display: "grid", gridTemplateColumns: "1.25fr 2fr", gap: { xs: 1, sm: 2.5 },
      alignItems: "start", whiteSpace: "nowrap" }}>
      <Box sx={stack}>
        {field("goal", "목표획득")}
        <strong>배팅설정</strong>
        {Array.from({ length: 9 }, (_, i) => field("amounts", (i + 1) + "단계", i))}
      </Box>
      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: { xs: 1, sm: 2 }, rowGap: 1 }}>
        <Box sx={{ gridColumn: "1 / -1", width: 95 }}>{field("loss_limit", "손실")}</Box>
        {[0, 1, 2, 3].map(group => <Box key={group} sx={stack}>
          {field("orange_goal", "목표", null, group)}
          {Array.from({ length: 5 }, (_, i) => field("orange_amounts", (i + 1) + "단", i, group))}
          <Box component="label" sx={{ ...row, justifyContent: "space-between", fontWeight: 700 }}>
            어시<select disabled aria-label={name + " " + (group + 1) + "세트 어시"} style={{ width: 46, height: 23 }} />
          </Box>
        </Box>)}
      </Box>
    </Box>
    <Box sx={{ ...row, flexWrap: "wrap", mt: 1.5, color: "#ae2924", fontSize: 12 }}>
      {check("wait_enabled", "손실합계 미사용시")}
      {count("wait_losses", "미적 횟수")} 미적이면 대기후 {count("wait_wins", "연승 횟수")} 승후 진행
    </Box>
  </Box>;
}

export default function GhHzSettings({ blocked }) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState({});
  const [draft, setDraft] = useState({});
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    apiCaller.get(endpoint).then(({ data }) => {
      if (!active) return;
      setSaved(data.settings);
      setDraft(data.settings);
      setPlaying(data.playing);
      setError("");
    }).catch(() => {
      if (active) {
        setPlaying(true);
        setError("설정을 불러오지 못했습니다. 다시 열어 주세요.");
      }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [open]);

  const locked = blocked || playing;
  const configured = strategies.some(name => saved[name]);
  const persist = async (remove) => {
    if (saving) return;
    if (locked || loading || (!remove && saved === draft)) {
      setOpen(false);
      return;
    }
    setSaving(true);
    try {
      const { data } = await apiCaller.put(endpoint, remove ? {} : draft);
      setSaved(data.settings);
      setDraft(data.settings);
      setError("");
      if (!remove) setOpen(false);
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (err.response?.status === 409) setPlaying(true);
      setError(typeof detail === "string" ? detail : "저장하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  };
  return <>
    <Box component="button" type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}
      title={configured ? "HZ 설정됨" : "HZ 미설정"}
      sx={{ cursor: "pointer", bgcolor: configured ? "#0e693d" : "#000" }}>
      HZ
    </Box>
    <Dialog open={open} onClose={() => persist(false)} aria-labelledby="hz-title" maxWidth="xl" fullWidth
      PaperProps={{ sx: { bgcolor: "#fff", color: "#14191f", backgroundImage: "none",
        maxWidth: 1270, m: { xs: 1, sm: 3 }, width: "calc(100% - 16px)" } }}>
      <DialogTitle id="hz-title" sx={{ fontSize: 18, fontWeight: 700, pb: 1, px: { xs: 1.5, sm: 3 } }}>
        1HZ · 23HZ
        <Box component="span" sx={{ display: { xs: "block", sm: "inline" }, ml: { sm: 2 }, fontSize: 13, color: "#b42220" }}>
          TN999 반대픽 · 1HZ는 1연승 직후, 23HZ는 2·3연승 직후
        </Box>
      </DialogTitle>
      <DialogContent sx={{ px: { xs: 1.5, sm: 3 } }}>
        {error && <Alert severity="error">{error}</Alert>}
        {locked && !loading && !error && <Alert severity="info">게임 중에는 설정을 변경할 수 없습니다.</Alert>}
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
          gap: 3, mt: 1, overflowX: "auto" }}>
          {strategies.map(name => <HzFields key={name} name={name} value={draft[name] || {}}
            disabled={locked || loading || saving} onChange={value => setDraft({ ...draft, [name]: value })} />)}
        </Box>
        <Box sx={{ fontSize: 12, mt: 2, color: "#505965" }}>
          목표획득은 적중 횟수, 금액은 P 단위입니다. 오토에서만 배율이 적용됩니다.
          <br />손실합계 초과 또는 기본 마지막 단계 미적 시 주황색 1단계부터 시작합니다. 손실 금액은 비워 둘 수 있습니다.
          <br />주황색은 왼쪽 위 한 세트만 사용합니다. 주황색을 설정하면 하단 대기 기능은 작동하지 않습니다.
        </Box>
      </DialogContent>
      <DialogActions sx={{ borderTop: "1px solid #ddd", px: 2 }}>
        <Button disabled={locked || loading || saving} onClick={() => persist(true)}
          title="HZ 전체 초기화" sx={{ color: "#bf2525", mr: "auto" }}>삭제</Button>
        <Box sx={{ color: "#555", fontSize: 12 }}>{saving ? "저장 중…" : !locked && "닫으면 자동 저장됩니다."}</Box>
        <Button disabled={saving} onClick={() => persist(false)} sx={{ color: "#143f70", fontWeight: 700 }}>닫기</Button>
      </DialogActions>
    </Dialog>
  </>;
}
