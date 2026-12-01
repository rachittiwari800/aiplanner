export interface WeatherForecast {
  location: string;
  current: {
    temperature: number;
    apparentTemperature: number;
    humidity: number;
    windSpeed: number;
    precipitationProbability: number;
    condition: string;
  };
  days: Array<{
    date: string;
    dayName: string;
    high: number;
    low: number;
    precipitationProbability: number;
    condition: string;
  }>;
}

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    precipitation_probability?: number;
    weather_code?: number;
  };
  daily?: {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
    weather_code?: number[];
  };
}

const conditionForCode = (code: number) => {
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 55) return 'Drizzle';
  if (code === 56 || code === 57) return 'Freezing drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code === 85 || code === 86) return 'Snow showers';
  if (code === 95 || code === 96 || code === 99) return 'Thunderstorms';
  return 'Unknown';
};

export async function getWeatherForecast(location: string, latitude: number, longitude: number): Promise<WeatherForecast> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(latitude));
  url.searchParams.set('longitude', String(longitude));
  url.searchParams.set('current', 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,precipitation_probability,weather_code');
  url.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code');
  url.searchParams.set('forecast_days', '5');
  url.searchParams.set('timezone', 'auto');

  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error('Weather service is temporarily unavailable');
  const data = await response.json() as OpenMeteoResponse;
  if (!data.current || !data.daily?.time?.length) throw new Error('Weather data is unavailable for this location');
  const daily = data.daily;
  const dates: string[] = daily.time ?? [];

  return {
    location,
    current: {
      temperature: Math.round(data.current.temperature_2m ?? 0),
      apparentTemperature: Math.round(data.current.apparent_temperature ?? data.current.temperature_2m ?? 0),
      humidity: Math.round(data.current.relative_humidity_2m ?? 0),
      windSpeed: Math.round(data.current.wind_speed_10m ?? 0),
      precipitationProbability: Math.round(data.current.precipitation_probability ?? 0),
      condition: conditionForCode(data.current.weather_code ?? 0),
    },
    days: dates.map((date, index) => ({
      date,
      dayName: new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' }),
      high: Math.round(daily.temperature_2m_max?.[index] ?? 0),
      low: Math.round(daily.temperature_2m_min?.[index] ?? 0),
      precipitationProbability: daily.precipitation_probability_max?.[index] ?? 0,
      condition: conditionForCode(daily.weather_code?.[index] ?? 0),
    })),
  };
}
