import { memo, useEffect, useState } from "react";
import { GH_GAMES_API } from "@/constants/api-url";
import apiCaller from "@/services/api-caller";
import "./GhPatternStats.css";

const numbers = length => Array.from({ length }, (_, i) => i + 1);

function PatternCells({ pattern }) {
  return Array.from(pattern, (side, i) => <td key={i} data-side={side}>{side}</td>);
}

function PrefixTable({ data }) {
  const { size, outcomes, rows } = data;
  return <table aria-label={`첫 ${size}회차 패턴별 후속 3판`}>
    <thead><tr>
      <th aria-label="번호" />
      {numbers(size).map(n => <th key={n}>{n}</th>)}
      <th>발동</th>
      {outcomes.flatMap(pattern => [
        <th key={pattern} className="split">{size + 1}</th>,
        <th key={pattern + "b"}>{size + 2}</th>,
        <th key={pattern + "c"}>{size + 3}</th>,
        <th key={pattern + "total"}>발동</th>,
      ])}
    </tr></thead>
    <tbody>{rows.map(({ number, pattern, total, counts }) =>
      <tr key={pattern}>
        <th scope="row">{number}</th>
        <PatternCells pattern={pattern} />
        <td className="count">{total}</td>
        {outcomes.flatMap((next, i) => [
          <td key={next} className="split" data-side={next[0]}>{next[0]}</td>,
          <PatternCells key={next + "tail"} pattern={next.slice(1)} />,
          <td key={next + "total"} className="count">{counts[i]}</td>,
        ])}
      </tr>
    )}</tbody>
  </table>;
}

function BeadTable({ data, selectSize, board, columns, minSize }) {
  const positions = numbers(columns);
  const { size, row, rows, outcomes } = data;
  return <table aria-label={`${board}매${row} 패턴별 다음 결과`}>
    <thead><tr>
      <th>발동</th>
      {positions.map(n => <th key={n}>
        {n <= minSize ? n : <button type="button" aria-pressed={n === size + 1}
          aria-label={`${n}번째 결과`} onClick={() => selectSize(n - 1)}>{n}</button>}
      </th>)}
      {size === columns - 1 && <th>횟수</th>}
    </tr></thead>
    <tbody>{rows.flatMap(({ pattern, total, counts }) => outcomes.map((next, i) =>
      <tr key={pattern + next}>
        {i === 0 && <td rowSpan={2} className="count">{total}</td>}
        <PatternCells pattern={pattern} />
        <td className="split" data-side={next}>{next}</td>
        <td className="count" data-side={next}>{counts[i]}</td>
        {positions.slice(size + 2).map(n => <td key={n} />)}
      </tr>
    ))}</tbody>
  </table>;
}

function StatsPanel({ board = 0 }) {
  const bead = board > 0;
  const minSize = board === 10 ? 2 : 3;
  const columns = board === 10 ? 7 : 12;
  const [query, setQuery] = useState({ row: bead ? 1 : 0, size: bead ? minSize : 6, page: 1 });
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const { size, row, page } = query;
  const title = bead ? `${board}매 행별 통계` : "슈 시작 패턴 통계";

  useEffect(() => {
    let active = true;
    let timer;
    async function refresh() {
      try {
        if (!document.hidden) {
          const response = await apiCaller.get(GH_GAMES_API.PATTERN_STATS, bead ? { ...query, board } : query);
          if (active) {
            setData(response.data);
            setFailed(false);
          }
        }
      } catch {
        if (active) setFailed(true);
      }
      if (active) timer = setTimeout(refresh, 10000);
    }
    refresh();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, retry, bead, board]);

  function select(change) {
    setQuery({ ...query, page: 1, ...change });
    setFailed(false);
    setData(null);
  }

  return <section className="gh-pattern-stats" aria-label={title}>
    <div className="tools">
      {(bead ? numbers(board) : [6, 12]).map(n =>
        <button type="button" key={n} aria-pressed={n === (bead ? row : size)}
          onClick={() => select(bead ? { row: n } : { size: n })}>
          {bead ? `${board}매${n}` : `1~${n}`}
        </button>)}
      {bead && <span>다음 결과 선택 · {minSize + 1}~{columns}</span>}
      {data?.pages > 1 && <div className="pages">
        <button type="button" disabled={page === 1} onClick={() => select({ page: page - 1 })}>이전</button>
        <select aria-label={`${title} 페이지`} value={page} onChange={e => select({ page: Number(e.target.value) })}>
          {Array.from({ length: data.pages }, (_, i) =>
            <option key={i} value={i + 1}>{i + 1} / {data.pages}</option>)}
        </select>
        <button type="button" disabled={page === data.pages} onClick={() => select({ page: page + 1 })}>다음</button>
      </div>}
    </div>
    {failed && <div role="alert">통계를 불러오지 못했습니다. <button type="button" onClick={() => setRetry(n => n + 1)}>다시 시도</button></div>}
    {!data && !failed && <span role="status">통계 조회 중…</span>}
    {data && <div className="grid-scroll" key={`${row}-${size}-${page}`} tabIndex={0}>
      {bead ? <BeadTable board={board} columns={columns} minSize={minSize} data={data} selectSize={value => select({ size: value })} /> : <PrefixTable data={data} />}
    </div>}
  </section>;
}

export default memo(function GhPatternStats() {
  return <>
    <StatsPanel />
    <StatsPanel board={6} />
    <StatsPanel board={10} />
  </>;
});
