import type {NativeRouteProps} from './registry';
import {SiteFooter,SiteHeader} from '../site/SiteChrome';
import {renderCopy} from './renderCopy';

export default function HowMuchGuide({route,content,config}:NativeRouteProps){
  return <><SiteHeader config={config}/><main id="main" className="pricing-resource">
    <h1>{content.h1}</h1>
    <p>{renderCopy(content.heroText)}</p>
    <img src="/images/notebook-plan.jpg" alt="A person writing notes in a notebook"/>
    {content.sections.map(s=>(
      <section key={s.id} id={s.id}>
        <h2>{s.title}</h2>
        <div>
          {s.body?<p>{renderCopy(s.body)}</p>:null}
          {s.id==='faq'&&s.items?s.items.map(i=><details key={i.title}><summary>{i.title}</summary><p>{renderCopy(i.body)}</p></details>):null}
        </div>
      </section>
    ))}
    <small>Updated <time dateTime={route.lastModified}>{route.lastModified}</time></small>
  </main><SiteFooter config={config}/></>;
}
