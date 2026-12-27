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
        <div className={s.id === "adjust" ? "ss-flow" : undefined}>
          {s.body?<p>{renderCopy(s.body)}</p>:null}
          {s.table && <div className="rates"><table>
            <caption>{s.table.caption}</caption>
            <thead><tr>{s.table.columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead>
            <tbody>{s.table.rows.map(row => <tr key={row.cells[0]}>{row.cells.map((cell, index) => index === 0 ? <th scope="row" key={index}>{cell}</th> : <td key={index}>{cell}</td>)}</tr>)}</tbody>
          </table></div>}
          {s.id==='faq'&&s.items?s.items.map(i=><details key={i.title}><summary>{i.title}</summary><p>{renderCopy(i.body)}</p></details>):null}
        </div>
      </section>
    ))}
    <small>Updated <time dateTime={route.lastModified}>{route.lastModified}</time></small>
  </main><SiteFooter config={config}/></>;
}
