import type { ReactNode } from "react";

export type Destination = "explore" | "challenges" | "projects" | "inbox" | "profile" | "circles" | "workshops" | "membership" | "verify" | "labs" | "guided";

const links: { key: Destination; href: string; icon: string; label: string }[] = [
  { key: "explore", href: "/", icon: "◎", label: "Explore" },
  { key: "challenges", href: "/challenges", icon: "◫", label: "World challenges" },
  { key: "circles", href: "/circles", icon: "◉", label: "Circles" },
  { key: "inbox", href: "/inbox", icon: "✉", label: "Inbox" },
  { key: "workshops", href: "/account-workshops", icon: "◈", label: "My workshops" },
  { key: "projects", href: "/projects", icon: "▤", label: "Projects" },
  { key: "membership", href: "/passkeys", icon: "✧", label: "Membership" },
  { key: "verify", href: "/verify", icon: "◇", label: "Verify a record" },
];

export function Sidebar({ active }: { active: Destination }) {
  return <aside className="sidebar product-sidebar">
    <a className="brand" href="/" aria-label="HumanLand home">
      <img className="brand-mark" src="/flower-of-life.svg" width={36} height={36} alt="" />
      <span>Human<span style={{color:"#4d896c"}}>Land</span><small>THE HUMAN COMMONS</small></span>
    </a>
    <nav aria-label="Main navigation" className="product-nav">
      {links.map(({ key, href, icon, label }) => <a key={key} href={href} className={"nav-item" +(active===key?" active":"")} aria-current={active===key?"page":undefined}><span aria-hidden="true">{icon}</span><span className="nav-text">{label}</span></a>)}
    </nav>
    <nav aria-label="Development tools" className="product-nav product-labs-nav">
      <a href="/labs" className={"nav-item"+(["labs","guided"].includes(active)?" active":"")} aria-current={active==="labs"?"page":undefined}><span aria-hidden="true">✳</span><span className="nav-text">Demo &amp; research</span></a>
    </nav>
    <div className="sidebar-bottom"><p>Human-led discussion.<br/>No KYC.</p><span>LOCAL PREVIEW</span></div>
  </aside>;
}

export function WorkspaceFrame({ active, title, account, children }: { active:Destination; title:string; account?:string|null; children:ReactNode }) {
  return <div className="shell product-shell">
    <Sidebar active={active}/>
    <div className="main">
      <header className="topbar product-topbar">
        <div className="breadcrumb">{title}</div>
        <div className="topright">
          <span className="demo-badge"><i/>Local preview</span>
          {account ? <a className="account-chip" href="/profile" title="My profile"><span className="avatar">{account[0].toUpperCase()}</span><span>{account}</span></a> : <a className="text-button" href="/passkeys?start=1&mode=signin">Sign in →</a>}
        </div>
      </header>
      {children}
    </div>
  </div>;
}
