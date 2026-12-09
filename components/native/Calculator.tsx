'use client';
import {useState} from 'react';
import {estimate, displayRate, packCredits, type Basis, type Pack, type Currency} from './estimate';
import {calcWords as w} from '../../lib/ui-strings';

export function Calculator(){
  const [v,set]=useState({volume:'600',actions:'2',seats:'0','seat-rate':'150'});
  const [basis,setBasis]=useState<Basis>('standard'), [pack,setPack]=useState<Pack>('none');
  const [currency,setCurrency]=useState<Currency>('USD'), [buffer,setBuffer]=useState(false);
  const [base,save]=useState<number|null>(null);
  const metered=basis!=='conversation';
  const missing=(Object.keys(v) as (keyof typeof v)[]).find(k=>!(k==='actions'&&!metered)&&(!v[k]||+v[k]<0||!Number.isFinite(+v[k])||(k!=='seat-rate'&&!Number.isSafeInteger(+v[k]))));
  const r=missing?null:estimate({volume:+v.volume,actions:metered?+v.actions:0,basis,seats:+v.seats,seatRate:+v['seat-rate'],pack:metered?pack:'none',buffer:metered&&buffer});
  const money=(usd:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency,minimumFractionDigits:0,maximumFractionDigits:currency==='EUR'?0:2}).format(usd*displayRate[currency]);
  const unit=r&&r.volume>0?r.monthly/r.volume:null;
  const unitText=unit===null?w.noVolume:new Intl.NumberFormat('en-US',{style:'currency',currency,minimumFractionDigits:2,maximumFractionDigits:4}).format(unit*displayRate[currency]);
  function field(k:keyof typeof v){return <label>{w[k]}<input id={k} data-tool-input={k} type="number" min="0" step={k==='seat-rate'?'any':1} value={v[k]} onChange={e=>{const value=e.target.value;set(prev=>({...prev,[k]:value}));if(!value)save(null)}}/></label>}
  const csv=r?'Billable conversations,Actions per conversation,Basis,Credits,Monthly USD,Annual USD,Employee USD,Included credits,Buffer percent,Display currency,Displayed monthly amount,Usage USD per conversation\r\n'+[r.volume,r.actions,basis,r.credits,r.monthly,r.annual,r.employee,r.included,r.buffer?15:0,currency,'"'+money(r.monthly)+'"',unit??''].join(','):'';
  return <section className="bench" id="estimate" data-tool-id="usage-estimate" data-capability="usage-estimate" data-operation="formula" data-state={r?'success':'idle'} data-tool-state={r?'success':'idle'}>
    <form onSubmit={e=>{e.preventDefault();if(missing){document.getElementById(missing)?.focus();return}if(base===null&&r)save(r.monthly)}}>
      <div className="fields">{field('volume')}{metered&&field('actions')}</div>
      <details><summary>{w.more}</summary>
        <div className="fields"><label>{w.basis}<select data-tool-input="basis" value={basis} onChange={e=>setBasis(e.target.value as Basis)}>{(['standard','voice','conversation'] as const).map(x=><option key={x} value={x}>{w[x]}</option>)}</select></label>
          <label>{w.currency}<select id="currency" value={currency} onChange={e=>setCurrency(e.target.value as Currency)}><option value="USD">{w.usd}</option><option value="EUR">{w.eur}</option></select></label></div>
        <div className="fields">{field('seats')}{field('seat-rate')}</div>
        {metered&&<fieldset className="pack-controls"><legend>{w.packs}</legend><div>{(['edition','flex'] as const).map(p=><button key={p} id={'pack-'+packCredits[p]} type="button" aria-pressed={p===pack} onClick={()=>setPack(p===pack?'none':p)}>{p==='edition'?w.edition:w.flexPack}</button>)}</div>
          <small>{w.removeHint}</small><p>{w.included}: <output id="included-credits-per-month">{packCredits[pack]}</output></p>
          <label><input id="buffer" type="checkbox" checked={buffer} onChange={e=>setBuffer(e.target.checked)}/>{w.buffer}</label>
        </fieldset>}
      </details><button type="submit" data-jtbd-action data-tool-primary aria-disabled={!r}>{missing?w.invalid:w.start}</button>
      {!missing&&!r&&<p role="alert">{w.range}</p>}
    </form>
    {r&&<div className="answer" data-tool-output="result" data-state="success" aria-live="polite">{w.unit}<strong>{unitText}</strong><small>{w.unitHint}</small><p>{w.monthly}: {money(r.monthly)}<br/>{r.credits.toLocaleString('en-US')} {w.credits}<br/>{money(r.annual)} {w.year}</p>
      {metered&&<p id="comparison">{w.compare}{r.flex===r.conversations?w.tie:r.flex<r.conversations?w.flex:w.conversation}<br/>{w.conversation}: {money(r.conversations)}</p>}
      {r.seats>0&&<p id="employee-cost">{w.employee}: {money(r.employee)}</p>}
      {base!==null&&base!==r.monthly&&<p>{w.baseline}: {money(base)}. {w.change}: {money(r.monthly-base)}</p>}
      <a download="agentforce-estimate.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent(csv)}>{w.download}</a>
    </div>}
  </section>
}
