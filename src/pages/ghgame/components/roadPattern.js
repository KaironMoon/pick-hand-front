import { useEffect, useState } from "react";
import { GH_GAMES_API } from "@/constants/api-url";
import apiCaller from "@/services/api-caller";

export const patternColor = code => code === "BL" ? "#80deea" : "#c9b6f5";
export const patternNames = { D: "데칼", G: "그림자", T: "그림패턴", DG: "DG", BL: "알패턴" };

export function useRoadPattern(minimum, setMinimum, board, readOnly, replayMinimum) {
  const endpoint = GH_GAMES_API.TN999_PATTERN + (board ? "?board=" + board : "");
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    if ((readOnly && !board) || status !== "loading") return;
    let active = true;
    apiCaller.get(endpoint).then(({ data }) => {
      if (!active) return;
      setMinimum(data.minimum);
      setStatus("ready");
    }).catch(() => {
      if (active) setStatus("loadError");
    });
    return () => { active = false; };
  }, [status, setMinimum, readOnly, board, endpoint]);

  async function save(value) {
    setStatus("saving");
    try {
      const { data } = await apiCaller.put(endpoint, { minimum: value });
      setMinimum(data.minimum);
      setStatus("ready");
    } catch {
      setStatus("saveError");
    }
  }

  return { minimum: readOnly && !board ? replayMinimum ?? null : minimum, status, save, retry: () => setStatus("loading") };
}
