export type Basis = 'standard'|'voice'|'conversation';
export interface Scenario {volume:number; actions:number; basis:Basis; seats:number; seatRate:number}
export function estimate(s:Scenario){
 if(!Number.isSafeInteger(s.volume)||s.volume<0|| (s.basis!=='conversation'&&(!Number.isSafeInteger(s.actions)||s.actions<0))||!Number.isSafeInteger(s.seats)||s.seats<0||!Number.isFinite(s.seatRate)||s.seatRate<0) return null;
 const perAction=s.basis==='voice'?30:20;
 const credits=s.volume*s.actions*perAction, flex=credits*0.005, conversations=s.volume*2;
 const monthly=s.basis==='conversation'?conversations:flex;
 if(!Number.isSafeInteger(credits)||!Number.isFinite(monthly*12)||!Number.isFinite(s.seats*s.seatRate)) return null;
 return {...s,perAction,credits,flex,conversations,monthly,annual:monthly*12,employee:s.seats*s.seatRate};
}
