export type Basis = 'standard'|'voice'|'conversation';
export type Currency = 'USD'|'EUR';
export const packCredits = {none:0, edition:1_000_000, flex:100_000} as const;
export type Pack = keyof typeof packCredits;
export const displayRate = {USD:1, EUR:0.92} as const;
export interface Scenario {volume:number; actions:number; basis:Basis; seats:number; seatRate:number; pack?:Pack; buffer?:boolean}
export function estimate(s:Scenario){
 if(!Number.isSafeInteger(s.volume)||s.volume<0|| (s.basis!=='conversation'&&(!Number.isSafeInteger(s.actions)||s.actions<0))||!Number.isSafeInteger(s.seats)||s.seats<0||!Number.isFinite(s.seatRate)||s.seatRate<0) return null;
 const perAction=s.basis==='voice'?30:20;
 const raw=s.volume*s.actions*perAction;
 const included=packCredits[s.pack??'none'];
 const credits=Math.max(0,(s.buffer?Math.ceil(raw*115/100):raw)-included);
 const flex=credits*0.005, conversations=s.volume*2;
 const monthly=s.basis==='conversation'?conversations:flex;
 if(!Number.isSafeInteger(raw)||!Number.isSafeInteger(credits)||!Number.isFinite(monthly*12)||!Number.isFinite(s.seats*s.seatRate)) return null;
 return {...s,perAction,credits,included,flex,conversations,monthly,annual:monthly*12,employee:s.seats*s.seatRate};
}
