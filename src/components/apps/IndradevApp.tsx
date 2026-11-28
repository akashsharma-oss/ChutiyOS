import React, { useCallback, useEffect, useState } from 'react';
import { Cloud, CloudLightning, CloudRain, Droplets, RefreshCw, Sun, Wind } from 'lucide-react';
import {
  WEATHER_CITIES,
  WeatherConditionType,
  WeatherSnapshot,
  fetchIndradevWeather,
} from '../../data/weatherMockApi';

interface IndradevAppProps {
  onLog: (subsystem: 'LVGL' | 'KERNEL', message: string) => void;
  onToast: (msg: string) => void;
}

function renderConditionIcon(type: WeatherConditionType, sizeClass = 'w-10 h-10') {
  switch (type) {
    case 'sunny':
      return <Sun className={`${sizeClass} text-amber-400`} />;
    case 'rain':
      return <CloudRain className={`${sizeClass} text-sky-400`} />;
    case 'storm':
      return <CloudLightning className={`${sizeClass} text-yellow-300`} />;
    case 'breeze':
      return <Wind className={`${sizeClass} text-teal-300`} />;
    case 'cloudy':
    default:
      return <Cloud className={`${sizeClass} text-slate-300`} />;
  }
}

export const IndradevApp: React.FC<IndradevAppProps> = ({ onLog, onToast }) => {
  const [cityId, setCityId] = useState<string>('delhi');
  const [unit, setUnit] = useState<'C' | 'F'>('C');
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadWeather = useCallback(
    async (targetCity: string, manualRefresh = false) => {
      setLoading(true);
      try {
        const data = await fetchIndradevWeather(targetCity);
        setWeather(data);
        onLog(
          'LVGL',
          `Indradev mock API GET /v1/${targetCity} (${data.payloadBytes} B JSON · 3.6 MB RSS)`
        );
        if (manualRefresh) {
          onToast(`${data.cityName}: ${data.tempC}°C · ${data.conditionLabel}`);
        }
      } finally {
        setLoading(false);
      }
    },
    [onLog, onToast]
  );

  useEffect(() => {
    loadWeather(cityId, false);
  }, [cityId, loadWeather]);

  const formatTemp = (tempC: number) => {
    if (unit === 'C') return `${tempC}°`;
    return `${Math.round((tempC * 9) / 5 + 32)}°`;
  };

  return (
    <div className="flex flex-col h-full bg-[#0E121A] text-slate-100">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-[#151A25] border-b border-white/10 flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold text-white">Indradev</div>
          <div className="text-[10px] font-mono text-sky-400 tabular-nums">
            jsmn + curl · 3.6 MB RSS (&lt; 5 MB)
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setUnit((u) => (u === 'C' ? 'F' : 'C'))}
            className="px-2 py-1 rounded-lg bg-[#0E121A] border border-white/10 text-[11px] font-mono font-semibold text-slate-200 hover:border-sky-400"
            title="Switch °C / °F"
          >
            °{unit}
          </button>
          <button
            onClick={() => loadWeather(cityId, true)}
            disabled={loading}
            aria-label="Refresh weather"
            className="w-8 h-8 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 flex items-center justify-center text-white transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* City Selector Strip */}
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/10 bg-[#11151E] overflow-x-auto os-scroll">
        {WEATHER_CITIES.map((city) => {
          const active = city.id === cityId;
          return (
            <button
              key={city.id}
              onClick={() => setCityId(city.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'bg-[#181E2B] text-slate-300 hover:text-white'
              }`}
            >
              {city.name}
            </button>
          );
        })}
      </div>

      {/* Main Weather View */}
      <div className="flex-1 overflow-y-auto p-3.5 flex flex-col justify-between gap-3 os-scroll">
        {!weather ? (
          <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
            Fetching weather from mock API...
          </div>
        ) : (
          <>
            {/* Primary Condition Card */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-[#172338] to-[#111622] border border-sky-400/20 text-center space-y-2">
              <div className="text-xs font-medium text-sky-300">{weather.cityName}</div>

              <div className="flex items-center justify-center gap-4 py-1">
                {renderConditionIcon(weather.conditionType, 'w-12 h-12')}
                <span className="text-5xl font-display font-bold text-white tabular-nums">
                  {formatTemp(weather.tempC)}
                </span>
              </div>

              <div className="text-sm font-medium text-slate-100">{weather.conditionLabel}</div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                Feels like {formatTemp(weather.feelsLikeC)}
                {unit} · Updated {weather.updatedAt}
              </div>
            </div>

            {/* Compact Metrics Row */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-[#151A25] border border-white/10 flex items-center gap-2.5">
                <Droplets className="w-4 h-4 text-sky-400 shrink-0" />
                <div>
                  <div className="text-[10px] text-slate-400">Humidity</div>
                  <div className="text-sm font-mono font-semibold text-white tabular-nums">
                    {weather.humidityPct}%
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#151A25] border border-white/10 flex items-center gap-2.5">
                <Wind className="w-4 h-4 text-teal-400 shrink-0" />
                <div>
                  <div className="text-[10px] text-slate-400">Wind</div>
                  <div className="text-sm font-mono font-semibold text-white tabular-nums">
                    {weather.windKmh} km/h
                  </div>
                </div>
              </div>
            </div>

            {/* Upcoming Forecast */}
            <div className="p-3 rounded-xl bg-[#151A25] border border-white/10 space-y-2">
              <div className="text-[11px] font-medium text-slate-400">Next Hours</div>
              <div className="grid grid-cols-4 gap-2 text-center">
                {weather.forecast.map((slot) => (
                  <div
                    key={slot.label}
                    className="py-2 px-1 rounded-lg bg-[#0E121A] border border-white/5 flex flex-col items-center gap-1.5"
                  >
                    <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                      {slot.label}
                    </span>
                    {renderConditionIcon(slot.condition, 'w-4 h-4')}
                    <span className="text-xs font-mono font-semibold text-white tabular-nums">
                      {formatTemp(slot.tempC)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Lightweight Stack Footprint Note */}
            <div className="text-center text-[10px] font-mono text-slate-500 tabular-nums">
              Mock API Payload: {weather.payloadBytes} B · Static Buffer 4 KB
            </div>
          </>
        )}
      </div>
    </div>
  );
};
