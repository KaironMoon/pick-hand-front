import { Fragment } from "react";
import { Box } from "@mui/material";

const countStyle = {
  display: "grid", placeItems: "center", boxSizing: "border-box", height: 38,
  bgcolor: "#333", border: "2px solid rgba(255,255,255,0.3)", borderRadius: 1,
  fontSize: 14, fontWeight: "bold",
};
const buttonStyle = {
  p: 0, color: "#fff", cursor: "pointer", fontWeight: "bold",
  "&:hover:not(:disabled)": { filter: "brightness(1.12)" },
  "&:disabled": { opacity: 0.4, cursor: "not-allowed" },
};
const blinkStyle = {
  animation: "pbBlink 0.8s infinite",
  "@keyframes pbBlink": { "0%, 100%": { opacity: 1 }, "50%": { opacity: 0.3 } },
};

export default function GhResultInputRow({
  currentTurn, results, tieColor, pickImage, displayPick, disabled, autoLocked, deleteDisabled, onInput, onDelete,
}) {
  const counts = { P: 0, B: 0 };
  for (const { value } of results) {
    if (value === "P" || value === "B") counts[value]++;
  }
  const total = counts.P + counts.B;
  const lockedTitle = autoLocked ? "오토를 먼저 정지해주세요." : undefined;
  return (
    <Box role="group" aria-label="수동 결과 입력" sx={{
      display: "grid", gridTemplateColumns: "40px 48px 38px 48px 38px 50px 48px",
      width: "max-content", alignItems: "center", gap: "8px",
    }}>
      <Box component="button" type="button" disabled={disabled} onClick={() => onInput("T")}
        aria-label={`${currentTurn}회차 타이 결과 입력`} title={lockedTitle || "타이 결과 입력"}
        sx={{ ...countStyle, ...buttonStyle, height: 40, bgcolor: tieColor, fontSize: 16 }}>
        {currentTurn}
      </Box>
      {["P", "B"].map(side => (
        <Fragment key={side}>
          <Box component="button" type="button" disabled={disabled} onClick={() => onInput(side)}
            aria-label={`${side} 결과 입력`} title={lockedTitle}
            sx={{ ...buttonStyle, height: 48, border: 0, borderRadius: "7px", fontSize: 24,
              bgcolor: side === "P" ? "#1565c0" : "#f44336" }}>
            {side}
          </Box>
          <Box sx={{ ...countStyle, ...(total > 0 && counts[side] / total >= 0.6 ? blinkStyle : {}) }}>
            {counts[side]}
          </Box>
        </Fragment>
      ))}
      <Box component="button" type="button" disabled={deleteDisabled} onClick={onDelete} aria-label="마지막 결과 삭제"
        sx={{ ...countStyle, ...buttonStyle, height: 34, bgcolor: "#111", color: "#aaa", fontWeight: 400 }}>
        del
      </Box>
      <Box component="img" src={pickImage} alt={`다음 픽 ${displayPick === "P" || displayPick === "B" ? displayPick : "대기"}`}
        sx={{ width: 48, height: 48, objectFit: "contain", border: "2px solid #fff", borderRadius: "50%", boxSizing: "border-box" }} />
    </Box>
  );
}
