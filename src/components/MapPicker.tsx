import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useT } from '../i18n';
import { IconLocate, IconPinFilled, IconSearch } from './Icons';
import { Modal } from './ui';

import { inArea, type Picked } from './area';
const CENTER: [number, number] = [39.0577, 66.8309];
const KEY = import.meta.env.VITE_YANDEX_KEY as string | undefined;

/** Yandex geocoder, same requests as the app ("lon,lat" order; search limited to Shahrisabz). */
async function geocode(query: string) {
  if (!KEY) return null;
  try {
    const r = await fetch(`https://geocode-maps.yandex.ru/v1/?apikey=${KEY}&${query}&lang=uz_UZ&format=json`);
    const j = await r.json();
    const g = j?.response?.GeoObjectCollection?.featureMember?.[0]?.GeoObject;
    if (!g) return null;
    const [lon, lat] = String(g.Point.pos).split(' ').map(Number);
    return { text: String(g.metaDataProperty.GeocoderMetaData.text), lat, lon };
  } catch { return null; }
}
const reverse = (lat: number, lon: number) => geocode(`geocode=${lon},${lat}`);
const search = (text: string) =>
  geocode(`geocode=${encodeURIComponent(`${text.trim()}, Shahrisabz, Qashqadaryo, Uzbekistan`)}&bbox=66.7500,39.0000~66.9500,39.1500&rspn=1&results=1`);

export default function MapPicker({ initial, onPick, onClose }: { initial?: Partial<Picked>; onPick: (p: Picked) => void; onClose: () => void }) {
  const { t } = useT();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const [center, setCenter] = useState<[number, number]>(
    inArea(initial?.latitude, initial?.longitude) ? [initial!.latitude!, initial!.longitude!] : CENTER,
  );
  const [address, setAddress] = useState(initial?.address ?? '');
  const [loading, setLoading] = useState(false);
  const [extra, setExtra] = useState('');
  const [query, setQuery] = useState('');
  const seq = useRef(0);

  const lookup = async (lat: number, lon: number) => {
    const n = ++seq.current;
    setLoading(true);
    const r = await reverse(lat, lon);
    if (n !== seq.current) return;
    setAddress(r?.text ?? `${lat.toFixed(5)}, ${lon.toFixed(5)}`);
    setLoading(false);
  };

  useEffect(() => {
    if (!box.current || map.current) return;
    const m = L.map(box.current, { zoomControl: true, attributionControl: true, minZoom: 11 }).setView(center, 16);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
    m.on('moveend', () => { const c = m.getCenter(); setCenter([c.lat, c.lng]); lookup(c.lat, c.lng); });
    m.on('click', (e: L.LeafletMouseEvent) => m.panTo(e.latlng));
    map.current = m;
    if (!initial?.address) lookup(center[0], center[1]);
    setTimeout(() => m.invalidateSize(), 50);
    return () => { m.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const locate = () => {
    navigator.geolocation?.getCurrentPosition(
      (p) => map.current?.setView([p.coords.latitude, p.coords.longitude], 17),
      () => {},
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const find = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const r = await search(query);
    if (r) map.current?.setView([r.lat, r.lon], 17);
  };

  const ok = inArea(center[0], center[1]);
  return (
    <Modal title={t('mapTitle')} onClose={onClose} wide>
      <form className="search" onSubmit={find} style={{ height: 42, borderWidth: 1.5 }}>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('mapSearch')} />
        <button type="submit" aria-label={t('find')}><IconSearch /></button>
      </form>
      <div className="map-box">
        <div ref={box} style={{ position: 'absolute', inset: 0 }} />
        <div className="pin"><IconPinFilled /></div>
        <button type="button" className="btn small ghost" onClick={locate} style={{ position: 'absolute', right: 10, bottom: 24, zIndex: 600, background: '#fff' }}>
          <IconLocate size={18} /> {t('myLocation')}
        </button>
      </div>
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t('mapHint')}</p>
      <div style={{ fontWeight: 600, color: 'var(--ink)' }}>{loading ? t('addressLoading') : address}</div>
      <input className="input" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder={t('addressExtra')} maxLength={120} />
      {!ok && <div className="alert">{t('addressOutside')}</div>}
      <button
        className="btn block"
        disabled={!ok || loading || !address}
        onClick={() => onPick({ address: [address, extra.trim()].filter(Boolean).join(', '), latitude: center[0], longitude: center[1] })}
      >
        {t('useThisAddress')}
      </button>
    </Modal>
  );
}
