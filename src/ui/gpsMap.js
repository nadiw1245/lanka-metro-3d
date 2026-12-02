import { ROUTE_STOPS } from '../gps/routeData.js';

export function initGpsMap(canvas, { onSelectStop } = {}) {
  if (!canvas) return { update: () => {} };
  const ctx = canvas.getContext('2d');

  // Bounding box of Colombo Route 138 (Makumbura to Colombo Fort)
  const minLat = 6.834;
  const maxLat = 6.942;
  const minLng = 79.842;
  const maxLng = 79.976;

  let width = 320;
  let height = 156;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let lastGps = null;

  const project = (lat, lng) => {
    const padX = 28;
    const padY = 22;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;
    const nx = (lng - minLng) / (maxLng - minLng);
    const ny = 1 - (lat - minLat) / (maxLat - minLat);
    return {
      x: padX + nx * usableW,
      y: padY + ny * usableH,
    };
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    if (lastGps) draw(lastGps);
  };

  const draw = (gps) => {
    lastGps = gps;
    if (!width || !height) return;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Subtle dark glass map background
    ctx.fillStyle = 'rgba(9, 20, 38, 0.72)';
    ctx.fillRect(0, 0, width, height);

    // Subtle Colombo lat/lng grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 40; x < width; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 26; y < height; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Southern Expressway return connector (dashed)
    const startPt = project(ROUTE_STOPS[0].lat, ROUTE_STOPS[0].lng);
    const endPt = project(ROUTE_STOPS[ROUTE_STOPS.length - 1].lat, ROUTE_STOPS[ROUTE_STOPS.length - 1].lng);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(endPt.x, endPt.y);
    ctx.quadraticCurveTo(width * 0.72, height * 0.24, startPt.x, startPt.y);
    ctx.stroke();
    ctx.restore();

    // Base Route 138 corridor track
    const pts = ROUTE_STOPS.map((s) => ({ ...s, ...project(s.lat, s.lng) }));
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.32)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Active progress stroke up to live bus GPS position
    const busPt = project(gps.lat, gps.lng);
    if (!gps.isReturnConnector) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        if (gps.t >= pts[i].t) {
          ctx.lineTo(pts[i].x, pts[i].y);
        } else {
          ctx.lineTo(busPt.x, busPt.y);
          break;
        }
      }
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Stop nodes & clean labels
    pts.forEach((p, idx) => {
      const isNext = gps.toStop?.id === p.id;
      const isEndpoint = idx === 0 || idx === pts.length - 1;

      ctx.beginPath();
      ctx.arc(p.x, p.y, isNext ? 5.5 : isEndpoint ? 4.5 : 3.5, 0, Math.PI * 2);
      ctx.fillStyle = isNext ? '#FACC15' : isEndpoint ? '#F8FAFC' : '#94A3B8';
      ctx.fill();

      if (isEndpoint || isNext) {
        ctx.font = '600 11px "Inter", system-ui, sans-serif';
        ctx.fillStyle = isNext ? '#FEF08A' : '#E2E8F0';
        const alignRight = p.x > width * 0.62;
        ctx.textAlign = alignRight ? 'right' : 'left';
        const ox = alignRight ? -9 : 9;
        const oy = idx === 0 ? 14 : p.y < 32 ? 14 : -7;
        ctx.fillText(p.name, p.x + ox, p.y + oy);
      }
    });

    // Live GPS Bus Marker + Heading Cone
    const rad = ((gps.bearingDeg - 90) * Math.PI) / 180;
    ctx.save();
    ctx.translate(busPt.x, busPt.y);
    ctx.rotate(rad);
    const cone = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    cone.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
    cone.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 22, -0.45, 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(busPt.x, busPt.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(busPt.x, busPt.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#0047FF';
    ctx.fill();

    ctx.restore();
  };

  canvas.addEventListener('click', (e) => {
    if (!onSelectStop) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    let bestStop = null;
    let bestDist = 20;
    ROUTE_STOPS.forEach((s) => {
      const p = project(s.lat, s.lng);
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (d < bestDist) {
        bestDist = d;
        bestStop = s;
      }
    });
    if (bestStop) onSelectStop(bestStop);
  });

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  return {
    update: draw,
    destroy: () => ro.disconnect(),
  };
}
