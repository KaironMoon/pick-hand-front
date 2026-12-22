import { Alert, Box, Button, Dialog, DialogActions, DialogContent } from "@mui/material";
import { GH_GAMES_API } from "@/constants/api-url";
import useGhStrategySettings from "./useGhStrategySettings";
import styles from "./GhGroupSettings.module.css";

const steps = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const fiveSteps = steps.slice(0, 5);

function Field({ name, label, orange = false, input, disabled = false }) {
  return <label className={orange ? styles.orange : styles.field}>
    {label}
    <input type="number" step={0.1} inputMode="decimal" disabled={disabled} {...input} aria-label={name + " " + label} />
  </label>;
}

function Panel({ name, description, form, children }) {
  return <section aria-label={name}>
    <h3>{name}<span>{description}</span></h3>
    <div className={styles.heading}>
      {name}
      <button type="button" aria-pressed={form.enabled} aria-label={name + " 사용 여부"}
        className={form.enabled ? styles.active : undefined} onClick={form.toggle}>
        {form.enabled ? "사용함" : "사용안함"}
      </button>
    </div>
    {children}
  </section>;
}

function BasicFields({ name, form, individual = false, fixed = false }) {
  return <div className={styles.stack}>
    <div className={styles.row}>
      <Field name={name} label="목표획득" disabled={fixed} input={form.input("goal")} />
      {individual && <strong>번호별 목표획득</strong>}
    </div>
    <strong>배팅설정</strong>
    {(fixed ? fiveSteps : steps).map(step => <div key={step} className={styles.row}>
      <Field name={name} label={step + "단계"} disabled={fixed && step !== 1} input={form.input("amount_" + step)} />
      {individual && <label className={styles.convert}>
        <input type="checkbox" {...form.check("convert_" + step)} aria-label={name + " " + step + "단계 미적중시 발동픽 Z로 변환"} />
        단계 미적중시 발동픽 Z로 변환
      </label>}
      {fixed && step < 5 && <>
        <Field orange name={name + " " + step + "단계"} label="손실" disabled />
        <strong>일때 다음단계</strong>
      </>}
    </div>)}
  </div>;
}

function RecoveryFields({ name, form }) {
  return <div className={styles.recovery}>
    <Field orange name={name} label="손실" input={form.input("loss_limit")} />
    {[1, 2, 3, 4].map(group => {
      const title = name + " " + group + "세트";
      return <div key={group} className={styles.stack}>
        <Field orange name={title} label="목표" input={form.input(`orange_${group}_goal`)} />
        {fiveSteps.map(step => <Field orange key={step} name={title} label={step + "단"} input={form.input(`orange_${group}_amount_${step}`)} />)}
        <label>어시<select disabled aria-label={title + " 어시"} /></label>
      </div>;
    })}
  </div>;
}

function PickRule({ name, board, form }) {
  function count(key, label) {
    return <select disabled={!form} {...form?.input(key)} aria-label={name + " " + label}>
      <option value="" />
      {form && Array.from({ length: board }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
    </select>;
  }
  return <div className={styles.rule}>
    <label><input type="checkbox" disabled={!form} {...form?.check("sum_enabled")} aria-label={name + " 합계 사용"} />합계</label>
    {count("sum_rows", "합계")}
    <span>입력시 1번~{board}번중 W최하위</span>
    {count("lowest_rows", "W최하위 개수")}
    <span>개를 {form && board === 10 ? "정방향" : "발동픽 Z"}</span>
  </div>;
}

export default function GhGroupSettings({ label, blocked }) {
  const isSix = label.startsWith("6");
  const board = isSix ? 6 : 10;
  const individual = board + "A";
  const group = board + "G";
  const fixed = group + "고정";
  const { open, setOpen, saved, draft, setDraft, locked, loading, saving, error, persist } =
    useGhStrategySettings(GH_GAMES_API.GROUP_SETTINGS(board), blocked);
  const configured = Object.values(saved).some(section => section.enabled);
  const disabled = locked || loading || saving;

  function fields(name) {
    const section = draft[name] || {};
    const update = (key, value) => setDraft({ ...draft, [name]: { ...section, [key]: value } });
    return {
      enabled: !!section.enabled,
      toggle: () => update("enabled", !section.enabled),
      input: key => ({ value: section[key] ?? "", onChange: event => update(key, event.target.value) }),
      check: key => ({ checked: !!section[key], onChange: event => update(key, event.target.checked) }),
    };
  }
  const aForm = fields(individual);
  const gForm = fields(group);
  const fixedForm = fields(fixed);
  return <>
    <Box component="button" type="button"
      aria-haspopup="dialog" onClick={() => setOpen(true)} sx={{ bgcolor: configured ? "#0e693d" : "#000", cursor: "pointer" }}>
      {label}
    </Box>
    <Dialog open={open} onClose={() => persist(false)} maxWidth="xl" fullWidth
      PaperProps={{ "aria-label": individual + " / " + group + " 설정", sx: {
        bgcolor: "#fff", color: "#14191f", backgroundImage: "none", maxWidth: 1290,
        m: { xs: 1, sm: 3 }, width: "calc(100% - 16px)",
      } }}>
      <DialogContent sx={{ px: { xs: 1.5, sm: 3 } }}>
        {error && <Alert severity="error">{error}</Alert>}
        {locked && !loading && !error && <Alert severity="info">게임 중에는 설정을 변경할 수 없습니다.</Alert>}
        <fieldset disabled={disabled} className={styles.panels}>
          <Panel name={individual} form={aForm} description={isSix && "각 번호별로 지정한 목표획득"}>
            <BasicFields name={individual} form={aForm} individual />
          </Panel>
          <Panel name={group} form={gForm} description={isSix && "1번~6번 통합으로 지정한 목표획득"}>
            <div className={styles.columns}>
              <BasicFields name={group} form={gForm} />
              <RecoveryFields name={group} form={gForm} />
            </div>
            <PickRule name={group} board={board} />
          </Panel>
          <Panel name={fixed} form={fixedForm}
            description={isSix ? "1번~6번 통합으로 게임 마감까지 고정뱃" : "1번~10번 통합으로 게임 마감까지 발동픽 Z로 고정뱃"}>
            <BasicFields name={fixed} form={fixedForm} fixed />
            <div className={styles.returns}>
              {fiveSteps.slice(1).map(step => <label key={step}>
                {step}단계로 이동하여 진행된 총 획득이{" "}
                <input type="number" disabled aria-label={fixed + " " + step + "단계 복귀 획득"} /> 인 경우 1단계로 이동한다
              </label>)}
            </div>
            <PickRule name={fixed} board={board} form={fixedForm} />
          </Panel>
        </fieldset>
        <Box sx={{ fontSize: 12, mt: 2, color: "#505965" }}>
          목표획득과 주황색 목표는 누적 순이익(P) 기준이며 0.1P 단위로 입력합니다.
          <br />기본 목표가 0P이면 게임 마감까지 목표 제한 없이 진행하고, 주황색 목표가 0P이면 주황색에 진입하지 않습니다.
          <br />{fixed}은 1단계 금액(P)으로 {board}매 발동픽{isSix ? "과 같은 방향" : "의 반대 방향(Z)"}에 배팅합니다.
          <br />픽이 나온 번호 수가 합계에 도달한 판부터 매판 W 하위 번호만 {isSix ? "반대 방향(Z)" : "정방향"}으로 배팅합니다. 동점이면 낮은 번호가 우선입니다.
          <br />W는 {fixed}의 최종 발동픽이 적중한 횟수입니다.
          <br />{individual}와 {group}는 설정만 저장합니다. 사용안함으로 전환해도 입력값은 유지됩니다.
        </Box>
      </DialogContent>
      <DialogActions sx={{ borderTop: "1px solid #ddd", px: 2 }}>
        <Button disabled={disabled} onClick={() => persist(true)}
          title={label + " 전체 초기화"} sx={{ color: "#bf2525", mr: "auto" }}>삭제</Button>
        <Box sx={{ color: "#555", fontSize: 12 }}>{saving ? "저장 중…" : !locked && "닫으면 자동 저장됩니다."}</Box>
        <Button disabled={saving} onClick={() => persist(false)} sx={{ color: "#143f70", fontWeight: 700 }}>닫기</Button>
      </DialogActions>
    </Dialog>
  </>;
}
