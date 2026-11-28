export type WeatherConditionType = 'sunny' | 'rain' | 'storm' | 'cloudy' | 'breeze';

export interface WeatherForecastSlot {
  label: string;
  tempC: number;
  condition: WeatherConditionType;
}

export interface WeatherSnapshot {
  cityId: string;
  cityName: string;
  tempC: number;
  feelsLikeC: number;
  conditionLabel: string;
  conditionType: WeatherConditionType;
  humidityPct: number;
  windKmh: number;
  updatedAt: string;
  payloadBytes: number;
  forecast: WeatherForecastSlot[];
}

export interface WeatherCityOption {
  id: string;
  name: string;
}

export const WEATHER_CITIES: WeatherCityOption[] = [
  { id: 'delhi', name: 'New Delhi' },
  { id: 'mumbai', name: 'Mumbai' },
  { id: 'bengaluru', name: 'Bengaluru' },
  { id: 'jaipur', name: 'Jaipur' },
  { id: 'varanasi', name: 'Varanasi' },
];

const MOCK_CITY_BASE: Record<string, Omit<WeatherSnapshot, 'updatedAt' | 'payloadBytes'>> = {
  delhi: {
    cityId: 'delhi',
    cityName: 'New Delhi',
    tempC: 27,
    feelsLikeC: 28,
    conditionLabel: 'Clear Evening Haze',
    conditionType: 'sunny',
    humidityPct: 44,
    windKmh: 11,
    forecast: [
      { label: '18:00', tempC: 25, condition: 'breeze' },
      { label: '21:00', tempC: 21, condition: 'cloudy' },
      { label: '00:00', tempC: 18, condition: 'cloudy' },
      { label: '06:00', tempC: 16, condition: 'sunny' },
    ],
  },
  mumbai: {
    cityId: 'mumbai',
    cityName: 'Mumbai',
    tempC: 29,
    feelsLikeC: 33,
    conditionLabel: 'Monsoon Showers',
    conditionType: 'rain',
    humidityPct: 84,
    windKmh: 22,
    forecast: [
      { label: '18:00', tempC: 28, condition: 'rain' },
      { label: '21:00', tempC: 27, condition: 'storm' },
      { label: '00:00', tempC: 26, condition: 'rain' },
      { label: '06:00', tempC: 26, condition: 'cloudy' },
    ],
  },
  bengaluru: {
    cityId: 'bengaluru',
    cityName: 'Bengaluru',
    tempC: 22,
    feelsLikeC: 22,
    conditionLabel: 'Cool Monsoon Breeze',
    conditionType: 'breeze',
    humidityPct: 68,
    windKmh: 16,
    forecast: [
      { label: '18:00', tempC: 21, condition: 'breeze' },
      { label: '21:00', tempC: 19, condition: 'cloudy' },
      { label: '00:00', tempC: 18, condition: 'rain' },
      { label: '06:00', tempC: 17, condition: 'breeze' },
    ],
  },
  jaipur: {
    cityId: 'jaipur',
    cityName: 'Jaipur',
    tempC: 31,
    feelsLikeC: 31,
    conditionLabel: 'Warm & Sunny',
    conditionType: 'sunny',
    humidityPct: 28,
    windKmh: 14,
    forecast: [
      { label: '18:00', tempC: 28, condition: 'sunny' },
      { label: '21:00', tempC: 24, condition: 'breeze' },
      { label: '00:00', tempC: 20, condition: 'breeze' },
      { label: '06:00', tempC: 19, condition: 'sunny' },
    ],
  },
  varanasi: {
    cityId: 'varanasi',
    cityName: 'Varanasi',
    tempC: 26,
    feelsLikeC: 27,
    conditionLabel: 'Passing Clouds',
    conditionType: 'cloudy',
    humidityPct: 61,
    windKmh: 9,
    forecast: [
      { label: '18:00', tempC: 24, condition: 'cloudy' },
      { label: '21:00', tempC: 22, condition: 'breeze' },
      { label: '00:00', tempC: 20, condition: 'cloudy' },
      { label: '06:00', tempC: 19, condition: 'sunny' },
    ],
  },
};

// Mock Weather API returning compact JSON payload (< 1.2 KB) for Indradev's < 5 MB footprint
export async function fetchIndradevWeather(cityId: string): Promise<WeatherSnapshot> {
  await new Promise((resolve) => setTimeout(resolve, 210));
  const base = MOCK_CITY_BASE[cityId] || MOCK_CITY_BASE.delhi;
  const jitter = Math.floor(Math.random() * 3) - 1; // -1, 0, or +1 °C live refresh variation
  const tempC = base.tempC + jitter;
  const feelsLikeC = base.feelsLikeC + jitter;
  const nowStr = new Date().toTimeString().slice(0, 5);

  const snapshot: WeatherSnapshot = {
    ...base,
    tempC,
    feelsLikeC,
    updatedAt: nowStr,
    payloadBytes: 842 + Math.floor(Math.random() * 140),
    forecast: base.forecast.map((slot) => ({
      ...slot,
      tempC: slot.tempC + jitter,
    })),
  };

  return snapshot;
}
