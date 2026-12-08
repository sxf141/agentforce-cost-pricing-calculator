'use client';
import {useState} from 'react';
import {estimate} from './estimate.ts';
const decimal = new Intl.NumberFormat('en-US');
const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
export default function FlexUsage(){
  const [actions,setActions]=useState('3000');
  const [basis,setBasis]=useState<'standard'|'voice'>('standard');
  const result=actions.trim() ? estimate({volume:Number(actions),actions:1,basis,seats:0,seatRate:0}) : null;
  return <section className="bench flex-usage" id="action-estimate" aria-label="Monthly Flex Credits estimate">
    <div className="fields"><label>Monthly agent actions<input id="monthly-actions" type="number" min="0" step="1" value={actions} onChange={e=>setActions(e.target.value)} /></label>
    <label>Action type<select value={basis} onChange={e=>setBasis(e.target.value as typeof basis)}><option value="standard">Standard</option><option value="voice">Voice</option></select></label></div>
    <div className="answer" aria-live="polite">{result ? <>Monthly usage at list price<strong>{usd.format(result.flex)}</strong><p>{decimal.format(result.credits)} Flex Credits per month</p><small>{decimal.format(result.volume)} actions × {result.perAction} credits per action</small></> : <p>{actions?'Enter a nonnegative whole number within the supported range.':'Enter monthly actions to see credits and cost.'}</p>}</div>
  </section>;
}
