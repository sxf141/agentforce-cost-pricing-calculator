'use client';
import {useId,useState} from 'react';
import {estimate} from './estimate';
import {renderCopy} from './renderCopy';

const usd=(n:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n);
const num=(n:number)=>n.toLocaleString('en-US');

function parse(v:string){const n=Number(v);return v!==''&&Number.isFinite(n)&&Number.isSafeInteger(n)&&n>=0?n:null;}

export default function ConversationEstimator({title,body,hint}:{title:string;body?:string;hint?:string}){
  const [conversations,setConversations]=useState('1000');
  const [actions,setActions]=useState('5');
  const conversationsId=useId(),actionsId=useId();
  const volume=parse(conversations),perConversation=parse(actions);
  const r=volume!==null&&perConversation!==null
    ?estimate({volume,actions:perConversation,basis:'standard',seats:0,seatRate:0})
    :null;
  const perConvoMonthly=r?r.volume*2:null;
  const flexMonthly=r?r.flex:null;
  const flexPerConvo=r&&r.volume>0?r.flex/r.volume:null;
  const cheaper=r&&perConvoMonthly!==null&&flexMonthly!==null
    ?(flexMonthly<perConvoMonthly?'Flex Credits':flexMonthly>perConvoMonthly?'Per conversation':'Both models')
    :null;
  const best=r&&perConvoMonthly!==null&&flexMonthly!==null?Math.min(perConvoMonthly,flexMonthly):null;
  return <section className="bench" id="estimator" data-tool-id="conversation-estimate" data-capability="conversation-estimate" data-operation="formula" data-state={r?'success':'idle'} data-tool-state={r?'success':'idle'}>
    <div>
      <h2>{title}</h2>
      {body?<p>{renderCopy(body)}</p>:null}
    </div>
    <div>
      <div className="fields">
        <label htmlFor={conversationsId}>Conversations per month
          <input id={conversationsId} data-tool-input="conversations" inputMode="numeric" autoComplete="off" min="0" step="1" value={conversations} onChange={e=>setConversations(e.target.value)}/>
        </label>
        <label htmlFor={actionsId}>Standard actions per conversation
          <input id={actionsId} data-tool-input="actions" inputMode="numeric" autoComplete="off" min="0" step="1" value={actions} onChange={e=>setActions(e.target.value)}/>
        </label>
      </div>
      {hint?<p><small>{hint}</small></p>:null}
      {!r?<p role="alert">Enter whole numbers of 0 or more in both fields to see the estimate.</p>:null}
      {r&&perConvoMonthly!==null&&flexMonthly!==null&&cheaper&&best!==null&&<div className="answer" data-tool-output="result" data-state="success" aria-live="polite">
        <strong>{usd(best)}</strong>
        <small>Best monthly bill across the two models</small>
        <p>
          {num(r.volume)} conversations × $2.00 = {usd(perConvoMonthly)} per month on the per-conversation model.
          <br/>
          {num(r.volume)} × {num(r.actions)} standard actions × 20 credits × $0.005 = {usd(flexMonthly)} per month on Flex Credits.
          {flexPerConvo!==null?<br/>:null}
          {flexPerConvo!==null?`On Flex Credits that is ${usd(flexPerConvo)} per conversation against $2.00 flat.`:null}
        </p>
        <p>{cheaper==='Both models'?'Both models cost the same for this workload.':`${cheaper} is cheaper for this workload.`}</p>
      </div>}
    </div>
  </section>;
}
