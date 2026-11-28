/// <reference types="google.maps" />
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  MapMouseEvent,
  Pin,
  useAdvancedMarkerRef,
  useApiIsLoaded,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { LocateFixed, Navigation, Route as RouteIcon, Search, X } from 'lucide-react';

interface ManzilAppProps {
  onLog: (subsystem: 'LVGL' | 'WLROOTS' | 'KERNEL', message: string) => void;
  onToast: (msg: string) => void;
}

interface SelectedDestination {
  name: string;
  address?: string;
  location: google.maps.LatLngLiteral;
  placeId?: string;
}

interface RouteSummary {
  distanceKm: string;
  durationMin: number;
  travelMode: TravelModeOption;
}

type TravelModeOption = 'DRIVING' | 'WALKING' | 'TRANSIT';

const DEFAULT_CENTER: google.maps.LatLngLiteral = { lat: 28.6139, lng: 77.209 };

function isQuotaError(err: unknown): boolean {
  const raw =
    typeof err === 'object' && err !== null
      ? JSON.stringify(err) + ' ' + String((err as { message?: unknown }).message ?? '')
      : String(err ?? '');
  const upper = raw.toUpperCase();
  return (
    upper.includes('OVER_QUERY_LIMIT') ||
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('QUOTA') ||
    upper.includes('429')
  );
}

interface AutocompleteSearchProps {
  onSelectPlace: (dest: SelectedDestination, viewport?: google.maps.LatLngBounds | null) => void;
  onLog: (subsystem: 'LVGL' | 'WLROOTS' | 'KERNEL', message: string) => void;
  onClear: () => void;
  hasSelection: boolean;
}

const ManzilSearchBar: React.FC<AutocompleteSearchProps> = ({
  onSelectPlace,
  onLog,
  onClear,
  hasSelection,
}) => {
  const placesLib = useMapsLibrary('places');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!placesLib || trimmed.length < 2) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
    if (!sessionTokenRef.current) {
      sessionTokenRef.current = new AutocompleteSessionToken();
    }

    let cancelled = false;
    setSearching(true);
    setSearchError(null);

    const timer = window.setTimeout(() => {
      const request: google.maps.places.AutocompleteRequest = {
        input: trimmed,
        sessionToken: sessionTokenRef.current ?? undefined,
      };

      AutocompleteSuggestion.fetchAutocompleteSuggestions(request)
        .then((res) => {
          if (cancelled) return;
          setSuggestions(res?.suggestions ?? []);
          setSearching(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setSearching(false);
          setSuggestions([]);
          if (isQuotaError(err)) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          } else {
            setSearchError('Unable to fetch place suggestions.');
          }
        });
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [placesLib, query]);

  const handlePickSuggestion = async (suggestion: google.maps.places.AutocompleteSuggestion) => {
    if (!placesLib || !suggestion.placePrediction) return;
    try {
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'location', 'viewport', 'id'],
      });
      if (!place.location) {
        setSearchError('Selected place has no coordinates.');
        return;
      }
      const loc = {
        lat: place.location.lat(),
        lng: place.location.lng(),
      };
      onSelectPlace(
        {
          name: place.displayName || suggestion.placePrediction.text.text,
          address: place.formattedAddress || undefined,
          location: loc,
          placeId: place.id,
        },
        place.viewport ?? null
      );
      onLog('LVGL', `Manzil Places API: selected "${place.displayName || 'destination'}"`);
      setQuery('');
      setSuggestions([]);
      sessionTokenRef.current = null;
    } catch (err: unknown) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      } else {
        setSearchError('Could not load place details.');
      }
    }
  };

  return (
    <div className="relative z-20 px-3 py-2 bg-[#11151E] border-b border-white/10">
      <div className="relative flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search manzil via Google Places..."
            className="w-full bg-[#181E2B] border border-white/10 rounded-xl pl-8 pr-7 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
          {query && (
            <button
              onClick={() => {
                setQuery('');
                setSuggestions([]);
                sessionTokenRef.current = null;
              }}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {hasSelection && (
          <button
            onClick={onClear}
            className="px-2 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[10px] font-medium text-slate-200 shrink-0"
          >
            Reset
          </button>
        )}
      </div>

      {searching && (
        <div className="mt-1.5 px-2 text-[10px] text-slate-400 font-mono">Searching Places...</div>
      )}
      {searchError && (
        <div className="mt-1.5 px-2 text-[10px] text-rose-400">{searchError}</div>
      )}

      {suggestions.length > 0 && (
        <ul className="absolute left-3 right-3 top-full mt-1 max-h-44 overflow-y-auto rounded-xl bg-[#151A25] border border-white/15 shadow-2xl divide-y divide-white/5 os-scroll">
          {suggestions.map((s, idx) => (
            <li key={s.placePrediction?.placeId || idx}>
              <button
                onClick={() => void handlePickSuggestion(s)}
                className="w-full text-left px-3 py-2 hover:bg-white/10 transition-colors"
              >
                <div className="text-xs text-white font-medium truncate">
                  {s.placePrediction?.mainText?.text || s.placePrediction?.text.text}
                </div>
                {s.placePrediction?.secondaryText?.text && (
                  <div className="text-[10px] text-slate-400 truncate">
                    {s.placePrediction.secondaryText.text}
                  </div>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

interface ManzilMapViewProps {
  onLog: (subsystem: 'LVGL' | 'WLROOTS' | 'KERNEL', message: string) => void;
  onToast: (msg: string) => void;
}

const ManzilMapView: React.FC<ManzilMapViewProps> = ({ onLog, onToast }) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const isLoaded = useApiIsLoaded();
  const loadingStatus = useApiLoadingStatus();

  const [destMarkerRef, destMarker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(false);

  const [userLocation, setUserLocation] = useState<google.maps.LatLngLiteral | null>(null);
  const [destination, setDestination] = useState<SelectedDestination | null>(null);
  const [travelMode, setTravelMode] = useState<TravelModeOption>('DRIVING');
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routing, setRouting] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  const clearPolylines = useCallback(() => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearPolylines();
    };
  }, [clearPolylines]);

  const handleSelectPlace = useCallback(
    (dest: SelectedDestination, viewport?: google.maps.LatLngBounds | null) => {
      clearPolylines();
      setRouteSummary(null);
      setRouteError(null);
      setDestination(dest);
      setInfoOpen(true);

      if (map) {
        if (viewport) {
          map.fitBounds(viewport);
        } else {
          map.panTo(dest.location);
          map.setZoom(14);
        }
      }
    },
    [clearPolylines, map]
  );

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      const latLng = ev.detail.latLng;
      if (!latLng) return;
      const point = { lat: latLng.lat, lng: latLng.lng };
      clearPolylines();
      setRouteSummary(null);
      setRouteError(null);
      setDestination({
        name: 'Pinned Manzil',
        address: `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`,
        location: point,
      });
      setInfoOpen(true);
      onLog('LVGL', `Manzil pin set @ ${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`);
    },
    [clearPolylines, onLog]
  );

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      onToast('Geolocation not supported in this browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        if (map) {
          map.panTo(coords);
          map.setZoom(14);
        }
        onLog('KERNEL', `GPS fix acquired (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`);
        onToast('Current location pinned');
      },
      () => {
        onToast('Location permission denied — tap map to set pin');
      },
      { enableHighAccuracy: false, timeout: 6000 }
    );
  };

  const handleComputeRoute = useCallback(async () => {
    if (!routesLib || !map || !destination) return;
    const origin = userLocation || DEFAULT_CENTER;

    clearPolylines();
    setRouting(true);
    setRouteError(null);
    setRouteSummary(null);

    try {
      const request = {
        origin,
        destination: destination.location,
        travelMode,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
      };

      const res = await (
        routesLib.Route as unknown as {
          computeRoutes: (req: typeof request) => Promise<{
            routes?: Array<{
              distanceMeters?: number;
              durationMillis?: number;
              viewport?: google.maps.LatLngBounds;
              createPolylines: () => google.maps.Polyline[];
            }>;
          }>;
        }
      ).computeRoutes(request);

      const primaryRoute = res?.routes?.[0];
      if (!primaryRoute) {
        setRouteError('No route found for this travel mode.');
        setRouting(false);
        return;
      }

      const newPolylines = primaryRoute.createPolylines();
      newPolylines.forEach((polyline) => {
        polyline.setOptions({
          strokeColor: '#06b6d4',
          strokeWeight: 5,
          strokeOpacity: 0.92,
        });
        polyline.setMap(map);
      });
      polylinesRef.current = newPolylines;

      if (primaryRoute.viewport) {
        map.fitBounds(primaryRoute.viewport);
      }

      const distKm = ((primaryRoute.distanceMeters ?? 0) / 1000).toFixed(1);
      const mins = Math.max(1, Math.round((primaryRoute.durationMillis ?? 0) / 60000));
      setRouteSummary({
        distanceKm: distKm,
        durationMin: mins,
        travelMode,
      });
      setRouting(false);
      onLog('WLROOTS', `Manzil Routes API (${travelMode}): ${distKm} km · ${mins} min`);
      onToast(`Route ready: ${distKm} km (${mins} min)`);
    } catch (err: unknown) {
      setRouting(false);
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      } else {
        setRouteError('Unable to compute route right now.');
      }
    }
  }, [clearPolylines, destination, map, onLog, onToast, routesLib, travelMode, userLocation]);

  const handleReset = () => {
    clearPolylines();
    setDestination(null);
    setRouteSummary(null);
    setRouteError(null);
    setInfoOpen(false);
  };

  if (loadingStatus === APILoadingStatus.FAILED || loadingStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-5 text-center space-y-2 bg-[#0E121A]">
        <Navigation className="w-8 h-8 text-rose-400" />
        <p className="text-xs font-semibold text-white">Google Maps failed to initialize</p>
        <p className="text-[11px] text-slate-400">
          Verify your Maps API key and network connectivity.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#0E121A] text-slate-100">
      {/* Header */}
      <div className="px-3.5 py-2 bg-[#151A25] border-b border-white/10 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-white truncate">Manzil</div>
          <div className="text-[10px] font-mono text-cyan-400 tabular-nums">
            Google Maps + Routes · 22.4 MB RSS
          </div>
        </div>

        <button
          onClick={handleLocateMe}
          title="Pin My Location"
          className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-[11px] font-medium text-cyan-300 flex items-center gap-1 shrink-0 transition-colors"
        >
          <LocateFixed className="w-3.5 h-3.5" />
          <span>Locate</span>
        </button>
      </div>

      {/* Places Autocomplete Search */}
      <ManzilSearchBar
        onSelectPlace={handleSelectPlace}
        onLog={onLog}
        onClear={handleReset}
        hasSelection={Boolean(destination)}
      />

      {/* Interactive Map Canvas */}
      <div className="flex-1 min-h-0 relative w-full bg-[#0B0E14]">
        {!isLoaded && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0E121A]/85 text-xs text-slate-300">
            Loading Google Maps tiles...
          </div>
        )}

        <GoogleMap
          style={{ width: '100%', height: '100%' }}
          defaultCenter={DEFAULT_CENTER}
          defaultZoom={12}
          mapId="DEMO_MAP_ID"
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          fullscreenControl={false}
          onClick={handleMapClick}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        >
          {userLocation && (
            <AdvancedMarker position={userLocation} title="Your Location">
              <Pin background="#06b6d4" borderColor="#083344" glyphColor="#ffffff" />
            </AdvancedMarker>
          )}

          {destination && (
            <>
              <AdvancedMarker
                ref={destMarkerRef}
                position={destination.location}
                title={destination.name}
                onClick={() => setInfoOpen(true)}
              >
                <Pin background="#f97316" borderColor="#7c2d12" glyphColor="#ffffff" />
              </AdvancedMarker>

              {infoOpen && destMarker && (
                <InfoWindow anchor={destMarker} onCloseClick={() => setInfoOpen(false)}>
                  <div className="text-slate-900 max-w-[180px] p-0.5">
                    <div className="text-xs font-bold leading-tight">{destination.name}</div>
                    {destination.address && (
                      <div className="text-[10px] text-slate-600 mt-0.5 leading-snug">
                        {destination.address}
                      </div>
                    )}
                  </div>
                </InfoWindow>
              )}
            </>
          )}
        </GoogleMap>

        {/* Hint pill when idle */}
        {!destination && isLoaded && (
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex justify-center">
            <div className="px-3 py-1.5 rounded-full bg-[#0E121A]/90 border border-white/15 text-[10.5px] text-slate-200 shadow-lg">
              Search a place above or tap the map to set your Manzil
            </div>
          </div>
        )}
      </div>

      {/* Bottom Route Sheet when Destination Selected */}
      {destination && (
        <div className="p-3 bg-[#151A25] border-t border-white/10 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">{destination.name}</div>
              {destination.address && (
                <div className="text-[10px] text-slate-400 truncate">{destination.address}</div>
              )}
            </div>
            {routeSummary && (
              <div className="text-right shrink-0">
                <div className="text-xs font-mono font-bold text-cyan-400 tabular-nums">
                  {routeSummary.durationMin} min
                </div>
                <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                  {routeSummary.distanceKm} km
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex-1 grid grid-cols-3 gap-1 bg-[#0E121A] p-0.5 rounded-lg border border-white/10">
              {(['DRIVING', 'WALKING', 'TRANSIT'] as TravelModeOption[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setTravelMode(mode)}
                  className={`py-1 rounded-md text-[10px] font-medium transition-colors ${
                    travelMode === mode
                      ? 'bg-cyan-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {mode === 'DRIVING' ? 'Drive' : mode === 'WALKING' ? 'Walk' : 'Transit'}
                </button>
              ))}
            </div>

            <button
              onClick={() => void handleComputeRoute()}
              disabled={routing}
              className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-[11px] font-semibold text-slate-950 flex items-center gap-1 shrink-0 transition-colors"
            >
              <RouteIcon className="w-3.5 h-3.5" />
              <span>{routing ? 'Routing...' : 'Directions'}</span>
            </button>
          </div>

          {routeError && (
            <div className="text-[10px] text-rose-400">{routeError}</div>
          )}
        </div>
      )}
    </div>
  );
};

export const ManzilApp: React.FC<ManzilAppProps> = ({ onLog, onToast }) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  if (!apiKey) {
    return (
      <div className="flex flex-col h-full bg-[#0E121A] text-slate-100 items-center justify-center p-5 text-center space-y-2">
        <Navigation className="w-8 h-8 text-amber-400" />
        <div className="text-sm font-semibold text-white">Manzil</div>
        <p className="text-xs text-slate-400">
          Google Maps API key is not configured yet. Restart or re-open Google Maps setup to activate Manzil.
        </p>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey} language="en" region="IN">
      <ManzilMapView onLog={onLog} onToast={onToast} />
    </APIProvider>
  );
};
