import { useEffect, useState } from "react";
import apiCaller from "@/services/api-caller";

export default function useGhStrategySettings(endpoint, blocked, replay = null) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState({});
  const [draft, setDraft] = useState({});
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const replaying = replay !== null;
  useEffect(() => {
    if (replaying) return;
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
  }, [open, endpoint, replaying]);

  const locked = replaying || blocked || playing;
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
  if (replaying) {
    const recorded = replay.settings ?? {};
    return { open, setOpen, saved: recorded, draft: recorded, locked, loading: false, saving: false, error: "", persist };
  }
  return { open, setOpen, saved, draft, setDraft, locked, loading, saving, error, persist };
}
