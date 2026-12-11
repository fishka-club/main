import {
  Firestore, QueryConstraint, Unsubscribe, collection, deleteDoc, doc, getDocs, onSnapshot, query, setDoc, writeBatch,
} from 'firebase/firestore';
import { Member, Ride, RideDoc } from './types';
import { mondayOf } from './dates';
import { AwardedBadge, DismissedBadge, badgeKey } from './badges';
import { Transfer, Vaccine, VirusState, publicVirusTable } from './virus';
import { calcContest } from './rules';
import { buildMonthlyResults, buildRaceResults, monthlyId } from './publish';
import { calcAllYear } from './allyear';

/**
 * Коллекции Firestore.
 * Публично читаются (сайт): members, monthlyResults, raceResults, badgeAwards, allYear, virusPublic.
 * Только администраторам: rides, badgeDismissals, virusTransfers, virusVaccines, settings. См. firestore.rules.
 */
export const COL = {
  members: 'members', rides: 'rides', badges: 'badgeAwards', dismissed: 'badgeDismissals',
  transfers: 'virusTransfers', vaccines: 'virusVaccines', settings: 'settings',
  monthly: 'monthlyResults', races: 'raceResults', allYear: 'allYear', virusPublic: 'virusPublic',
} as const;

const clean = <T>(o: T): T => JSON.parse(JSON.stringify(o)); // Firestore не принимает undefined

function subscribe<T>(db: Firestore, name: string, cb: (items: T[]) => void, ...c: QueryConstraint[]): Unsubscribe {
  return onSnapshot(query(collection(db, name), ...c), snap =>
    cb(snap.docs.map(d => ({ ...d.data(), id: d.id }) as unknown as T)));
}

export const toRideDoc = (r: Ride): RideDoc => ({
  ...r, weekId: mondayOf(r.date), year: +r.date.slice(0, 4), month: +r.date.slice(5, 7),
});

// значок на сайте хранится как { badge: "CLUB 100", ... }, внутри модуля это key
const badgeToDoc = (b: AwardedBadge) => { const { key, ...rest } = b; return { ...rest, badge: key }; };
const badgeFromDoc = (d: Record<string, unknown>): AwardedBadge => {
  const { badge, ...rest } = d as { badge: string } & Record<string, unknown>;
  return { points: 0, year: +String(d.date ?? '').slice(0, 4) || 0, ...rest, key: badge } as unknown as AwardedBadge;
};

export const subscribeMembers = (db: Firestore, cb: (m: Member[]) => void) => subscribe<Member>(db, COL.members, cb);
export const subscribeAllRides = (db: Firestore, cb: (r: RideDoc[]) => void) => subscribe<RideDoc>(db, COL.rides, cb);
export const saveMember = (db: Firestore, m: Member) =>
  setDoc(doc(db, COL.members, m.id), clean({ name: m.name, active: m.active, role: m.role?.trim() || undefined, rank: m.rank }));
export const saveRide = (db: Firestore, r: Ride) => setDoc(doc(db, COL.rides, r.id), clean(toRideDoc(r)));
export const deleteRide = (db: Firestore, id: string) => deleteDoc(doc(db, COL.rides, id));

export const subscribeBadges = (db: Firestore, cb: (b: AwardedBadge[]) => void) =>
  subscribe<Record<string, unknown>>(db, COL.badges, items => cb(items.map(badgeFromDoc)));
export const awardBadge = (db: Firestore, b: AwardedBadge) => { const { id, ...rest } = badgeToDoc(b); return setDoc(doc(db, COL.badges, id), clean(rest)); };
export const removeBadge = (db: Firestore, id: string) => deleteDoc(doc(db, COL.badges, id));
export const subscribeDismissed = (db: Firestore, cb: (b: DismissedBadge[]) => void) => subscribe<DismissedBadge>(db, COL.dismissed, cb);
const dismissId = (b: DismissedBadge) => badgeKey(b).replace(/\|/g, '_');
export const dismissBadge = (db: Firestore, b: DismissedBadge) => setDoc(doc(db, COL.dismissed, dismissId(b)), clean(b));
export const restoreBadge = (db: Firestore, b: DismissedBadge) => deleteDoc(doc(db, COL.dismissed, dismissId(b)));

export const subscribeTransfers = (db: Firestore, cb: (t: Transfer[]) => void) => subscribe<Transfer>(db, COL.transfers, cb);
export const saveTransfer = (db: Firestore, t: Transfer) => { const { id, ...rest } = t; return setDoc(doc(db, COL.transfers, id), clean(rest)); };
export const deleteTransfer = (db: Firestore, id: string) => deleteDoc(doc(db, COL.transfers, id));
export const subscribeVaccines = (db: Firestore, cb: (v: Vaccine[]) => void) => subscribe<Vaccine>(db, COL.vaccines, cb);
export const saveVaccine = (db: Firestore, v: Vaccine) => { const { id, ...rest } = v; return setDoc(doc(db, COL.vaccines, id), clean(rest)); };
export const deleteVaccine = (db: Firestore, id: string) => deleteDoc(doc(db, COL.vaccines, id));

export interface Settings { excluded: string[]; end?: string; frozen: string[]; }
export function subscribeSettings(db: Firestore, cb: (s: Settings) => void): Unsubscribe {
  return onSnapshot(collection(db, COL.settings), snap => {
    const get = (id: string) => (snap.docs.find(d => d.id === id)?.data() ?? {}) as Record<string, unknown>;
    const v = get('virus'), f = get('freezes');
    cb({ excluded: (v.excluded as string[]) ?? [], end: (v.end as string) || undefined, frozen: (f.keys as string[]) ?? [] });
  });
}
export const saveVirusSettings = (db: Firestore, s: { excluded: string[]; end?: string }) => setDoc(doc(db, COL.settings, 'virus'), clean(s));
/** Заморозка серии: ключи "memberId|понедельник недели". */
export const saveFreezes = (db: Firestore, keys: string[]) => setDoc(doc(db, COL.settings, 'freezes'), { keys });

type Op = { col: string; id: string; data: object } | { col: string; id: string; del: true };
async function commit(db: Firestore, ops: Op[]) {
  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(db);
    for (const op of ops.slice(i, i + 400)) {
      const ref = doc(db, op.col, op.id);
      if ('del' in op) batch.delete(ref); else batch.set(ref, clean(op.data));
    }
    await batch.commit();
  }
}
/** Записывает набор документов в коллекцию и удаляет те, которых в наборе больше нет. */
async function sync(db: Firestore, col: string, docs: { id: string; data: object }[]): Promise<Op[]> {
  const old = await getDocs(collection(db, col));
  const keep = new Set(docs.map(d => d.id));
  return [
    ...docs.map(d => ({ col, id: d.id, data: d.data })),
    ...old.docs.filter(d => !keep.has(d.id)).map(d => ({ col, id: d.id, del: true as const })),
  ];
}

/**
 * Удаляет участника вместе с его поездками, выданными и отклонёнными значками.
 * Журнал Covidbike не трогает: участника из передач и вакцин нужно убрать вручную до удаления.
 */
export async function deleteMember(db: Firestore, memberId: string, rideIds: string[], badgeIds: string[], dismissed: DismissedBadge[]) {
  const ops: Op[] = [
    ...rideIds.map(id => ({ col: COL.rides, id, del: true as const })),
    ...badgeIds.map(id => ({ col: COL.badges, id, del: true as const })),
    ...dismissed.map(b => ({ col: COL.dismissed, id: dismissId(b), del: true as const })),
    { col: COL.members, id: memberId, del: true as const },
  ];
  await commit(db, ops);
}

export interface PublishInput {
  members: Member[]; rides: Ride[]; badges: AwardedBadge[]; virus: VirusState; frozen: string[];
}
/**
 * Пересчёт и публикация для сайта: monthlyResults (рейтинг и статистика), raceResults (награды),
 * allYear (All year ride), virusPublic/table (только закрытые периоды).
 */
export async function publishResults(db: Firestore, x: PublishInput) {
  const contest = calcContest(x.members, x.rides, { frozen: new Set(x.frozen) });
  const monthly = buildMonthlyResults(x.members, x.rides, x.badges, contest);
  const ops: Op[] = [
    ...await sync(db, COL.monthly, monthly.map(r => ({ id: monthlyId(r), data: r }))),
    ...await sync(db, COL.races, buildRaceResults(x.rides).map(({ id, ...data }) => ({ id, data }))),
    ...await sync(db, COL.allYear, calcAllYear(x.members, x.rides).map(p => ({ id: p.memberId, data: p }))),
    { col: COL.virusPublic, id: 'table', data: { rows: publicVirusTable(x.virus, x.members), publishedAt: new Date().toISOString() } },
  ];
  await commit(db, ops);
  return { monthly: monthly.length, ops: ops.length };
}

/** Разовая загрузка данных из пробной админки (после convertPrototype). */
export async function importAll(db: Firestore, d: {
  members: Member[]; rides: Ride[]; badges: AwardedBadge[]; dismissed: DismissedBadge[];
  virus: { transfers: Transfer[]; vaccines: Vaccine[]; excluded: string[]; end?: string };
}) {
  const ops: Op[] = [
    ...d.members.map(m => ({ col: COL.members, id: m.id, data: { name: m.name, active: m.active } })),
    ...d.rides.map(r => ({ col: COL.rides, id: r.id, data: toRideDoc(r) })),
    ...d.badges.map(b => { const { id, ...rest } = badgeToDoc(b); return { col: COL.badges, id, data: rest }; }),
    ...d.dismissed.map(b => ({ col: COL.dismissed, id: dismissId(b), data: b })),
    ...d.virus.transfers.map(({ id, ...t }) => ({ col: COL.transfers, id, data: t })),
    ...d.virus.vaccines.map(({ id, ...v }) => ({ col: COL.vaccines, id, data: v })),
    { col: COL.settings, id: 'virus', data: { excluded: d.virus.excluded, ...(d.virus.end ? { end: d.virus.end } : {}) } },
  ];
  await commit(db, ops);
  return ops.length;
}
