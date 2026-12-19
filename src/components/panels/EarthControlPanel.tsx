import { useState } from 'react';
import { Layers, MapPin, ChevronDown, ChevronUp } from 'lucide-react';
import { useOrbitalStore, type EarthLayerState } from '@/src/store/useOrbitalStore';
import {
  EARTH_LANDMARKS,
  formatLatLon,
  identifyGeoPoint,
} from '@/src/data/earthGeographyData';
import { playSubtleTone } from '@/src/systems/AudioSystem';

const LAYER_ITEMS: Array<{ key: keyof EarthLayerState; label: string }> = [
  { key: 'day', label: 'Natural Satellite Surface' },
  { key: 'nightLights', label: 'Nighttime City Lights' },
  { key: 'clouds', label: 'Global Cloud Layer' },
  { key: 'atmosphere', label: 'Atmospheric Scattering' },
  { key: 'terrain', label: 'Terrain Relief Bump' },
  { key: 'political', label: 'Political Borders (110m)' },
  { key: 'grid', label: 'Lat / Lon Grid & Tropics' },
  { key: 'elevation', label: 'Elevation & Bathymetry' },
];

const QUICK_LOCATIONS = EARTH_LANDMARKS.filter((l) =>
  ['Himalayas & Tibetan Plateau', 'Sahara Desert', 'New York City', 'Tokyo', 'London', 'Andes Mountains', 'Antarctica', 'Pacific Ocean'].includes(l.name),
);

export function EarthControlPanel() {
  const mode = useOrbitalStore((s) => s.mode);
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const activePanel = useOrbitalStore((s) => s.activePanel);
  const earthLayers = useOrbitalStore((s) => s.earthLayers);
  const selectedGeoPoint = useOrbitalStore((s) => s.selectedGeoPoint);
  const toggleEarthLayer = useOrbitalStore((s) => s.toggleEarthLayer);
  const setSelectedGeoPoint = useOrbitalStore((s) => s.setSelectedGeoPoint);
  const triggerCamera = useOrbitalStore((s) => s.triggerCamera);

  const [collapsed, setCollapsed] = useState(false);

  if (introVisible || mode !== 'earth' || activePanel !== 'none') return null;

  return (
    <>
      {/* Left: Earth Layer & Quick Location Selector */}
      <aside className="fixed top-[68px] left-4 sm:left-6 z-20 w-[calc(100vw-2rem)] sm:w-[272px] max-h-[calc(100vh-11rem)] overflow-y-auto orbital-scroll orbital-panel">
        <div
          className="sticky top-0 z-10 h-[1.5px] w-full"
          style={{ background: 'linear-gradient(90deg, #38D9C8 0%, #39CFFF 60%, #8057FF 100%)' }}
        />
        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[#38D9C8]/20">
          <div className="flex items-center gap-2 text-xs font-medium tracking-[0.08em] uppercase text-[#38D9C8]">
            <Layers className="h-3.5 w-3.5 text-[#39CFFF]" />
            <span>Earth Explorer</span>
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand Earth panel' : 'Collapse Earth panel'}
            className="text-[#EAF2FF]/65 hover:text-[#39CFFF] cursor-pointer"
          >
            {collapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>
        </div>

        {!collapsed && (
          <div className="p-3.5 space-y-4">
            <div className="space-y-2">
              {LAYER_ITEMS.map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-2 text-xs text-[#EAF2FF]/85 cursor-pointer"
                >
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={earthLayers[item.key]}
                    onChange={() => {
                      playSubtleTone(520, 0.04);
                      toggleEarthLayer(item.key);
                    }}
                    className="h-3.5 w-3.5 accent-[#38D9C8] cursor-pointer"
                  />
                </label>
              ))}
            </div>

            <div className="border-t border-[#38D9C8]/20 pt-3">
              <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#39CFFF]/80 mb-2">
                Geographic Locations
              </div>
              <div className="grid grid-cols-2 gap-1">
                {QUICK_LOCATIONS.map((loc) => (
                  <button
                    key={loc.name}
                    type="button"
                    onClick={() => {
                      playSubtleTone(620, 0.06);
                      setSelectedGeoPoint(identifyGeoPoint(loc.lat, loc.lon));
                      triggerCamera({ type: 'focus-earth-point', lat: loc.lat, lon: loc.lon });
                    }}
                    className="px-2 py-1.5 text-left text-[11px] text-[#EAF2FF]/82 orbital-btn hover:text-[#38D9C8] truncate cursor-pointer"
                  >
                    {loc.name.replace(' & Tibetan Plateau', '')}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-[#38D9C8]/18 pt-2.5 text-[10px] leading-relaxed text-[#EAF2FF]/54">
              Click anywhere on the globe to inspect coordinates. Coastlines &amp; country borders sourced from Natural Earth 1:110m (public domain).
            </div>
          </div>
        )}
      </aside>

      {/* Right: Selected Coordinate Inspector Card */}
      {selectedGeoPoint && (
        <aside
          className="fixed bottom-20 left-4 right-4 sm:bottom-auto sm:left-auto sm:top-[68px] sm:right-6 z-20 sm:w-[310px] orbital-panel overflow-hidden"
          aria-label="Selected geographic location"
        >
          <div
            className="h-[1.5px] w-full"
            style={{ background: 'linear-gradient(90deg, #38D9C8 0%, #39CFFF 65%, #8057FF 100%)' }}
          />
          <div className="p-4">
          <div className="flex items-start gap-2">
            <MapPin className="h-4 w-4 text-[#38D9C8] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-[0.08em] text-[#39CFFF]">
                {selectedGeoPoint.category} · {selectedGeoPoint.region}
              </div>
              <h3
                className="text-lg font-medium text-[#EAF2FF]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {selectedGeoPoint.name}
              </h3>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#38D9C8]/20 pt-3">
            <div>
              <div className="text-[10px] text-[#EAF2FF]/50">Coordinates</div>
              <div className="text-[11px] font-mono tabular-nums text-[#38D9C8]">
                {formatLatLon(selectedGeoPoint.lat, selectedGeoPoint.lon)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#EAF2FF]/50">Elevation / Depth</div>
              <div className="text-[11px] font-mono tabular-nums text-[#FFD166]">
                {selectedGeoPoint.elevationLabel}
              </div>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#EAF2FF]/76">
            {selectedGeoPoint.description}
          </p>
          </div>
        </aside>
      )}
    </>
  );
}
