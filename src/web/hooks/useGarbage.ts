import { useEffect, useState } from "react";

import type { GarbageDay } from "../../api/schema";
import { fetchGarbage } from "../api";

/** from から to までのごみの収集日。開いたときに 1 回だけ読み、読めなければ error にその理由を入れる */
export function useGarbage(from: string, to: string) {
  const [days, setDays] = useState<GarbageDay[] | null>(null);
  const [error, setError] = useState<string>();
  useEffect(() => {
    fetchGarbage(from, to)
      .then(setDays)
      .catch((e: Error) => setError(e.message));
  }, [from, to]);
  return { days, error };
}
