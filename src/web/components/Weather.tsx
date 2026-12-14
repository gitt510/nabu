import type { Weather as WeatherData } from "../../api/schema";
import { useWeather } from "../hooks/useWeather";
import {
  Caption,
  CloudFogIcon,
  CloudIcon,
  CloudRainIcon,
  CloudSnowIcon,
  CloudStormIcon,
  ErrorText,
  Forecast,
  type ForecastHour,
  Section,
  type Sky,
  SunIcon,
} from "./ui";

// WMO の天気コードの言葉。Open-Meteo が返すのはこの中のどれか
const LABELS: Record<number, string> = {
  0: "Clear",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  56: "Freezing drizzle",
  57: "Freezing drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Freezing rain",
  67: "Freezing rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Light showers",
  81: "Showers",
  82: "Heavy showers",
  85: "Snow showers",
  86: "Snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm",
  99: "Thunderstorm",
};

const sky = (code: number): Sky => ({
  label: LABELS[code] ?? "Unknown",
  icon:
    code <= 1
      ? SunIcon
      : code <= 3
        ? CloudIcon
        : code <= 48
          ? CloudFogIcon
          : (code >= 71 && code <= 77) || code === 85 || code === 86
            ? CloudSnowIcon
            : code >= 95
              ? CloudStormIcon
              : CloudRainIcon,
});

const weekday = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short" });

const hours = (w: WeatherData): ForecastHour[] =>
  w.hours.map((h, i) => ({
    hour: h.time.slice(11, 16),
    sky: sky(h.code),
    // WMO の天気コードは、大きいほど悪い空になるよう並んでいる
    rank: h.code,
    temp: h.temp,
    pop: h.pop,
    day:
      i === 0
        ? "Today"
        : h.time.endsWith("T00:00")
          ? `Tomorrow · ${weekday(h.time.slice(0, 10))}`
          : undefined,
  }));

/** Home の天気。いまの天気と 3 日分、明日の終わりまでの 1 時間ごとの予報 */
export function Weather() {
  const { weather: w, error } = useWeather();
  return (
    <Section
      title="Weather"
      aside={
        w ? (
          <Caption>{[w.place, w.now.time.slice(11, 16)].filter(Boolean).join(" · ")}</Caption>
        ) : null
      }
    >
      {w ? (
        <Forecast
          now={{
            sky: sky(w.now.code),
            temp: w.now.temp,
            details: `Feels ${Math.round(w.now.feels)}° · Humidity ${w.now.humidity}%`,
          }}
          days={w.days.map((d, i) => ({
            name: i === 0 ? "Today" : i === 1 ? "Tomorrow" : weekday(d.date),
            sky: sky(d.code),
            max: d.max,
            min: d.min,
          }))}
          hours={hours(w)}
        />
      ) : null}
      <ErrorText>{error}</ErrorText>
    </Section>
  );
}
