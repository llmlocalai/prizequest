export type Pair = [string, string?];
export type Fact = [en: string, zh?: string, quote?: string];
export type FactKey = 'due' | 'prize' | 'who' | 'do' | 'judge' | 'team' | 'cost' | 'rule';
export type Status = 'proof' | 'read' | 'part' | 'none' | 'conflict' | 'list';
export type Flag = 'stale' | 'recheck' | 'nosource' | 'platform' | 'limits' | 'noquote';
export type Elig = 'open' | 'student' | 'local' | 'inperson' | 'us' | 'check' | 'fed';

export interface Rules { sends?: string[]; team?: number; work?: string; ai?: string; key?: Pair }
export interface Youth {
  ages?: Pair; edge?: Pair; consent?: Pair; region?: Pair; cost?: Pair; paper?: Pair; aiNote?: Pair; rule?: Pair;
  adultRole?: Pair; childRole?: Pair; spark?: Pair; firstStep?: Pair;
  ai?: 'yes' | 'limited' | 'no' | 'unknown'; levels?: ('m' | 'h')[]; only?: 1; mode?: 'team' | 'coach';
}
export interface Contest {
  id: string; title: Pair; org?: Pair; on: string; sum?: Pair; url: string; kind: 'contest' | 'bounty' | 'practice';
  topics: string[]; cat?: string; region?: string; due?: string; dueKind?: string; submit?: string; start?: string; added?: string;
  hours?: number; reg?: number; field?: number; basis?: string; usd?: number; slots?: [number, number][]; split?: 1; most?: number;
  elig: Elig; restrict?: Pair; local?: 1; fed?: string; learn?: number; good?: number; prize?: Pair; who?: Pair; source?: string;
  rules?: Rules; facts?: Partial<Record<FactKey, Fact>>; src?: string[]; readOn?: string; live?: 1; miss?: FactKey[]; why?: Pair;
  was?: Partial<Record<FactKey, Pair>>; wasOn?: string; status: Status; flags?: Flag[]; minors?: 1; youth?: Youth;
}
export interface Meta { schema: number; updated: string; exported: string; contests: number; bounties: number; youth: number; team: number; status: Partial<Record<Status, number>>; removed: number }
export interface Data { meta: Meta; contests: Contest[]; bounties: Contest[]; youth: Contest[]; team: Contest[] }

export type Level = 0 | 1 | 2 | 3;
export interface Profile {
  apps: Level; ml: Level; video: Level; writing: Level; security: Level; hardware: Level;
  hours: number; free: string; place: 'us' | 'mideast' | 'india' | 'china' | 'asia' | 'other' | ''; resident: 'yes' | 'no' | 'unsure';
  student: 'yes' | 'no'; fed: 'yes' | 'no'; minor: 'yes' | 'no'; money: Level; learn: Level; good: Level;
}
export type Stage = 'interested' | 'building' | 'submitted' | 'won' | 'lost' | 'dropped';
export interface Tracked { stage: Stage; note: string; since: string; title: Pair; url: string; due?: string; done: string[]; planned?: boolean; seenDue?: string }
