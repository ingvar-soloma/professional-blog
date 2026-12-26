export type PoiCategory = 'resort' | 'grocery' | 'grocery-24' | 'supermarket' | 'pharmacy' | 'transit';

export interface ResortPoi {
  id: string;
  code: string;
  name: string;
  category: PoiCategory;
  badge: string;
  note: string;
  address?: string;
  distance?: string;
  lat: number;
  lng: number;
  mapsUrl: string;
  phone?: string;
}

export interface TaxiContact {
  id: string;
  name: string;
  phone: string;
  telHref: string;
  note: string;
}

export const RESORT_HQ = {
  name: 'Winslow Infinity',
  apartment: 'A-3',
  address: '7 Karamanitsa St, 2770 Bansko',
  gps: '41.822588, 23.479794',
  lat: 41.8225881,
  lng: 23.4797938,
  mapsUrl: 'https://maps.app.goo.gl/NmJHReeEPNpVhbpo7',
} as const;

export const RESORT_POIS: ResortPoi[] = [
  {
    id: 'resort-hq',
    code: 'HQ',
    name: `${RESORT_HQ.name} (Apt ${RESORT_HQ.apartment})`,
    category: 'resort',
    badge: `RESORT • APT ${RESORT_HQ.apartment}`,
    note: `Наш резорт (Winslow Infinity & Spa) · апартаменти ${RESORT_HQ.apartment}`,
    address: RESORT_HQ.address,
    distance: 'BASE',
    lat: RESORT_HQ.lat,
    lng: RESORT_HQ.lng,
    mapsUrl: RESORT_HQ.mapsUrl,
  },
  {
    id: 'fresh-mart',
    code: '01',
    name: 'Supermarket Fresh Mart',
    category: 'grocery',
    badge: 'NEAREST • 07–22',
    note: 'Найближчий продуктовий. Щодня 07:00–22:00 (1 січня: 10:00–18:00)',
    address: 'ул. „Георги Настев“ 11, Гуровица, Банско',
    distance: '~280 м • 4 хв',
    lat: 41.8245279,
    lng: 23.4820335,
    mapsUrl: 'https://maps.app.goo.gl/E1b9P5R3v2cdfav49',
  },
  {
    id: 'supermarket-cool',
    code: '02',
    name: 'Supermarket COOL',
    category: 'grocery-24',
    badge: '24/7 • OVERPRICED',
    note: 'Цілодобовий продуктовий, але overpriced — зручно пізно вночі',
    distance: '~580 м • 8 хв',
    lat: 41.8277672,
    lng: 23.4790919,
    mapsUrl: 'https://maps.app.goo.gl/HsJeEWn7EfJpAaXB9',
  },
  {
    id: 't-market',
    code: '03',
    name: 'T-Market',
    category: 'supermarket',
    badge: 'BIG GROCERY',
    note: 'Великий продуктовий супермаркет із нормальними цінами',
    address: 'ул. „Пирин“ 92, Банско',
    distance: '~710 м • 10 хв',
    lat: 41.8289948,
    lng: 23.4794113,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=T-Market+Bansko+Pirin+92',
  },
  {
    id: 'billa-bansko',
    code: '04',
    name: 'BILLA Bansko',
    category: 'supermarket',
    badge: 'BIG GROCERY',
    note: 'Великий супермаркет із найбільшим вибором (краще їхати на таксі)',
    address: 'ул. „Цар Симеон“ 28, Банско',
    distance: '~2.0 км • 5 хв авто',
    lat: 41.840238,
    lng: 23.4847336,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Billa+Bansko+Tsar+Simeon+28',
  },
  {
    id: 'subra-pharmacy',
    code: '05',
    name: 'Subra Pharmacy (Аптека Субра)',
    category: 'pharmacy',
    badge: 'PHARMACY',
    note: 'Найближча велика аптека на вул. Пирин (орієнтовно 08:30–20:00)',
    address: 'ул. „Пирин“ 52, Банско',
    distance: '~1.2 км • 15 хв',
    lat: 41.8328364,
    lng: 23.4839647,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Subra+Pharmacy+Pirin+52+Bansko',
    phone: '+359 87 871 4630',
  },
  {
    id: 'avtogara-bansko',
    code: '06',
    name: 'Автогара Банско (Bus Station)',
    category: 'transit',
    badge: 'BUS STATION',
    note: 'Автобусна станція — звідси відправлення та сюди повернення (Софія / міжміські автобуси)',
    address: 'акад. Йордан Иванов, 2770 Банско',
    distance: '~2.5 км • 7 хв авто',
    lat: 41.8436435,
    lng: 23.4897601,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Avtogara+Bansko+Bus+Station',
  },
];

export const RESORT_TAXIS: TaxiContact[] = [
  {
    id: 'taxi-bansko',
    name: 'Taxi Bansko (Dispatch)',
    phone: '+359 749 88 505',
    telHref: 'tel:+35974988505',
    note: 'Основна диспетчерська Банско',
  },
  {
    id: 'pirin-taxi',
    name: 'Pirin Taxi (24/7)',
    phone: '+359 885 389 343',
    telHref: 'tel:+359885389343',
    note: 'Цілодобово • доступні у WhatsApp / Viber',
  },
  {
    id: 'ski-taxi',
    name: 'Ski Taxi Bansko',
    phone: '+359 895 00 8505',
    telHref: 'tel:+359895008505',
    note: 'Додаткова лінія по місту та до підйомника',
  },
];
