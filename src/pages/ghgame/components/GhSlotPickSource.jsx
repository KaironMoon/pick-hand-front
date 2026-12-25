import GhControlCheckbox from "./GhControlCheckbox";
import { useEffect, useRef, useState } from "react";
import { Box } from "@mui/material";
import { GH_GAMES_API } from "@/constants/api-url";
import apiCaller from "@/services/api-caller";

export function useGhSlotPickSource({ slotNo, gameId, gameStatus, roundCount, autoRunning, disabled, replaying, recorded, onError, onSaved }) {
  const [loaded, setLoaded] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const url = GH_GAMES_API.SLOT_PICK_SOURCE(slotNo);
  const settings = replaying ? recorded : loaded?.url === url ? loaded.data : null;
  const manualRoundCount = autoRunning ? null : roundCount;

  useEffect(() => {
    if (replaying || saving) return;
    let active = true;
    setLoading(true);
    apiCaller.get(url).then(({ data }) => {
      if (active) setLoaded({ url, data });
    }).catch(() => {
      if (active) setLoaded(null);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [url, gameId, gameStatus, manualRoundCount, autoRunning, saving, replaying]);

  const playing = autoRunning || settings?.playing;
  const recentUnavailable = replaying || disabled || loading || saving || !settings;
  const unavailable = recentUnavailable || playing;
  const save = async (request) => {
    const editableDuringPlay = ["pickup", "recent_stop", "line_keep", "continuous_trigger"].includes(request.action);
    if ((editableDuringPlay ? recentUnavailable : unavailable) || savingRef.current) return false;
    savingRef.current = true;
    setSaving(true);
    try {
      const { data } = await apiCaller.put(url, request);
      setLoaded({ url, data });
      if (!["lock", "unlock", "continuous_trigger"].includes(request.action)) await onSaved?.();
      return true;
    } catch (error) {
      const detail = error.response?.data?.detail;
      onError(typeof detail === "string" ? detail : "픽 소스 설정을 저장하지 못했습니다.");
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };
  return { settings, loading, playing, unavailable, recentUnavailable, save };
}

export default function GhSlotPickSource({ controller, fieldSx, children }) {
  const { settings, loading, playing, unavailable, save } = controller;
  const sourceColor = settings?.source === "TN999" ? "#ff3030" : fieldSx.color;
  return <><Box
    sx={{ display: "flex", alignItems: "center", gap: 0.5, flexShrink: 0 }}
    title={playing ? "플레이 중에는 픽 소스 설정을 변경할 수 없습니다." : !settings && !loading ? "픽 소스 설정을 불러오지 못했습니다." : "체크하면 선택한 픽 소스가 고정됩니다."}
  >
    <GhControlCheckbox aria-label="픽 소스 고정"
      checked={settings?.locked === true} disabled={unavailable || !settings?.source}
      onChange={(event) => save({ action: event.target.checked ? "lock" : "unlock" })}
    />
    <Box component="select" aria-label="픽 소스" value={settings?.source ?? ""}
      disabled={unavailable || settings?.locked} onChange={(event) => save({ action: "select", source: event.target.value })}
      sx={{ ...fieldSx, width: 70, backgroundColor: "#080a0d", color: sourceColor,
        "&:disabled": { ...fieldSx["&:disabled"], WebkitTextFillColor: sourceColor },
        "& option": { color: fieldSx.color },
        '& option[value="TN999"]': { color: "#ff3030" },
      }}>
      <option value="" disabled>픽 소스</option>
      <option value="TN999">TN999</option>
      <option value="Gobhit">Gobhit</option>
    </Box>
  </Box>{children?.({ settings, unavailable, save })}</>;
}
