/**
 * Places for prayer times: a built-in list (works without internet), a search over the internet
 * (Open-Meteo geocoding, no account), and the phone's own location.
 */

const IQ = 'Asia/Baghdad';
export const CITIES = [
  { ar: 'بغداد', en: 'Baghdad', lat: 33.3152, lng: 44.3661, tz: IQ },
  { ar: 'الكاظمية', en: 'Kadhimiya', lat: 33.3797, lng: 44.3376, tz: IQ },
  { ar: 'كربلاء المقدسة', en: 'Karbala', lat: 32.6165, lng: 44.0324, tz: IQ },
  { ar: 'النجف الأشرف', en: 'Najaf', lat: 31.996, lng: 44.3146, tz: IQ },
  { ar: 'الكوفة', en: 'Kufa', lat: 32.0285, lng: 44.4015, tz: IQ },
  { ar: 'سامراء', en: 'Samarra', lat: 34.1985, lng: 43.8738, tz: IQ },
  { ar: 'البصرة', en: 'Basra', lat: 30.5085, lng: 47.7804, tz: IQ },
  { ar: 'الحلة', en: 'Hillah', lat: 32.4637, lng: 44.4196, tz: IQ },
  { ar: 'الديوانية', en: 'Diwaniyah', lat: 31.9929, lng: 44.9255, tz: IQ },
  { ar: 'الناصرية', en: 'Nasiriyah', lat: 31.0439, lng: 46.2575, tz: IQ },
  { ar: 'العمارة', en: 'Amarah', lat: 31.8356, lng: 47.1447, tz: IQ },
  { ar: 'الكوت', en: 'Kut', lat: 32.5128, lng: 45.8182, tz: IQ },
  { ar: 'السماوة', en: 'Samawah', lat: 31.3099, lng: 45.2803, tz: IQ },
  { ar: 'بعقوبة', en: 'Baqubah', lat: 33.7466, lng: 44.6436, tz: IQ },
  { ar: 'الرمادي', en: 'Ramadi', lat: 33.4206, lng: 43.3078, tz: IQ },
  { ar: 'تكريت', en: 'Tikrit', lat: 34.607, lng: 43.6782, tz: IQ },
  { ar: 'كركوك', en: 'Kirkuk', lat: 35.4681, lng: 44.3922, tz: IQ },
  { ar: 'الموصل', en: 'Mosul', lat: 36.34, lng: 43.13, tz: IQ },
  { ar: 'أربيل', en: 'Erbil', lat: 36.1911, lng: 44.0092, tz: IQ },
  { ar: 'السليمانية', en: 'Sulaymaniyah', lat: 35.565, lng: 45.4329, tz: IQ },
  { ar: 'دهوك', en: 'Duhok', lat: 36.8667, lng: 42.95, tz: IQ },
  { ar: 'مشهد المقدسة', en: 'Mashhad', lat: 36.2877, lng: 59.6158, tz: 'Asia/Tehran' },
  { ar: 'قم المقدسة', en: 'Qom', lat: 34.6418, lng: 50.879, tz: 'Asia/Tehran' },
  { ar: 'مكة المكرمة', en: 'Mecca', lat: 21.4225, lng: 39.8262, tz: 'Asia/Riyadh' },
  { ar: 'المدينة المنورة', en: 'Medina', lat: 24.4672, lng: 39.6111, tz: 'Asia/Riyadh' },
  { ar: 'السيدة زينب (دمشق)', en: 'Sayyida Zaynab (Damascus)', lat: 33.4447, lng: 36.341, tz: 'Asia/Damascus' },
];

/** Distance in km between two points. */
export function km(a, b) {
  const R = 6371;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** The nearest built-in city within `maxKm`, or null. */
export function nearestCity(p, maxKm = 35) {
  let best = null;
  for (const c of CITIES) {
    const d = km(p, c);
    if (d <= maxKm && (!best || d < best.d)) best = { c, d };
  }
  return best?.c ?? null;
}

const norm = (s) => String(s || '').toLowerCase().replace(/[ً-ْٰ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();

/** Built-in cities whose name contains the query. */
export function searchCities(q) {
  const n = norm(q);
  if (!n) return CITIES;
  return CITIES.filter((c) => norm(c.ar).includes(n) || norm(c.en).includes(n));
}

/** Searches any city on the internet: [{ name, sub, lat, lng, tz }]. Throws when offline. */
export async function searchOnline(q, lang = 'ar') {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=12&language=${encodeURIComponent(lang)}&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('search failed');
  const j = await res.json();
  return (j.results || []).map((r) => ({
    name: r.name,
    sub: [r.admin1, r.country].filter(Boolean).join('، '),
    lat: r.latitude,
    lng: r.longitude,
    tz: r.timezone || null,
  }));
}

/** The phone's location: { lat, lng }. Rejects when location is off or not allowed. */
export function currentPosition() {
  return new Promise((resolve, reject) => {
    if (!globalThis.navigator?.geolocation) { reject(new Error('unavailable')); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(err),
      { enableHighAccuracy: false, timeout: 20000, maximumAge: 10 * 60 * 1000 },
    );
  });
}
