import { useEffect, useState } from "react";

import type { Weather } from "../../api/schema";
import { fetchWeather } from "../api";

/** いまの天気予報。開いたときに 1 回だけ読み、読めなければ error にその理由を入れる */
export function useWeather() {
  const [weather, setWeather] = useState<Weather | null>(null);
  const [error, setError] = useState<string>();
  useEffect(() => {
    fetchWeather()
      .then(setWeather)
      .catch((e: Error) => setError(e.message));
  }, []);
  return { weather, error };
}
