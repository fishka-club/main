export type RideType = 'bike' | 'trainer' | 'ebike';

export interface Member { id: string; name: string; active: boolean; role?: string; rank?: number; }

export interface Ride {
  id: string;
  memberId: string;
  date: string;            // YYYY-MM-DD, дата старта
  time: string;            // HH:MM, время старта
  km: number;              // итого за поездку (при дозаписи уже сумма двух записей)
  elev: number;            // набор, м (так же итого)
  type: RideType;
  group: boolean;          // ехал в группе (только статистика)
  club: boolean;           // воскресный клубный заезд (+20)
  organizer: boolean;      // организатор группового выезда (+50), не в клубном заезде
  race: boolean;
  stage?: string;
  finished?: boolean;
  place?: number;
  merged?: { km: number; elev: number }; // вторая запись дозаписи (уже входит в km/elev)
  places?: string[];       // отмеченные населённые пункты (значок EXPLORER), id из src/places.ts
  link?: string;
  note?: string;
}

/** Документ в Firestore: к Ride добавлены производные поля для запросов. */
export interface RideDoc extends Ride { weekId: string; year: number; month: number; }
