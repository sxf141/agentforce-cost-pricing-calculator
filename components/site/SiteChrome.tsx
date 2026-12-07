'use client';
import {usePathname} from 'next/navigation';
import type {SiteConfig} from '../../lib/site-config';import {calcWords} from '../../lib/ui-strings';
type Props={config:SiteConfig;currentPath?:string};
export function SiteHeader({config}:Props){const currentPath=usePathname();return <><a className="skip" href="#main">{calcWords.skip}</a><header><a className="brand" href="/">{config.brandLogo&&<img src={config.brandLogo} alt=""/>}{config.brandName}</a><nav>{config.nav.map(n=><a key={n.href} href={n.href} aria-current={currentPath?.replace(/\/$/,'')===n.href.replace(/\/$/,'')?'page':undefined}>{n.label}</a>)}</nav></header></>}
export function SiteFooter({config}:Props){return <footer><div><b>{config.brandName}</b><p>{config.footerNote}</p></div>{config.footerGroups?.map(g=><div key={g.title}><b>{g.title}</b>{g.links.map(l=><a key={l.href} href={l.href}>{l.label}</a>)}</div>)}<a href="https://shipsite.ai">ShipSite</a></footer>}
