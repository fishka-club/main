import { Member, Ride, RideType } from './types';
import { AwardedBadge, DismissedBadge } from './badges';
import { Transfer, Vaccine } from './virus';

/** Формат JSON из пробной админки (блок «Данные» → «Показать данные»). */
export interface PrototypeExport {
  members: { id: string; name: string }[];
  rides: {
    id: string; mid: string; date: string; time: string; km: number; el: number; type: RideType;
    group?: boolean; club?: boolean; org?: boolean; race?: boolean; stage?: string; fin?: boolean; place?: number;
    dz?: boolean; km2?: number; el2?: number;
  }[];
  badges?: { id: string; mid: string; key: string; year: string; date: string; pts?: number; note?: string; man?: boolean }[];
  bno?: { mid: string; key: string; year: string }[];
  virus?: {
    end?: string; out?: string[];
    tr?: { id: string; date: string; from: string; to: string; note?: string; other?: boolean }[];
    vac?: { id: string; mid: string; date: string; days: number }[];
  };
}

export interface Converted {
  members: Member[]; rides: Ride[]; badges: AwardedBadge[]; dismissed: DismissedBadge[];
  virus: { transfers: Transfer[]; vaccines: Vaccine[]; excluded: string[]; end?: string };
}

export function convertPrototype(x: PrototypeExport): Converted {
  return {
    members: x.members.map(m => ({ id: m.id, name: m.name, active: true })),
    rides: x.rides.map(r => {
      const out: Ride = {
        id: r.id, memberId: r.mid, date: r.date, time: r.time, km: r.km, elev: r.el, type: r.type,
        group: !!r.group, club: !!r.club, organizer: !!r.org, race: !!r.race,
      };
      if (r.race) { out.stage = r.stage || ''; out.finished = !!r.fin; if (r.fin) out.place = r.place; }
      if (r.dz) out.merged = { km: r.km2 || 0, elev: r.el2 || 0 };
      return out;
    }),
    badges: (x.badges || []).map(b => ({
      id: b.id, memberId: b.mid, key: b.key, year: +b.year, date: b.date, points: b.pts || 0,
      ...(b.note ? { note: b.note } : {}), ...(b.man ? { manual: true } : {}),
    })),
    dismissed: (x.bno || []).map(b => ({ memberId: b.mid, key: b.key, year: +b.year, date: '' })),
    virus: {
      transfers: (x.virus?.tr || []).map((t, i) => ({ seq: i, id: t.id, date: t.date, from: t.from, to: t.to, ...(t.note ? { note: t.note } : {}), ...(t.other ? { otherRide: true } : {}) })),
      vaccines: (x.virus?.vac || []).map(v => ({ id: v.id, memberId: v.mid, date: v.date, days: v.days })),
      excluded: x.virus?.out || [],
      ...(x.virus?.end ? { end: x.virus.end } : {}),
    },
  };
}
