import Link from 'next/link';
import type { ReactNode } from 'react';
import './policy-page.css';

import { POLICY_LINKS } from './policy-links';

export default function PolicyPage({title,eyebrow,children}:{title:string;eyebrow:string;children:ReactNode}) {
 return <main className="policy-page">
  <div className="policy-shell">
   <header className="policy-masthead"><Link href="/" className="policy-brand"><span aria-hidden="true">⚓</span> LUFFILLION</Link><Link href="/" className="policy-back">← Back to game</Link></header>
   <article className="policy-paper">
    <div className="policy-heading"><p>{eyebrow}</p><h1>{title}</h1><div className="policy-rule" aria-hidden="true"/></div>
    <div className="policy-copy">{children}</div>
   </article>
   <nav className="policy-nav" aria-label="Policies and support">{POLICY_LINKS.map(link=><Link key={link.href} href={link.href} aria-current={title===link.label?'page':undefined}>{link.label}</Link>)}</nav>
   <p className="policy-note">Luffillion is an unofficial fan project.</p>
  </div>
 </main>;
}
