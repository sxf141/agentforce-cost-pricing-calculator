import type {NativeRouteProps} from './registry';import {SiteHeader,SiteFooter} from '../site/SiteChrome';import {Container} from '../Layout';import {renderCopy} from './renderCopy';import {contactWords} from '../../lib/ui-strings';
export default function PrivacyPage({content,config,route}:NativeRouteProps){return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="privacy"><Container><h1>{content.h1}</h1><p>{renderCopy(content.heroText)}</p><nav className="contents">{content.sections.map(s=><a key={s.id} href={"#"+s.id}>{s.title}</a>)}</nav>{content.sections.map(s=><section className="ss-sidebar" key={s.id} id={s.id}><h2>{s.title}</h2><div>{s.id==='retention' ? <Retention body={s.body}/> : s.id==='local-storage-and-cookies-section' ? <CookieTable body={s.body}/> : <p>{renderCopy(s.body)}</p>}{s.items?.map(i=><div key={i.title}><h3>{i.title}</h3><p>{renderCopy(i.body)}</p></div>)}</div></section>)}<a href="/">{contactWords.calculator}</a></Container></main><SiteFooter config={config}/></>}

function Retention({body}:{body:string}) {
  const [caption,...rows] = body.split(/(?=\b(?:usage|log|email): )/);
  if (!rows.length) return <p>{renderCopy(body)}</p>;
  return <div className="ss-scroll"><table>
    <caption>{caption}</caption>
    <tbody>{rows.map(row=>{
      const split = row.indexOf(':')+1;
      return <tr key={row}><th scope="row">{row.slice(0,split)}</th><td>{renderCopy(row.slice(split))}</td></tr>;
    })}</tbody>
  </table></div>;
}

function CookieTable({body}:{body:string}) {
  const sentences = body.split(/(?<=\.) /);
  if (sentences.length !== 4) return <p>{renderCopy(body)}</p>;
  return <div className="ss-scroll"><table><tbody>
    {[0,2].map(i => <tr key={i}><th scope="row">{sentences[i]}</th><td>{sentences[i+1]}</td></tr>)}
  </tbody></table></div>;
}
