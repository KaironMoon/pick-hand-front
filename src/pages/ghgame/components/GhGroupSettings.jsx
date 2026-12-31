import { Alert, Box, Button, Dialog, DialogActions, DialogContent } from "@mui/material";
import { GH_GAMES_API } from "@/constants/api-url";
import GhStrategyRounds, { RoundGuide } from "./GhStrategyRounds";
import useGhStrategySettings from "./useGhStrategySettings";
import styles from "./GhGroupSettings.module.css";

const steps = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const fiveSteps = steps.slice(0, 5);

function Field({ name, label, orange = false, input }) {
  return <label className={orange ? styles.orange : styles.field}>
    {label}
    <input type="number" step={0.1} inputMode="decimal" {...input} aria-label={name + " " + label} />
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
    <GhStrategyRounds name={name} value={form.section} onChange={form.update} />
    {children}
  </section>;
}

const grades = [1, 2, 3];

function BasicFields({ name, form, individual = false, fixed = false, grade }) {
  const prefix = grade > 1 ? `grade_${grade}_` : "";
  const title = grade ? `${name} ${grade}등급` : name;
  return <div className={styles.stack}>
    <div className={styles.row}>
      <Field name={title} label="목표획득" input={form.input(prefix + "goal")} />
      {individual && <strong>번호별 목표획득</strong>}
    </div>
    <strong className={styles.row}>배팅설정
      {grade && <span className={styles.grade} data-grade={grade}>{grade}등급</span>}
    </strong>
    {(fixed ? fiveSteps : steps).map(step => <div key={step} className={styles.row}>
      <Field name={title} label={step + "단계"} input={form.input(prefix + "amount_" + step)} />
      {individual && <label className={styles.convert}>
        <input type="checkbox" {...form.convert(step)} aria-label={name + " " + step + "단계 미적중시 발동픽 Z로 변환"} />
        단계 미적중 시 발동픽 Z로 변환
      </label>}
      {fixed && step < 5 && <>
        <Field orange name={name + " " + step + "단계"} label="누적 손실" input={form.input("loss_" + step)} />
        <strong>도달 시 다음 단계</strong>
      </>}
    </div>)}
  </div>;
}

function FixedMartin({ name, form }) {
  const percent = (key, label) => <select {...form.input(key)} aria-label={name + " 마틴A " + label}>
    <option value="">%</option>
    {Array.from({ length: 101 }, (_, value) => <option key={value} value={value}>{value}%</option>)}
  </select>;
  return <div className={styles.martin}>
    <label><input type="checkbox" {...form.check("martin_enabled")} aria-label={name + " 마틴A 사용"} />
      <strong>마틴A 자동 전환</strong>
    </label>
    <div>목표액의 {percent("martin_trigger", "도달률")} 도달 후 전체 누적 순손익이 0P 이하가 되면</div>
    <div>목표액을 {percent("martin_reduction", "감소율")} 줄이고 마틴A 1단계부터 시작합니다.</div>
    <div className={styles.martinAmounts}>
      {steps.map(step => <Field key={step} name={name + " 마틴A"} label={step + "단"}
        input={form.input("martin_amount_" + step)} />)}
    </div>
    <span>적중하면 1단계로 복귀합니다. 줄인 목표액을 달성하거나 마지막 설정 단계에서 미적중하면 종료합니다.</span>
  </div>;
}

function GradeConditions({ name, form, board }) {
  return <div className={styles.conditions}>
    {grades.map(grade => <label key={grade} data-grade={grade}>
      <strong>{grade}등급</strong>
      {grade === 3 ? `1~${board}번 중 해당 번호의 정픽 승률이` : "전체 정픽 승률이"}
      <select {...form.input("rate_" + grade)} aria-label={name + " " + grade + "등급 기준 승률"}>
        <option value="">미지정</option>
        {Array.from({ length: 101 }, (_, value) => <option key={value} value={value}>{value}%</option>)}
      </select>
      {grade === 3 ? "이하면 Z픽으로 진입하고, 이후 번호별 승률에 따라 정픽과 Z픽을 전환합니다."
        : `${grade === 1 ? "이하" : "이상"}이면 정픽으로 진입합니다. 1단계로 돌아오면 등급을 다시 판정합니다.`}
    </label>)}
    <span>3등급 → 1등급 → 2등급 순으로 판정합니다. 조건이 없거나 해당 등급의 목표를 달성했으면 대기합니다.</span>
  </div>;
}

function PickRules({ name, board, form }) {
  return <div className={styles.rules}>
    <strong>{name} 승률 최하위 조건</strong>
    {["", "_2"].map((suffix, i) => {
      const title = `${name} 조건 ${i + 1} `;
      const count = (key, label) => <select {...form.input(key + suffix)} aria-label={title + label}>
        <option value="" />
        {Array.from({ length: board }, (_, row) => <option key={row} value={row + 1}>{row + 1}</option>)}
      </select>;
      return <div key={suffix} className={styles.rule}>
        <label><input type="checkbox" {...form.check("sum_enabled" + suffix)} aria-label={title + "합계 사용"} />합계</label>
        {count("sum_rows", "합계")}
        <span>도달 시 정픽 승률 최하위</span>
        {count("lowest_rows", "승률 최하위 개수")}
        <span>개를 발동픽 Z</span>
      </div>;
    })}
  </div>;
}

export default function GhGroupSettings({ label, blocked, autoZ }) {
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
    const update = (key, value) => setDraft(current => ({
      ...current, [name]: { ...current[name], [key]: value },
    }));
    return {
      section, update,
      enabled: !!section.enabled,
      toggle: () => update("enabled", !section.enabled),
      input: key => ({ value: section[key] ?? "", onChange: event => update(key, event.target.value) }),
      convert: step => ({
        checked: !!section["convert_" + step],
        onChange: event => {
          const checked = event.target.checked;
          setDraft(current => {
            const next = { ...current[name] };
            for (const n of steps) delete next["convert_" + n];
            if (checked) next["convert_" + step] = true;
            return { ...current, [name]: next };
          });
        },
      }),
      check: key => ({ checked: !!section[key], onChange: event => update(key, event.target.checked) }),
    };
  }
  const aForm = fields(individual);
  const gForm = fields(group);
  const fixedForm = fields(fixed);
  return <>
    <Box component="button" type="button"
      aria-haspopup="dialog"
      title={autoZ ? board + "매차트 자동Z 사용 중 · 수동 테스트 금액 설정" : undefined}
      onClick={() => setOpen(true)} sx={{ bgcolor: configured ? "#0e693d" : "#000", cursor: "pointer" }}>
      {label}
    </Box>
    <Dialog open={open} onClose={() => persist(false)} maxWidth="xl" fullWidth
      PaperProps={{ "aria-label": individual + " / " + group + " 설정", sx: {
        bgcolor: "#fff", color: "#14191f", backgroundImage: "none", maxWidth: 1360,
        m: { xs: 1, sm: 3 }, width: "calc(100% - 16px)",
      } }}>
      <DialogContent sx={{ px: { xs: 1.5, sm: 3 } }}>
        {error && <Alert severity="error">{error}</Alert>}
        {autoZ
          ? <Alert severity="info">수동 입력·슈 복사 시 자동Z가 픽 방향을 결정합니다. 선택한 전략의 금액·단계·목표를 적용하며 전략 자체의 Z 반전은 무시합니다.</Alert>
          : null}
        {locked && !loading && !error && <Alert severity="info">게임 중에는 설정을 변경할 수 없습니다.</Alert>}
        <fieldset disabled={disabled} className={styles.panels}>
          <Panel name={individual} form={aForm} description="번호별로 지정한 목표획득">
            <BasicFields name={individual} form={aForm} individual />
          </Panel>
          <Panel name={group} form={gForm} description={`1번~${board}번 통합, 등급별 목표획득`}>
            <div className={styles.columns}>
              {grades.map(grade => <BasicFields key={grade} name={group} form={gForm} grade={grade} />)}
            </div>
          </Panel>
          <Panel name={fixed} form={fixedForm}
            description={`1번~${board}번 통합, 정픽 고정 배팅`}>
            <BasicFields name={fixed} form={fixedForm} fixed />
            <div className={styles.returns}>
              {fiveSteps.slice(1).map(step => <label key={step}>
                {step}단계에서 전체 누적 순이익이{" "}
                <input type="number" step={0.1} inputMode="decimal" {...fixedForm.input("return_" + step)}
                  aria-label={fixed + " " + step + "단계 복귀 획득"} /> P에 도달하면 1단계 복귀
              </label>)}
            </div>
            <FixedMartin name={fixed} form={fixedForm} />
          </Panel>
          <GradeConditions name={group} form={gForm} board={board} />
          <div className={styles.generalRules}><PickRules name={group} board={board} form={gForm} /></div>
          <PickRules name={fixed} board={board} form={fixedForm} />
        </fieldset>
        <Box sx={{ fontSize: 12, mt: 2, color: "#505965", lineHeight: 1.7 }}>
          <RoundGuide />
          금액은 0.1P 단위입니다. 목표획득은 누적 순이익 기준이며, 0P 또는 미입력이면 제한이 없습니다.
          <br />{individual}는 번호별 목표를 달성하면 해당 번호만 건너뜁니다. Z 변환은 한 단계만 선택할 수 있고 적중까지 유지됩니다.
          <br />{individual}와 {group}는 적중하거나 마지막 단계에서 미적중하면 1단계로 돌아갑니다.
          <br />{fixed}의 손실과 복귀 기준은 전체 누적 순손익입니다. 마틴A로 전환해도 누적 순손익은 유지됩니다. 미입력한 조건은 적용하지 않습니다.
          <br />합계는 픽이 나온 번호 수입니다. 두 조건을 모두 충족하면 아래 조건을 적용합니다. 승률 기록이 없는 번호는 순위에서 제외하며 동률이면 낮은 번호가 우선입니다.
          <br />승률 최하위 조건은 {group}의 모든 등급에 적용합니다. 사용안함으로 전환해도 입력값은 유지됩니다.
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
