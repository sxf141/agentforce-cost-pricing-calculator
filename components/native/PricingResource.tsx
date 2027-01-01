import type {NativeRouteProps} from './registry';
import {SiteFooter,SiteHeader} from '../site/SiteChrome';
import {renderCopy} from './renderCopy';
import FlexUsage from './FlexUsage';
const units=[['Flex Credits','$500 / 100,000 credits','20 credits per standard action; 30 per voice action. Count actions, not requests.'],['Conversations','$2 / conversation','Count billable conversations under the contract definition, not each message or action.'],['Flat Fee Access add-on','From $125 / user / month','Check the specific add-on and eligible edition. A seat is not a credit allowance.']];
function UnitTable(){return <div className="rates ss-scroll"><table><caption>USD by billing unit</caption><thead><tr><th>Model</th><th>Published unit price</th><th>Quantity to check</th></tr></thead><tbody>{units.map(([model,price,note])=><tr key={model}><th scope="row">{model}</th><td>{price}</td><td>{note}</td></tr>)}</tbody></table></div>}
export default function PricingResource({route,content,config}:NativeRouteProps){
  const flex=route.contentKey==='agentforce-flex-credits';
  return <><SiteHeader config={config}/><main id="main" className="pricing-resource"><h1>{content.h1}</h1><p>{renderCopy(content.heroText)}</p>
    {flex && <FlexUsage/>}
    {content.sections.map(s=><section key={s.id} id={s.id}><h2 id={s.id==='buying-terms'?'terms-heading':undefined}>{s.title}</h2><div>{s.id==='list-prices'&&<UnitTable/>}{s.id==='buying-terms' ? <BuyingTerms body={s.body}/> :
      s.body.split(s.id==='normalize' ? / (?=For a pack|If a renewal|Match the SKU)/ : s.id==='contract-example' ? /\s+(?=\*\*[^*]+[:?]\*\*)/ : /\n/).map((line,i)=><p key={i}>{renderCopy(line)}</p>)}</div></section>)}
    <img src="/images/team-planning.jpg" alt="A team working together around a table with a laptop"/>
    <small>Updated <time dateTime={route.lastModified}>{route.lastModified}</time></small>
  </main><SiteFooter config={config}/></>;
}

function BuyingTerms({body}:{body:string}) {
  const options = body.split(/ (?=\*\*[^*]+:\*\*)/);
  return <dl className="ss-stack" aria-labelledby="terms-heading">
    {options.map(option=>{
      const end = option.indexOf(':**')+3;
      return <div key={option}><dt>{renderCopy(option.slice(0,end))}</dt><dd>{renderCopy(option.slice(end).trim())}</dd></div>;
    })}
  </dl>;
}
