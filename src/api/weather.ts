// /api/weather: the forecast for one place, from Open-Meteo, which needs no key.
// The place is WEATHER_LATITUDE and WEATHER_LONGITUDE (and WEATHER_PLACE, its name), set as secrets in production
// and in .dev.vars for just dev: the repo is public, so it never names the place.
// Cloudflare keeps Open-Meteo's answer for CACHE_SECONDS, so opening the page often asks Open-Meteo little.
import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { Weather } from "./schema";
import { failure, json } from "./validate";

const CACHE_SECONDS = 30 * 60;

type Place = { WEATHER_LATITUDE?: string; WEATHER_LONGITUDE?: string; WEATHER_PLACE?: string };

// Forecast is the part of Open-Meteo's answer this reads: every block is columns, one array per variable.
type Forecast = {
  current: {
    time: string;
    weather_code: number;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
  };
  hourly: {
    time: string[];
    weather_code: number[];
    temperature_2m: number[];
    precipitation_probability: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
  };
};

const forecastUrl = (latitude: string, longitude: string) =>
  "https://api.open-meteo.com/v1/forecast?" +
  new URLSearchParams({
    latitude,
    longitude,
    current: "weather_code,temperature_2m,apparent_temperature,relative_humidity_2m",
    hourly: "weather_code,temperature_2m,precipitation_probability",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: "Asia/Tokyo",
    forecast_days: "3",
  }).toString();

// toWeather turns Open-Meteo's columns into rows, keeping the hours from the current one to the end of tomorrow.
export const toWeather = (place: string, f: Forecast): Weather => {
  const hour = f.current.time.slice(0, 13);
  const lastDay = f.daily.time[1];
  return {
    place,
    now: {
      time: f.current.time,
      code: f.current.weather_code,
      temp: f.current.temperature_2m,
      feels: f.current.apparent_temperature,
      humidity: f.current.relative_humidity_2m,
    },
    hours: f.hourly.time
      .map((time, i) => ({
        time,
        code: f.hourly.weather_code[i],
        temp: f.hourly.temperature_2m[i],
        pop: f.hourly.precipitation_probability[i],
      }))
      .filter((h) => h.time.slice(0, 13) >= hour && h.time.slice(0, 10) <= lastDay),
    days: f.daily.time.map((date, i) => ({
      date,
      code: f.daily.weather_code[i],
      max: f.daily.temperature_2m_max[i],
      min: f.daily.temperature_2m_min[i],
      pop: f.daily.precipitation_probability_max[i],
    })),
  };
};

export const weather = new OpenAPIHono<{ Bindings: Env }>().openapi(
  createRoute({
    method: "get",
    path: "/",
    responses: {
      200: json(Weather, "the forecast for the place"),
      502: failure("Open-Meteo did not answer"),
      503: failure("no place is set"),
    },
  }),
  async (c) => {
    const env = c.env as Place;
    if (!env.WEATHER_LATITUDE || !env.WEATHER_LONGITUDE) {
      return c.json({ error: "no place: set WEATHER_LATITUDE and WEATHER_LONGITUDE" }, 503);
    }
    const res = await fetch(forecastUrl(env.WEATHER_LATITUDE, env.WEATHER_LONGITUDE), {
      cf: { cacheTtl: CACHE_SECONDS, cacheEverything: true },
    });
    if (!res.ok) return c.json({ error: `Open-Meteo answered ${res.status}` }, 502);
    return c.json(toWeather(env.WEATHER_PLACE ?? "", (await res.json()) as Forecast), 200);
  },
);
