import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Alert, Box, Button, Portal, TextField, Typography } from "@mui/material";
import { GH_GAMES_API } from "@/constants/api-url";
import apiCaller from "@/services/api-caller";

function fitPanel(panel, left, top) {
  return {
    left: Math.max(6, Math.min(left, window.innerWidth - panel.offsetWidth - 6)),
    top: Math.max(6, Math.min(top, window.innerHeight - panel.offsetHeight - 6)),
  };
}

export default function GhShuffleShoeDialog(props) {
  return <Portal><ShufflePanel {...props} /></Portal>;
}

function ShufflePanel({ gameId, anchor, disabled, shoe, onClose, onGenerate }) {
  const panel = useRef(null);
  const drag = useRef(null);
  const [position, setPosition] = useState({ left: anchor.left, top: anchor.top });
  const [info, setInfo] = useState(null);
  const [target, setTarget] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(null);
  const [summary, setSummary] = useState("");

  useLayoutEffect(() => {
    const fit = () => setPosition(pos => fitPanel(panel.current, pos.left, pos.top));
    const observer = new ResizeObserver(fit);
    observer.observe(panel.current);
    fit();
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  useEffect(() => {
    const escape = (event) => {
      if (event.key === "Escape" && !event.defaultPrevented) onClose();
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [onClose]);

  useEffect(() => {
    if (pending) return;
    let active = true;
    apiCaller.get(GH_GAMES_API.SHUFFLE_STATUS(gameId)).then(({ data }) => {
      if (active) setInfo(data);
    }).catch(() => {
      if (active) setError("현재 슈 정보를 불러오지 못했습니다.");
    });
    return () => { active = false; };
  }, [gameId, shoe, pending]);

  const startDrag = (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX - position.left, y: event.clientY - position.top };
  };
  const move = (event) => {
    if (!drag.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    setPosition(fitPanel(panel.current, event.clientX - drag.current.x, event.clientY - drag.current.y));
  };

  const locked = disabled || !!pending || !info;
  const generate = async (single) => {
    if (locked || (!single && !target)) return;
    setPending(single ? "single" : "target");
    setError("");
    setSummary("");
    try {
      const data = await onGenerate(single ? { single_hand: true } : { target_round: Number(target) });
      if (!data) return;
      setInfo(data);
      setSummary(single ? (data.last_result === "T" ? "타이 · 회차 유지" : `${data.current_round}회 · ${data.last_result}`)
        : `${data.current_round}회까지 완료 · 타이 ${data.ties}회`);
      if (!single) setTarget("");
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (detail?.error === "auto_running_stop_first") {
        setError("오토를 먼저 정지한 뒤 생성해 주세요.");
      } else {
        setError(typeof detail === "string" ? detail : "슈 생성 결과를 확인할 수 없습니다. 현재 회차를 다시 확인해 주세요.");
      }
    } finally {
      setPending(null);
    }
  };

  return (
    <Box ref={panel} role="dialog" aria-labelledby="shuffle-title" style={position}
      sx={{ position: "fixed", zIndex: theme => theme.zIndex.drawer + 2, width: 276, maxWidth: "calc(100vw - 12px)",
        maxHeight: "calc(100dvh - 12px)", overflow: "auto", boxSizing: "border-box", borderRadius: 2,
        border: "1px solid #536171", bgcolor: "#121921", color: "#edf1f5", boxShadow: 10 }}>
      <Box sx={{ display: "flex", alignItems: "center", bgcolor: "#25313f", position: "sticky", top: 0, zIndex: 1 }}>
        <Box id="shuffle-title" onPointerDown={startDrag} onPointerMove={move}
          onLostPointerCapture={() => { drag.current = null; }}
          sx={{ flex: 1, px: 1.5, py: 1, fontSize: 14, fontWeight: 700, touchAction: "none", userSelect: "none",
            cursor: "grab", "&:active": { cursor: "grabbing" } }}>
          <span aria-hidden="true" style={{ color: "#abc1d7", marginRight: 8 }}>⠿</span>8덱셔플슈
        </Box>
        <Button size="small" aria-label="8덱셔플슈 닫기" onClick={onClose}
          sx={{ minWidth: 36, fontSize: 17, color: "inherit" }}>×</Button>
      </Box>
      <Box sx={{ p: 1.5, display: "grid", gap: 1.25 }}>
        {info && <>
          <Box sx={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
            <span>현재 회차 <strong>{info.current_round}회</strong></span>
            <span>남은 카드 <strong>{info.remaining_cards}장</strong></span>
          </Box>
          <Button variant="contained" disabled={locked} onClick={() => generate(true)}>
            {pending === "single" ? "진행 중…" : "1회 진행"}
          </Button>
          <Box component="form" onSubmit={(event) => { event.preventDefault(); generate(false); }}
            sx={{ display: "flex", alignItems: "center", gap: 1, fontSize: 13, whiteSpace: "nowrap" }}>
            <TextField required size="small" type="number" label="목표 회차" value={target} disabled={locked}
              inputProps={{ min: info.current_round + 1, step: 1 }} onChange={(event) => setTarget(event.target.value)} />
            회차까지
            <Button type="submit" variant="outlined" disabled={locked || !target}>
              {pending === "target" ? "진행 중…" : "진행"}
            </Button>
          </Box>
          <Typography role="status" variant="caption" sx={{ color: "#b9cadb" }}>
            {summary || "1회 진행은 타이가 나와도 멈춥니다."}
          </Typography>
        </>}
        {!info && !error && <Typography>슈 정보 조회 중…</Typography>}
        {error && <Alert severity="error">{error}</Alert>}
      </Box>
    </Box>
  );
}
