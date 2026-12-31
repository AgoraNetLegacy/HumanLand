import GuestMenu from "./guest-menu";
import s from "./wayfinding.module.css";
import { Fragment, type ReactNode } from "react";

export type Destination = "explore" | "contracts" | "challenges" | "projects" | "inbox" | "profile" | "circles" | "workshops" | "membership" | "verify" | "labs" | "guided" | "help" | "progress";

const links: { key: Destination; href: string; icon: string; label: string }[] = [
  { key: "explore", href: "/", icon: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20 M16 8l-2.5 5.5L8 16l2.5-5.5Z", label: "Explore" },
  { key: "challenges", href: "/challenges", icon: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20 M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20", label: "World challenges" },
  { key: "circles", href: "/circles", icon: "M8 6a6 6 0 1 0 0 12 6 6 0 1 0 0-12 M16 6a6 6 0 1 0 0 12 6 6 0 1 0 0-12", label: "Circles" },
  { key: "contracts", href: "/contracts", icon: "M5 3h14v18H5z M9 7h6 M9 11h6 M9 15l2 2 4-4", label: "Social contracts" },
  { key: "progress", href: "/progress", icon: "M4 3v17h17 M8 16v-4m5 4V6m5 10V9", label: "Progress" },
  { key: "inbox", href: "/inbox", icon: "M2 5h20v14H2z M2 5l10 8L22 5", label: "Inbox" },
  { key: "workshops", href: "/account-workshops", icon: "M3 4h18v13H9l-6 4Z M7 9h10M7 13h6", label: "My workshops" },
  { key: "projects", href: "/projects", icon: "M3 5h7l2 2h9v13H3z M3 10h18", label: "Projects" },
  { key: "membership", href: "/passkeys", icon: "M12 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8 M4 21v-2a8 6 0 0 1 16 0v2", label: "Membership" },
  { key: "verify", href: "/verify", icon: "M12 2l9 4v6q-1 6-9 10-8-4-9-10V6z M8 12l3 3 5-6", label: "Verify a record" },
  { key: "help", href: "/help", icon: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20 M9 9a3 3 0 1 1 4 3q-1 .5-1 2 M12 17v.2", label: "Help centre" },
];

export function Sidebar({ active, guest=false, sandboxLogo }: { active: Destination; guest?:boolean; sandboxLogo?:string }) {
  const route=(path:string)=>sandboxLogo?"#"+path:path;
  return <aside className={"sidebar product-sidebar "+s.rail}>
    <a className="brand" href={route("/")} aria-label="HumanLand home">
      <img className="brand-mark" src={sandboxLogo||"/flower-of-life.svg"} width={36} height={36} alt="" />
      <span>Human<span style={{color:"#4d896c"}}>Land</span><small>THE HUMAN COMMONS</small></span>
    </a>
    {guest&&<GuestMenu/>}
    <nav id="main-links" aria-label="Main navigation" className="product-nav">
      {links.map(({ key, href, icon, label }) => <Fragment key={key}>
        {key==="explore"&&<span className={s.group}>Discover</span>}
        {key==="inbox"&&<span className={s.group}>Participate</span>}
        {key==="membership"&&<span className={s.group}>Account &amp; tools</span>}
        <a href={route(href)} className={"nav-item" +(active===key?" active":"")} aria-current={active===key?"page":undefined}><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d={icon}/></svg><span className="nav-text">{label}</span></a>
      </Fragment>)}
    </nav>
    <nav id="lab-links" aria-label="Development tools" className="product-nav product-labs-nav">
      <a href={route("/labs")} className={"nav-item"+(["labs","guided"].includes(active)?" active":"")} aria-current={active==="labs"?"page":undefined}><span aria-hidden="true">⚗︎</span><span className="nav-text">Demo &amp; research</span></a>
    </nav>
    <div className="sidebar-bottom"><p>Human-led discussion.<br/>No KYC.</p><span>{sandboxLogo?"MEMBER DEMO":"LOCAL PREVIEW"}</span></div>
  </aside>;
}

export function WorkspaceFrame({ active, title, account, children, guest=false }: { active:Destination; guest?:boolean; title:string; account?:string|null; children:ReactNode }) {
  return <div className="shell product-shell">
    <a href="#workspace" className={s.skip}>Skip navigation</a>
    <Sidebar active={active} guest={guest}/>
    <div id="workspace" tabIndex={-1} className={"main "+s.main}>
      <header className="topbar product-topbar">
        <div className="breadcrumb">{title}</div>
        <div className="topright">
          <span className="demo-badge"><i/>Local preview</span>
          {account ? <a className="account-chip" href="/profile" title="My profile"><span className="avatar">{account[0].toUpperCase()}</span><span>{account}</span></a> : guest ? <>
            <a className="text-button" aria-label="Sign in with a passkey" href="/passkeys?start=1&mode=signin">Sign in</a>
            <a className="text-button" href="/passkeys?start=1">Create account</a>
          </> : <a className="text-button" href="/passkeys?start=1&mode=signin">Sign in →</a>}
        </div>
      </header>
      {children}
    </div>
  </div>;
}
