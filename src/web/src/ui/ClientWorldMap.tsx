import { useEffect, useMemo, useState } from 'react';
import { BaseMap, type BaseMapProps } from '@vitip/web-framework/widgets/BaseMap';
import { Button } from '@vitip/web-framework/ui';
import { clientStatus, type CountryFigures, type Layer, type MapClient } from '../pages/clientMapModel';
import { normalizeCountry } from './charts';
import { ClientLogo } from './ClientLogo';
import { anchorOf, boundsOf, loadAtlas, outerRings, type CountryShape, type LatLng } from './worldAtlas';

/**
 * VITIP.ONE migration: the Client Map's map, drawn by the framework's BaseMap (MapLibre where the machine has a GPU, Leaflet
 * otherwise), on the configured tiles in the VITIP map style of the current theme - as the other VITIP.ONE applications.
 * - Clients are points at their country; BaseMap clusters nearby ones into a counted bubble (coloured by the worst status inside)
 *   and fans out points on one spot. A client opens its popup (figures and a link) and selects its country.
 * - Client countries are areas tinted by the chosen layer's figure; the selected country is outlined and the view fits it.
 * Area clicks are not available in BaseMap, so countries are selected from a client point or from the country list beside the map.
 */
type Props = {
  rows: CountryFigures[];
  clients: MapClient[];
  layer: Layer;
  selected?: string;
  onSelect: (country: string | null) => void;
  onOpenClient: (id: number) => void;
};

/** Status colours of the framework theme, from best to worst (a cluster takes its worst point's). */
const TONE_COLOR = { ok: 'var(--success)', warn: 'var(--warning)', bad: 'var(--destructive)' } as const;
const RANK: readonly string[] = [TONE_COLOR.ok, TONE_COLOR.warn, TONE_COLOR.bad];

export default function ClientWorldMap({ rows, clients, layer, selected, onSelect, onOpenClient }: Props) {
  const [atlas, setAtlas] = useState<CountryShape[] | null>(null);
  const [popupId, setPopupId] = useState<number | null>(null);
  useEffect(() => { let live = true; loadAtlas().then(a => live && setAtlas(a)); return () => { live = false; }; }, []);

  // The atlas shapes of the countries that have clients, by the country as the clients record it.
  const shapes = useMemo(() => {
    const byName = new Map((atlas ?? []).map(f => [f.properties.name, f]));
    return new Map(rows.map(r => [r.country, byName.get(normalizeCountry(r.country))] as const).filter((e): e is [string, CountryShape] => !!e[1]));
  }, [atlas, rows]);
  const anchors = useMemo(() => new Map([...shapes].map(([c, f]) => [c, anchorOf(f)])), [shapes]);

  const points = useMemo<NonNullable<BaseMapProps['points']>>(() => clients.flatMap(c => {
    const at = c.country ? anchors.get(c.country.trim()) : undefined;
    if (!at) return [];
    const st = clientStatus(c);
    return [{
      id: `client-${c.id}`, latitude: at.latitude, longitude: at.longitude, color: TONE_COLOR[st.tone],
      label: `${c.code} ${c.name}: ${st.label}`,
      onClick: () => { setPopupId(c.id); onSelect(c.country!.trim()); }
    }];
  }), [clients, anchors, onSelect]);

  const max = Math.max(1, ...rows.map(layer.value));
  const polygons = useMemo<NonNullable<BaseMapProps['polygons']>>(() => [...shapes].flatMap(([country, f]) => {
    const row = rows.find(r => r.country === country);
    const v = row ? layer.value(row) : 0;
    const isSel = country === selected;
    return outerRings(f).filter(ring => ring.length > 2).map((ring, i) => ({
      id: `${country}-${i}`, points: ring,
      color: isSel ? 'var(--primary)' : v > 0 ? 'var(--attention)' : 'var(--muted-foreground)',
      fillOpacity: isSel ? 0.28 : v > 0 ? 0.12 + 0.38 * (v / max) : 0.08,
      width: isSel ? 2 : 1
    }));
  }), [shapes, rows, layer, selected, max]);

  // The selected country, otherwise every client country.
  const fitTo = useMemo<LatLng[]>(() => {
    const f = selected ? shapes.get(selected) : undefined;
    return f ? boundsOf(f) : [...anchors.values()];
  }, [selected, shapes, anchors]);

  const popupClient = popupId === null ? undefined : clients.find(c => c.id === popupId);
  const popupAt = popupClient?.country ? anchors.get(popupClient.country.trim()) : undefined;
  const popup = popupClient && popupAt ? {
    ...popupAt,
    onClose: () => setPopupId(null),
    content: <ClientPopup c={popupClient} onOpen={() => onOpenClient(popupClient.id)} />
  } : undefined;

  return (
    <BaseMap className="h-full w-full" center={{ lat: 22, lng: 30 }} zoom={2} points={points} polygons={polygons}
      fitTo={fitTo.length ? fitTo : undefined} fitMaxZoom={5} popup={popup}
      clusterColor={pts => RANK[Math.max(0, ...pts.map(p => RANK.indexOf(p.color)))]}
      clusterLabel={n => `${n} clients - zoom in`} />
  );
}

function ClientPopup({ c, onOpen }: { c: MapClient; onOpen: () => void }) {
  const st = clientStatus(c);
  return (
    <div className="flex min-w-56 flex-col gap-2">
      <div className="flex items-center gap-2">
        <ClientLogo clientId={c.id} code={c.code} name={c.name} size="sm" decorative />
        <div className="min-w-0"><b>{c.code}</b><div className="truncate text-muted-foreground">{c.name}{c.parentClientId ? ' · sub-client' : ''}</div></div>
      </div>
      <div className="grid grid-cols-2 gap-x-3 text-muted-foreground">
        <span><b className="text-foreground">{c.environments}</b> environments</span><span><b className="text-foreground">{c.servers}</b> servers</span>
        <span><b className="text-foreground">{c.openCases}</b> open tickets</span><span><b className="text-foreground">{c.activeContracts}</b> contracts</span>
      </div>
      <div style={{ color: TONE_COLOR[st.tone] }} className="font-semibold">{st.label}</div>
      <Button size="sm" onClick={onOpen}>Open {c.code}</Button>
    </div>
  );
}
