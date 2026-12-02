export const TOTAL_ROUTE_KM = 14.8;

export const ROUTE_STOPS = [
  {
    id: 'makumbura',
    name: 'Makumbura MMC',
    bay: 'Bay 01, Makumbura Multimodal Center',
    sector: 'Makumbura Multimodal Hub',
    lat: 6.8442,
    lng: 79.9657,
    km: 0.0,
    t: 0.0,
  },
  {
    id: 'kottawa',
    name: 'Kottawa Junction',
    bay: 'High Level Road, Kottawa',
    sector: 'Kottawa Junction Corridor',
    lat: 6.8414,
    lng: 79.9616,
    km: 0.7,
    t: 0.12,
  },
  {
    id: 'maharagama',
    name: 'Maharagama',
    bay: 'Maharagama Clocktower Bay',
    sector: 'Maharagama Town Center',
    lat: 6.8482,
    lng: 79.9265,
    km: 3.6,
    t: 0.27,
  },
  {
    id: 'nugegoda',
    name: 'Nugegoda',
    bay: 'Nugegoda Flyover Stop',
    sector: 'Nugegoda Boulevard',
    lat: 6.8649,
    lng: 79.8997,
    km: 6.4,
    t: 0.43,
  },
  {
    id: 'kirulapone',
    name: 'Marine Drive',
    bay: 'Colombo Oceanfront Promenade',
    sector: 'Marine Drive Oceanfront',
    lat: 6.8789,
    lng: 79.8585,
    km: 8.7,
    t: 0.59,
  },
  {
    id: 'townhall',
    name: 'Town Hall',
    bay: 'Viharamahadevi Park Gate',
    sector: 'Cinnamon Gardens, Town Hall',
    lat: 6.9157,
    lng: 79.8636,
    km: 12.6,
    t: 0.75,
  },
  {
    id: 'fort',
    name: 'Colombo Fort',
    bay: 'Colombo Fort Central Terminus',
    sector: 'Colombo Fort Terminus',
    lat: 6.9336,
    lng: 79.85,
    km: 14.8,
    t: 0.89,
  },
];

export function wrapProgress(t) {
  return ((t % 1) + 1) % 1;
}

export function getGpsStateAtProgress(rawT) {
  const t = wrapProgress(rawT);

  // Outbound Makumbura -> Colombo Fort (0 .. 0.89), Return Expressway Connector (0.89 .. 1.0)
  const lastIdx = ROUTE_STOPS.length - 1;
  let fromStop = ROUTE_STOPS[0];
  let toStop = ROUTE_STOPS[1];
  let segLocalT = 0;
  let isReturnConnector = false;

  if (t >= ROUTE_STOPS[lastIdx].t) {
    fromStop = ROUTE_STOPS[lastIdx];
    toStop = ROUTE_STOPS[0];
    segLocalT = (t - fromStop.t) / (1.0 - fromStop.t);
    isReturnConnector = true;
  } else {
    for (let i = 0; i < lastIdx; i++) {
      const curr = ROUTE_STOPS[i];
      const next = ROUTE_STOPS[i + 1];
      if (t >= curr.t && t <= next.t) {
        fromStop = curr;
        toStop = next;
        segLocalT = (t - curr.t) / (next.t - curr.t);
        break;
      }
    }
  }

  const lat = fromStop.lat + (toStop.lat - fromStop.lat) * segLocalT;
  const lng = fromStop.lng + (toStop.lng - fromStop.lng) * segLocalT;

  const km = isReturnConnector
    ? TOTAL_ROUTE_KM * (1 - segLocalT)
    : fromStop.km + (toStop.km - fromStop.km) * segLocalT;

  const distToNextKm = isReturnConnector
    ? TOTAL_ROUTE_KM * (1 - segLocalT)
    : Math.max(0, toStop.km - km);

  const dLat = toStop.lat - fromStop.lat;
  const dLng = toStop.lng - fromStop.lng;
  const bearingDeg = ((Math.atan2(dLng, dLat) * 180) / Math.PI + 360) % 360;

  return {
    t,
    lat,
    lng,
    km,
    distToNextKm,
    bearingDeg,
    fromStop,
    toStop,
    isReturnConnector,
    sector: isReturnConnector
      ? segLocalT < 0.28
        ? 'Colombo Fort Railway Hub'
        : 'Southern Expressway Link to Makumbura'
      : fromStop.sector,
  };
}

export function formatCoord(val, posLabel, negLabel) {
  const dir = val >= 0 ? posLabel : negLabel;
  return `${Math.abs(val).toFixed(4)}° ${dir}`;
}

export function getNearestStop(rawT, threshold = 0.008) {
  const t = wrapProgress(rawT);
  for (const stop of ROUTE_STOPS) {
    let diff = Math.abs(t - stop.t);
    if (diff > 0.5) diff = 1 - diff;
    if (diff < threshold) return stop;
  }
  return null;
}
