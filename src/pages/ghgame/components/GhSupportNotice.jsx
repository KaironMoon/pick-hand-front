import { useCallback, useState } from "react";
import { Alert, Box, Button, ButtonBase, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { GH_SUPPORT_API, useSupportPoll } from "@/services/gh-support-service";
import GhSupportChat from "./GhSupportChat";

export default function GhSupportNotice({ isAdmin, compact = false }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [revision, setRevision] = useState(0);
  const { data, error } = useSupportPoll(`${GH_SUPPORT_API}/status`, 10000, revision);
  const refresh = useCallback(() => setRevision((current) => current + 1), []);
  const interactive = isAdmin || data?.can_chat;

  if (!data && !isAdmin && !compact) {
    return error ? <Alert severity="warning">공지를 불러오지 못했습니다.</Alert> : null;
  }

  return (
    <>
      {compact ? <Box aria-label="공지 및 상담" sx={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "8px", width: "100%" }}>
        {[
          { label: "NOTICE", action: () => setNoticeOpen(true) },
          { label: "1:1 CARE", action: interactive ? () => isAdmin ? navigate("/gh-support-admin") : setOpen(true) : undefined },
          { label: "카라그램" },
        ].map(({ label, action }) => <ButtonBase key={label} disabled={!action} onClick={action}
          title={action ? label : label === "카라그램" ? "화면 배치 미리보기 · 기능 연결 예정" : "현재 상담을 이용할 수 없습니다."}
          sx={{ height: 23, borderRadius: "4px", backgroundColor: "#fff", color: "#111", fontSize: 11, fontWeight: 700,
            "&.Mui-disabled": { color: "#555" }, "&:focus-visible": { outline: "2px solid #64b5f6", outlineOffset: 2 },
          }}>{label}{label === "1:1 CARE" && data?.has_unread ? " ●" : ""}</ButtonBase>)}
      </Box> : (
      <Box
        component={interactive ? ButtonBase : "div"}
        onClick={interactive ? () => isAdmin ? navigate("/gh-support-admin") : setOpen(true) : undefined}
        sx={{
          display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 0.4,
          width: "100%", minHeight: 56, boxSizing: "border-box", px: 1.25, py: 0.75,
          bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 1,
          textAlign: "left", overflowWrap: "anywhere", "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main" },
        }}
      >
        <Typography component="span" variant="caption" color="primary.main" fontWeight={700}>
          {data?.notice ? "공지" : "관리자 상담"}
        </Typography>
        {data?.notice && <Typography component="span" variant="body2" sx={{ whiteSpace: "pre-wrap" }}>{data.notice}</Typography>}
        <Typography component="span" variant="caption" color={data?.has_unread ? "primary.main" : "text.secondary"}>
          {isAdmin ? "공지·상담 관리" : data?.has_unread ? "새 답장 확인" : data?.can_chat ? "1:1 대화 열기" : "현재 상담을 이용할 수 없습니다."}
        </Typography>
      </Box>
      )}
      <Dialog open={noticeOpen} onClose={() => setNoticeOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>공지</DialogTitle>
        <DialogContent><Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{error ? "공지를 불러오지 못했습니다." : !data ? "공지를 불러오는 중입니다." : data.notice || "등록된 공지가 없습니다."}</Typography></DialogContent>
        <DialogActions><Button onClick={() => setNoticeOpen(false)}>닫기</Button></DialogActions>
      </Dialog>
      {open && (
        <GhSupportChat
          path={`${GH_SUPPORT_API}/messages`}
          title="관리자 1:1 상담"
          onRead={refresh}
          onClose={() => { setOpen(false); refresh(); }}
        />
      )}
    </>
  );
}
