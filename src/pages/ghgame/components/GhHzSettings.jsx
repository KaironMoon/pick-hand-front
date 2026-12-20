import { useEffect, useState } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle } from "@mui/material";
import { GH_GAMES_API } from "@/constants/api-url";
import apiCaller from "@/services/api-caller";

const endpoint = GH_GAMES_API.HZ_SETTINGS;
const orange = "#bd5a00";

function HzFields({ name, value, onChange, disabled }) {
  function field(key, label, index) {
    const recovery = key === "loss_limit" || key.startsWith("orange");
    const title = name + (recovery ? " 주황색 " : " 기본 ") + label;
    const count = key.endsWith("goal");
    return <Box component="label" key={title} sx={{
      display: "flex", alignItems: "center", justifyContent: "space-between", gap: 0.5,
      color: recovery ? orange : "#14191f", fontWeight: index == null ? 700 : 500,
      gridColumn: recovery ? 3 : key === "goal" ? "1 / span 2" : index < 5 ? 1 : 2,
      gridRow: index == null ? (key === "orange_goal" ? 2 : 1) : 3 + index % 5,
      ...(key === "goal" && { justifyContent: "flex-start", gap: 1.5 }),
    }}>
      {label}
      <Box component="input" type="number" aria-label={title} disabled={disabled}
        inputMode={count ? "numeric" : "decimal"} step={count ? 1 : 0.1}
        value={(index == null ? value[key] : value[key]?.[index]) ?? ""}
        onChange={event => {
          const next = event.target.value;
          if (index == null) onChange({ ...value, [key]: next });
          else {
            const amounts = [...(value[key] || [])];
            amounts[index] = next;
            onChange({ ...value, [key]: amounts });
          }
        }}
        sx={{ width: { xs: 46, sm: 59 }, height: 28, boxSizing: "border-box", textAlign: "right", px: 0.5,
          color: "inherit", backgroundColor: disabled ? "#eceff2" : "#fff", font: "inherit",
          border: "1px solid", borderColor: recovery ? "#ec9600" : "#9ba3ad", borderRadius: "2px",
          "&::-webkit-inner-spin-button": { appearance: "none" } }} />
    </Box>;
  }
  return <Box component="section" aria-label={name}>
    <Box component="h3" sx={{ m: 0, fontSize: 17, pb: 1, mb: 1.5, borderBottom: "1px solid #a2a8af" }}>{name}</Box>
    <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.22fr", columnGap: { xs: 0.75, sm: 1.5 },
      rowGap: 1.25, alignItems: "center", fontSize: { xs: 12, sm: 13 }, whiteSpace: "nowrap" }}>
      {field("goal", "목표획득")}
      <Box sx={{ gridColumn: "1 / span 2", gridRow: 2, fontWeight: 700 }}>배팅설정</Box>
      {Array.from({ length: 9 }, (_, i) => field("amounts", (i + 1) + "단계", i))}
      {field("loss_limit", "손실합계")}
      {field("orange_goal", "목표획득")}
      {Array.from({ length: 5 }, (_, i) => field("orange_amounts", (i + 1) + "단계", i))}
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
  const configured = Boolean(saved["1HZ"] || saved["23HZ"]);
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
      title={configured ? "1HZ·23HZ 설정됨" : "1HZ·23HZ 미설정"}
      sx={{ cursor: "pointer", bgcolor: configured ? "#0e693d" : "#000" }}>
      1HZ·23HZ
    </Box>
    <Dialog open={open} onClose={() => persist(false)} aria-labelledby="hz-title" maxWidth="md" fullWidth
      PaperProps={{ sx: { bgcolor: "#fff", color: "#14191f", backgroundImage: "none",
        m: { xs: 1, sm: 3 }, width: "calc(100% - 16px)" } }}>
      <DialogTitle id="hz-title" sx={{ fontSize: 18, fontWeight: 700, pb: 1, px: { xs: 1.5, sm: 3 } }}>
        1HZ · 23HZ
        <Box component="span" sx={{ display: { xs: "block", sm: "inline" }, ml: { sm: 2 }, fontSize: 13, color: "#b42220" }}>
          TN999 반대픽 · 1HZ는 1연승 직후, 23HZ는 2·3연승 직후
        </Box>
      </DialogTitle>
      <DialogContent sx={{ px: { xs: 1.5, sm: 3 } }}>
        {error && <Alert severity="error">{error}</Alert>}
        {locked && !loading && !error && <Alert severity="info">게임 중에는 설정을 변경할 수 없습니다.</Alert>}
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 380px), 1fr))",
          gap: 3, mt: 1, overflowX: "auto" }}>
          {["1HZ", "23HZ"].map(name => <HzFields key={name} name={name} value={draft[name] || {}}
            disabled={locked || loading || saving} onChange={value => setDraft({ ...draft, [name]: value })} />)}
        </Box>
        <Box sx={{ fontSize: 12, mt: 2, color: "#505965" }}>
          목표획득은 적중 횟수, 금액은 P 단위입니다. 오토에서만 배율이 적용됩니다.
          <br />손실합계 초과 시 주황색 1단계부터 시작합니다. 사용하지 않으면 주황색 칸을 비워 두세요.
        </Box>
      </DialogContent>
      <DialogActions sx={{ borderTop: "1px solid #ddd", px: 2 }}>
        <Button disabled={locked || loading || saving} onClick={() => persist(true)}
          title="1HZ와 23HZ 모두 초기화" sx={{ color: "#bf2525", mr: "auto" }}>삭제</Button>
        <Box sx={{ color: "#555", fontSize: 12 }}>{saving ? "저장 중…" : !locked && "닫으면 자동 저장됩니다."}</Box>
        <Button disabled={saving} onClick={() => persist(false)} sx={{ color: "#143f70", fontWeight: 700 }}>닫기</Button>
      </DialogActions>
    </Dialog>
  </>;
}
