import type {NativeRouteProps} from './registry';
import {SiteFooter,SiteHeader} from '../site/SiteChrome';
import {renderCopy} from './renderCopy';
import ConversationEstimator from './ConversationEstimator';

export default function ConversationGuide({route,content,config}:NativeRouteProps){
  return <><SiteHeader config={config}/><main id="main" className="pricing-resource">
    <h1>{content.h1}</h1>
    <p>{renderCopy(content.heroText)}</p>
    {content.ctas?.length?<p className="links">{content.ctas.map(c=><a key={c.href} href={c.href}>{c.label}</a>)}</p>:null}
    <img src="/images/team-planning.jpg" alt="A team working together around a table with a laptop"/>
    {content.sections.map(s=>s.id==='estimator'
      ?<ConversationEstimator key={s.id} title={s.title} body={s.body} hint={s.items?.[0]?.body}/>
      :<section key={s.id} id={s.id} className={s.id === 'example' ? 'stacked' : undefined}>
        <h2>{s.title}</h2>
        <div>
          {s.body && s.body.split(s.id === 'two-models' ? / (?=On the |Both rates)/ :
            s.id === 'real-numbers' ? / (?=Your actual|Our \[|For the broader)/ : /\n/)
            .map(line => <p key={line}>{renderCopy(line)}</p>)}
          {s.items?.map(i=><p key={i.title}><strong>{i.title}.</strong> {renderCopy(i.body)}</p>)}
        </div>
      </section>)}
    {content.faq?.length?<section id="faq"><h2>Frequently asked questions</h2><div>{content.faq.map(f=><details key={f.question}><summary>{f.question}</summary><p>{renderCopy(f.answer)}</p></details>)}</div></section>:null}
    <small>Updated <time dateTime={route.lastModified}>{route.lastModified}</time></small>
  </main><SiteFooter config={config}/></>;
}
