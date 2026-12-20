import { useState } from 'react';
import { Layers, MapPin, ChevronDown, ChevronUp, X } from 'lucide-react';
import { useOrbitalStore, type EarthLayerState } from '@/src/store/useOrbitalStore';
import {
  EARTH_LANDMARKS,
  formatLatLon,
  identifyGeoPoint,
} from '@/src/data/earthGeographyData';
import { playSubtleTone } from '@/src/systems/AudioSystem';
import { MobileSheet } from '@/src/components/navigation/MobileSheet';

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
  const mobileDrawer = useOrbitalStore((s) => s.mobileDrawer);
  const earthLayers = useOrbitalStore((s) => s.earthLayers);
  const selectedGeoPoint = useOrbitalStore((s) => s.selectedGeoPoint);
  const toggleEarthLayer = useOrbitalStore((s) => s.toggleEarthLayer);
  const setSelectedGeoPoint = useOrbitalStore((s) => s.setSelectedGeoPoint);
  const setMobileDrawer = useOrbitalStore((s) => s.setMobileDrawer);
  const triggerCamera = useOrbitalStore((s) => s.triggerCamera);

  const [collapsed, setCollapsed] = useState(false);

  if (introVisible || mode !== 'earth' || activePanel !== 'none') return null;

  const renderLayerToggles = (isMobile: boolean) => (
    <div className={isMobile ? 'space-y-1.5' : 'space-y-2'}>
      {LAYER_ITEMS.map((item) => (
        <label
          key={item.key}
          className={`flex items-center justify-between gap-3 cursor-pointer ${
            isMobile
              ? 'px-3 py-2.5 min-h-[44px] rounded-md border border-[#EAF2FF]/10 bg-[#080D20]/55 text-xs text-[#EAF2FF]/90'
              : 'text-xs text-[#EAF2FF]/85'
          }`}
        >
          <span>{item.label}</span>
          <input
            type="checkbox"
            checked={earthLayers[item.key]}
            onChange={() => {
              playSubtleTone(520, 0.04);
              toggleEarthLayer(item.key);
            }}
            className="h-4 w-4 accent-[#38D9C8] cursor-pointer shrink-0"
          />
        </label>
      ))}
    </div>
  );

  const renderQuickLocations = (isMobile: boolean) => (
    <div className="grid grid-cols-2 gap-1.5">
      {QUICK_LOCATIONS.map((loc) => (
        <button
          key={loc.name}
          type="button"
          onClick={() => {
            playSubtleTone(620, 0.06);
            setSelectedGeoPoint(identifyGeoPoint(loc.lat, loc.lon));
            triggerCamera({ type: 'focus-earth-point', lat: loc.lat, lon: loc.lon });
            if (isMobile) setMobileDrawer('info');
          }}
          className={`px-2.5 text-left text-[#EAF2FF]/85 orbital-btn hover:text-[#38D9C8] truncate cursor-pointer ${
            isMobile ? 'py-2.5 min-h-[44px] rounded-md text-xs' : 'py-1.5 text-[11px]'
          }`}
        >
          {loc.name.replace(' & Tibetan Plateau', '')}
        </button>
      ))}
    </div>
  );

  const renderGeoInspectorBody = () => {
    if (!selectedGeoPoint) return null;
    return (
      <>
        <div className="grid grid-cols-2 gap-2 border-t border-[#38D9C8]/20 pt-3">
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
      </>
    );
  };

  return (
    <>
      {/* Desktop Left: Earth Layer & Quick Location Selector (100% preserved) */}
      <aside className="hidden lg:block fixed top-[68px] left-6 z-20 w-[272px] max-h-[calc(100vh-11rem)] overflow-y-auto orbital-scroll orbital-panel">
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
            {renderLayerToggles(false)}

            <div className="border-t border-[#38D9C8]/20 pt-3">
              <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#39CFFF]/80 mb-2">
                Geographic Locations
              </div>
              {renderQuickLocations(false)}
            </div>

            <div className="border-t border-[#38D9C8]/18 pt-2.5 text-[10px] leading-relaxed text-[#EAF2FF]/54">
              Click anywhere on the globe to inspect coordinates. Coastlines &amp; country borders sourced from Natural Earth 1:110m (public domain).
            </div>
          </div>
        )}
      </aside>

      {/* Desktop Right: Selected Coordinate Inspector Card (100% preserved) */}
      {selectedGeoPoint && (
        <aside
          className="hidden lg:block fixed top-[68px] right-6 z-20 w-[310px] orbital-panel overflow-hidden"
          aria-label="Selected geographic location"
        >
          <div
            className="h-[1.5px] w-full"
            style={{ background: 'linear-gradient(90deg, #38D9C8 0%, #39CFFF 65%, #8057FF 100%)' }}
          />
          <div className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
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
              <button
                type="button"
                onClick={() => setSelectedGeoPoint(null)}
                aria-label="Close location inspector"
                className="text-[#EAF2FF]/55 hover:text-[#EAF2FF] p-0.5 cursor-pointer shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3">{renderGeoInspectorBody()}</div>
          </div>
        </aside>
      )}

      {/* Mobile Bottom Sheets (`lg:hidden`) */}
      <MobileSheet
        open={mobileDrawer === 'layers'}
        onClose={() => setMobileDrawer('none')}
        title="Earth Globe Layers"
        subtitle="Satellite & Scientific Overlays"
        accentColor="#38D9C8"
      >
        <div className="space-y-3.5">
          {renderLayerToggles(true)}
          <div className="border-t border-[#38D9C8]/18 pt-2.5 text-[10px] leading-relaxed text-[#EAF2FF]/54">
            Tap anywhere on the globe to inspect coordinates. Coastlines &amp; country borders sourced from Natural Earth 1:110m (public domain).
          </div>
        </div>
      </MobileSheet>

      <MobileSheet
        open={mobileDrawer === 'places'}
        onClose={() => setMobileDrawer('none')}
        title="Geographic Locations"
        subtitle="Jump to Landmarks"
        accentColor="#39CFFF"
        maxHeightClass="max-h-[58dvh]"
      >
        <div className="space-y-3">
          {renderQuickLocations(true)}
          <p className="text-[11px] leading-relaxed text-[#EAF2FF]/56">
            Or tap directly anywhere on the 3D Earth globe to inspect live latitude, longitude, and elevation.
          </p>
        </div>
      </MobileSheet>

      <MobileSheet
        open={mobileDrawer === 'info' && Boolean(selectedGeoPoint)}
        onClose={() => setMobileDrawer('none')}
        title={selectedGeoPoint?.name ?? 'Location'}
        subtitle={
          selectedGeoPoint
            ? `${selectedGeoPoint.category} · ${selectedGeoPoint.region}`
            : undefined
        }
        accentColor="#38D9C8"
        maxHeightClass="max-h-[48dvh]"
      >
        {renderGeoInspectorBody()}
      </MobileSheet>
    </>
  );
}
