/**
 * Auto 시작 모달 — mvp-aboo-integration.md §5.1 step 3.
 *
 * 동작:
 *  - 열림 시 /auth/session-status?verify=true 로 JSESSIONID 실시간 검증.
 *  - 캡처 없거나 expired → "캡처 필요" 안내 + 입력 비활성.
 *  - 캡처 OK → table_id / server 입력 + "자동 베팅 시작" 활성.
 *  - 시작 호출 후 부모에서 폴링 시작.
 */
import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import autoService from "@/services/auto-service";
import { GH_KEEP_COUNT_DEFAULT, GH_KEEP_COUNT_MIN, GH_KEEP_COUNT_MAX, parseGhKeepCount } from "@/pages/ghgame/keep-count.js";
import { NC2_KEEP_COUNT_DEFAULT, NC2_KEEP_COUNT_MIN, NC2_KEEP_COUNT_MAX, parseNc2KeepCount } from "@/pages/nc2game/keep-count.js";

// 서버 옵션: gs1 ~ gs29 + (자동탐지) 빈값
const SERVER_OPTIONS = ["", ...Array.from({ length: 29 }, (_, i) => `gs${i + 1}`)];

// 테이블 limits에서 min bet 추출 (구조 변형 대응)
const extractMinBet = (t) => {
  const l = t?.limits || {};
  return (
    l.minBet ??
    l.min_bet ??
    l.player?.minBet ?? l.player?.min_bet ?? l.player?.min ??
    l.banker?.minBet ?? l.banker?.min_bet ?? l.banker?.min ??
    l.all?.minBet ?? l.all?.min_bet ?? l.all?.min ??
    l.min ??
    null
  );
};

const extractMaxBet = (t) => {
  const l = t?.limits || {};
  return (
    l.maxBet ??
    l.max_bet ??
    l.player?.maxBet ?? l.player?.max_bet ?? l.player?.max ??
    l.all?.maxBet ?? l.all?.max_bet ?? l.all?.max ??
    l.max ??
    null
  );
};

const MIN_BET_TARGET = 1000;
const SESSION_EXPIRED_MESSAGE = "JSESSIONID가 만료되었습니다. 다시 캡처해 주세요.";

const getErrorCode = (error) => {
  const detail = error?.response?.data?.detail;
  return typeof detail === "string" ? detail : detail?.error;
};

const isSessionExpiredError = (error) => {
  const code = getErrorCode(error);
  return code === "invalid_session" || code === "session_required";
};

const formatAge = (sec) => {
  if (sec == null) return "";
  if (sec < 60) return `${sec}초 전`;
  if (sec < 3600) return `${Math.floor(sec / 60)}분 전`;
  return `${Math.floor(sec / 3600)}시간 전`;
};

const AutoStartDialog = ({ open, onClose, onStarted, onError, beforeStart, gameId, pickhandId, gameType = "gh", playMode = "keep", keepCount = null, onKeepCountChange }) => {
  const [sessionInfo, setSessionInfo] = useState(null);
  const [sessionVerifying, setSessionVerifying] = useState(true);
  const [tableId, setTableId] = useState("");
  const [server, setServer] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [startMode, setStartMode] = useState("immediate");
  const [featureDisabled, setFeatureDisabled] = useState(false);
  const [keepCountInput, setKeepCountInput] = useState("");
  const hasKeepCount = playMode === "keep" && ["gh", "nc2"].includes(gameType);
  const keepCountDefault = gameType === "nc2" ? NC2_KEEP_COUNT_DEFAULT : GH_KEEP_COUNT_DEFAULT;
  const keepCountMin = gameType === "nc2" ? NC2_KEEP_COUNT_MIN : GH_KEEP_COUNT_MIN;
  const keepCountMax = gameType === "nc2" ? NC2_KEEP_COUNT_MAX : GH_KEEP_COUNT_MAX;
  const parsedKeepCount = (gameType === "nc2" ? parseNc2KeepCount : parseGhKeepCount)(keepCountInput);

  useEffect(() => {
    if (open) setKeepCountInput(String(keepCount ?? keepCountDefault));
  }, [open, keepCount, keepCountDefault]);

  // 테이블 목록 (pick-aboo /tables/discover 프록시)
  const [tables, setTables] = useState([]);
  const [tablesLoading, setTablesLoading] = useState(false);
  const [tablesError, setTablesError] = useState(null);
  const [filterMin1000, setFilterMin1000] = useState(true);  // 기본: 최소 1000원만

  const isCaptureOk = open && !sessionVerifying
    && sessionInfo?.pickhandId === pickhandId
    && sessionInfo?.captured === true && sessionInfo?.status === "fresh"
    && sessionInfo?.verified === true;

  // 실제 세션 검증이 성공한 뒤 테이블 목록 자동 로드
  useEffect(() => {
    if (!open || !pickhandId) return undefined;
    if (!isCaptureOk) return undefined;
    let cancelled = false;
    (async () => {
      setTablesLoading(true);
      setTablesError(null);
      try {
        const res = await autoService.discoverTables(pickhandId);
        if (cancelled) return;
        const list = Array.isArray(res?.tables) ? res.tables : [];
        setTables(list);
      } catch (e) {
        if (cancelled) return;
        const detail = e?.response?.data?.detail;
        const sessionExpired = isSessionExpiredError(e);
        setTablesError(
          sessionExpired
            ? SESSION_EXPIRED_MESSAGE
            : typeof detail === "string"
            ? detail
            : detail?.error || "테이블 목록 조회 실패"
        );
        setTables([]);
        setTableId("");
        if (sessionExpired) {
          setSessionInfo((current) => ({ ...current, captured: true, status: "expired" }));
        }
      } finally {
        if (!cancelled) setTablesLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [open, pickhandId, sessionInfo, isCaptureOk]);

  const refreshTables = async () => {
    if (!pickhandId || !isCaptureOk) return;
    setTablesLoading(true);
    setTablesError(null);
    try {
      const res = await autoService.discoverTables(pickhandId, true);
      setTables(Array.isArray(res?.tables) ? res.tables : []);
    } catch (e) {
      const detail = e?.response?.data?.detail;
      const sessionExpired = isSessionExpiredError(e);
      setTables([]);
      setTableId("");
      setTablesError(
        sessionExpired
          ? SESSION_EXPIRED_MESSAGE
          : typeof detail === "string" ? detail : detail?.error || "재조회 실패"
      );
      if (sessionExpired) {
        setSessionInfo((current) => ({ ...current, captured: true, status: "expired" }));
      }
    } finally {
      setTablesLoading(false);
    }
  };

  useEffect(() => {
    setSessionInfo(null);
    setSessionVerifying(true);
    setFeatureDisabled(false);
    setTableId("");
    setTables([]);
    setTablesError(null);
    setTablesLoading(false);
    setError(null);
    if (!open) {
      setError(null);
      setBusy(false);
      setStartMode("immediate");
      return;
    }
    if (!pickhandId) {
      setError(null);
      setSessionInfo(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const info = await autoService.getSessionStatus(pickhandId, { verify: true });
        if (cancelled) return;
        setSessionInfo({ ...info, pickhandId });
        if (info.captured && info.status === "fresh" && info.verified !== true) {
          setError("세션을 검증하지 못했습니다. 잠시 후 시작 창을 다시 열어 주세요.");
        }
      } catch (e) {
        if (cancelled) return;
        if (e?.response?.status === 503) {
          setFeatureDisabled(true);
        } else {
          setError("세션 검증 실패. 잠시 후 시작 창을 다시 열어 주세요.");
        }
      } finally {
        if (!cancelled) setSessionVerifying(false);
      }
    })();
    return () => { cancelled = true; };
  }, [open, pickhandId]);

  const handleStart = async () => {
    if (!isCaptureOk || (hasKeepCount && parsedKeepCount == null)) return;
    setError(null);
    setBusy(true);
    try {
      if (beforeStart) {
        try {
          if (!(await beforeStart(gameId))) return;
        } catch {
          setError("게임 슬롯을 확인하지 못했습니다. 다시 시도해 주세요.");
          return;
        }
      }
      const resp = await autoService.startAuto({
        gameId,
        pickhandId,
        tableId: tableId.trim(),
        server: server.trim() || null,
        gameType,
        playMode,
        keepCount: hasKeepCount ? parsedKeepCount : keepCount,
        startMode,
      });
      if (hasKeepCount) onKeepCountChange?.(parsedKeepCount);
      onStarted?.(resp);
      onClose?.();
    } catch (e) {
      const detail = e?.response?.data?.detail;
      let message;
      if (isSessionExpiredError(e)) {
        message = SESSION_EXPIRED_MESSAGE;
        setTables([]);
        setTableId("");
        setSessionInfo((current) => ({ ...current, captured: true, status: "expired" }));
      } else if (detail?.error === "auto_session_limit_reached") {
        message = "자동게임은 게임 종류별로 최대 6개까지 실행할 수 있습니다";
      } else if (detail?.error === "game_slot_limit_reached") {
        message = "게임 슬롯 6개가 모두 사용 중이며, 현재 게임은 슬롯에 연결되어 있지 않습니다. 시작 창을 닫고 해당 슬롯을 다시 선택해 주세요.";
      } else if (detail?.error === "auto_game_already_running") {
        message = "이 게임의 자동 베팅이 이미 실행 중입니다";
      } else if (detail?.error === "gh_auto_z_enabled") {
        message = detail.message;
        window.alert(message);
      } else if (detail?.error === "game_not_active") {
        message = "종료된 게임에서는 오토를 시작할 수 없습니다. 새 게임을 시작해 주세요.";
      } else if (detail?.error === "auto_table_already_running") {
        message = "이 테이블의 자동 베팅이 이미 실행 중입니다";
      } else if (detail?.error === "caller_user_mismatch") {
        message = "로그인 계정과 Pick Hand ID가 일치하지 않습니다";
      } else if (["auto_start_blocked", "auto_start_gate_unavailable"].includes(detail?.error)) {
        message = detail.message;
      } else if (e?.response?.status === 503) {
        setFeatureDisabled(true);
        message = "자동 베팅 기능이 비활성화되어 있습니다";
      } else {
        message = detail?.error || "시작 실패";
      }
      setError(message);
      onError?.({ code: detail?.error || "auto_start_failed", detail: message });
    } finally {
      setBusy(false);
    }
  };

  const canStart = !!pickhandId && isCaptureOk && tableId.trim().length > 0 && !busy && (!hasKeepCount || parsedKeepCount != null);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>자동 베팅 시작</DialogTitle>
      <DialogContent>
        {featureDisabled && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            자동 베팅 기능이 비활성화되어 있습니다 (운영자 문의)
          </Alert>
        )}
        {!featureDisabled && !pickhandId && (
          <Alert severity="info" sx={{ mb: 2 }}>
            자동 베팅에 사용할 계정 정보를 확인할 수 없습니다.
          </Alert>
        )}
        {!featureDisabled && pickhandId && (
          <Stack spacing={1} sx={{ mb: 2 }}>
            <Typography variant="body2">
              JSESSIONID:&nbsp;
              {sessionVerifying
                ? "검증 중…"
                : isCaptureOk
                ? `유효함 (캡처 ${formatAge(sessionInfo.age_seconds)})`
                : sessionInfo && (!sessionInfo.captured || sessionInfo.status !== "fresh")
                ? "캡처 필요 / 만료"
                : "검증 실패"}
            </Typography>
            {!sessionVerifying && sessionInfo && (!sessionInfo.captured || sessionInfo.status !== "fresh") && (
              <Alert severity="warning">모바일 앱에서 JSESSIONID를 캡처하세요</Alert>
            )}
          </Stack>
        )}
        <Stack spacing={2}>
          {hasKeepCount && <TextField
            fullWidth
            size="small"
            type="number"
            label="실행할 슈 수"
            value={keepCountInput}
            onChange={(event) => setKeepCountInput(event.target.value)}
            disabled={busy}
            inputProps={{ min: keepCountMin, max: keepCountMax, step: 1 }}
            error={keepCountInput !== "" && parsedKeepCount == null}
            helperText={`${keepCountMin}~${keepCountMax}회 · 1회는 ONE을 사용하세요`}
          />}
          {gameType === "gh" && <FormControl size="small" disabled={busy} fullWidth>
            <InputLabel id="auto-start-mode-label">시작 방식</InputLabel>
            <Select labelId="auto-start-mode-label" label="시작 방식" value={startMode}
              onChange={(event) => {
                const value = event.target.value;
                if (value === "immediate") {
                  window.alert("고단계 배팅이 있는 경우 대기하다가 해소 후 시작됩니다.\n전략별로 현재 계산이 2단계 이상이면 1단계로 내려올 때까지 대기한 후 배팅을 시작합니다.");
                }
                setStartMode(value);
              }}>
              <MenuItem value="first_round">1회차부터 시작</MenuItem>
              <MenuItem value="immediate">바로 시작</MenuItem>
            </Select>
          </FormControl>}

          {/* 서버 먼저 선택 — 비워두면 pick-aboo 자동탐지 (find_working_server) */}
          <FormControl size="small" disabled={!isCaptureOk || busy} fullWidth>
            <InputLabel id="server-select-label">server</InputLabel>
            <Select
              labelId="server-select-label"
              label="server"
              value={server}
              onChange={(e) => setServer(e.target.value)}
            >
              <MenuItem value="">
                <em>(자동탐지)</em>
              </MenuItem>
              {SERVER_OPTIONS.filter((s) => s).map((s) => (
                <MenuItem key={s} value={s}>{s}</MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* 테이블은 pick-aboo /tables/discover로 동적 조회. 직접 입력 불가. */}
          {(() => {
            const visibleTables = filterMin1000
              ? tables.filter((t) => extractMinBet(t) === MIN_BET_TARGET)
              : tables;
            return (
              <>
                <Stack direction="row" spacing={1} alignItems="center">
                  <FormControl
                    size="small"
                    disabled={!isCaptureOk || busy || tablesLoading || visibleTables.length === 0}
                    fullWidth
                  >
                    <InputLabel id="table-select-label">table_id</InputLabel>
                    <Select
                      labelId="table-select-label"
                      label="table_id"
                      value={tableId}
                      onChange={(e) => setTableId(e.target.value)}
                      renderValue={(val) => {
                        const t = visibleTables.find((x) => (x.table_id || x.id) === val);
                        if (!t) return val;
                        const name = t.name || t.title || t.description;
                        const min = extractMinBet(t);
                        const max = extractMaxBet(t);
                        const limitsStr = min != null ? ` [${min}${max != null ? `-${max}` : ""}]` : "";
                        return name ? `${val} — ${name}${limitsStr}` : `${val}${limitsStr}`;
                      }}
                    >
                      {visibleTables.map((t) => {
                        const id = t.table_id || t.id;
                        const name = t.name || t.title || t.description;
                        const min = extractMinBet(t);
                        const max = extractMaxBet(t);
                        const limitsStr =
                          min != null ? ` [${min}${max != null ? `-${max}` : ""}]` : " [limits ?]";
                        return (
                          <MenuItem key={id} value={id}>
                            {name ? `${id} — ${name}${limitsStr}` : `${id}${limitsStr}`}
                          </MenuItem>
                        );
                      })}
                    </Select>
                  </FormControl>
                  <IconButton
                    size="small"
                    onClick={refreshTables}
                    disabled={!isCaptureOk || busy || tablesLoading}
                    title="재조회"
                  >
                    {tablesLoading ? <CircularProgress size={18} /> : <RefreshIcon fontSize="small" />}
                  </IconButton>
                </Stack>

                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={filterMin1000}
                      onChange={(e) => setFilterMin1000(e.target.checked)}
                    />
                  }
                  label={`최소 베팅 ${MIN_BET_TARGET} 만 보기 (전체 ${tables.length}개 중 ${visibleTables.length}개)`}
                />

                {tablesError && (
                  <Alert severity="error" sx={{ mt: 0 }}>{tablesError}</Alert>
                )}
                {isCaptureOk && !tablesLoading && !tablesError && tables.length === 0 && (
                  <Alert severity="info" sx={{ mt: 0 }}>
                    테이블 목록을 가져오려면 새로고침 버튼을 누르세요
                  </Alert>
                )}
                {isCaptureOk && !tablesLoading && filterMin1000 && tables.length > 0 && visibleTables.length === 0 && (
                  <Alert severity="warning" sx={{ mt: 0 }}>
                    최소 베팅 {MIN_BET_TARGET}원짜리 테이블이 없습니다. 필터를 끄고 전체 보기.
                  </Alert>
                )}
              </>
            );
          })()}
        </Stack>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>취소</Button>
        <Button onClick={handleStart} disabled={!canStart} variant="contained">
          자동 베팅 시작
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AutoStartDialog;
