import s from "./welcome.module.css";

function RiverTown(){
  return <svg viewBox="0 0 470 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className={s.town}>
    <defs>
      <linearGradient id="mist"><stop stopColor="#e1f1e7"/><stop offset="1" stopColor="#e1f1e7" stopOpacity="0"/></linearGradient>
    </defs>
    <circle cx="313" cy="95" r="65" fill="#fff7cf"/>
    <image href="/flower-of-life.svg" x="256" y="38" width="114" height="114" opacity=".38"/>
    <g fill="none" stroke="#527d6e" strokeWidth="1.6" strokeLinecap="round">
      <path d="M191 58q7 0 11 6 4-6 11-6m-49-17q6 0 10 5 4-5 10-5m33-6q4 0 7 4 3-4 7-4"/>
    </g>
    <path fill="#abcfc2" d="M0 163 71 95l26 21 58-57 65 61 39-32 59 42 75-64 77 44v110H0Z"/>
    <path fill="#eff9ef" d="m119 94 36-35 38 36-29-14-10 9-5-12Z"/>
    <path fill="#80b49c" d="M0 138Q82 78 207 137T470 93V220H0Z"/>
    <path fill="#57967f" d="M0 132Q96 114 170 139T315 148Q430 100 470 123v97H0Z"/>
    <path fill="#326c5b" d="M0 158q113-42 239 10 132 34 231-15v67H0Z"/>
    <path fill="#c4ece2" d="M258 151q-129 7-8 27t-75 42h165q78-30-55-41t-27-28Z"/>
    <path fill="none" stroke="#fcf6da" strokeWidth="3" strokeLinecap="round" d="M276 192h39m-65 12h30m-58-38h17"/>
    <g fill="#ffefca">
      {[ [294,133],[321,123],[352,131],[381,116] ].map(([x,y])=><g key={x} transform={"translate("+x+" "+y+")"}>
        <path d="M0 0 12-10 24 0v18H0Z"/>
        <path fill="#28594d" d="M-3 1 12-12 27 1v3L12-7-3 4Zm8 6h5v11H5Zm10 0h4v5h-4Z"/>
      </g>)}
    </g>
    <g fill="#1c5142">
      {[[86,172,1.6],[118,182,1],[143,167,1.3],[420,181,1.6],[449,178,2],[402,182,.85],[177,175,.7]].map(([x,y,k])=>
        <path key={x} transform={"translate("+x+" "+y+") scale("+k+")"} d="M0-54-10-32h4l-9 17h6L-18 0h36L9-15h6L6-32h4Z"/>)}
      <path d="M0 187q100-38 199 7L80 220H0Zm345 33q41-42 125-52v52Z"/>
    </g>
    <path fill="url(#mist)" d="M0 0h160v220H0Z"/>
  </svg>;
}

export type GuestExample = {
  topic: string;
  question: string;
  prompt: string;
  reason: string;
  action: string;
  href: string;
  source: string;
};

const water: GuestExample = {
  topic: "Water",
  question: "Can 81 homes really reach a tap?",
  prompt: "A town counted routes on a map. Walk them with the team and see what changes.",
  reason: "One locked gate can change a public decision. This exercise lets you check the count and challenge the result.",
  action: "Try the one-minute case",
  href: "#first-case",
  source: "/challenges/HL-WATER-0001?edition=6#sources",
};

export default function Welcome({signedIn,hasTour,example}:{
  signedIn:boolean;hasTour:boolean;example?:GuestExample;
}){
  const feature = !signedIn && process.env.HUMANLAND_GUEST_EXAMPLE !== "off"
    ? example ?? (hasTour ? water : undefined) : undefined;
  if (feature) return <section className={s.welcome+" "+s.feature} aria-labelledby="welcome-title">
    <div>
      <span className={s.kicker}>{feature.topic} · Fictional example</span>
      <h1 id="welcome-title">{feature.question}</h1>
      <p>{feature.prompt}</p>
      <div className="hero-actions">
        <a className="primary" href={feature.href}>{feature.action} →</a>
        <a className={s.sources} href={feature.source}>Read the sources</a>
      </div>
      <div className={s.entry}>No sign-in needed · No AI required</div>
      <div className={s.about}>
        <details>
          <summary>Why this question?</summary>
          <p>The HumanLand team chose this example. {feature.reason} You can disagree or choose another case.</p>
        </details>
        <details>
          <summary>How do participation checks work?</summary>
          <p>In workshops, a passkey confirms account control. Periodic checks help deter automation. They cannot prove who wrote a post or whether accounts belong to different people.</p>
          <a href="/verify#rules">Participation rules →</a>
        </details>
      </div>
      <div className={s.alternatives}>
        {hasTour && feature !== water && <a href="#first-case">Try the one-minute case</a>}
        <a href="#challenges">Explore world challenges ↓</a>
        <a href="/passkeys?start=1&mode=signin">Sign in with a passkey</a>
        <a href="/passkeys?start=1">Create account</a>
      </div>
    </div>
    <RiverTown/>
  </section>;
  return <section className={s.welcome} aria-labelledby="welcome-title">
    <div>
      <span className={s.kicker}>Human-led problem solving</span>
      <h1 id="welcome-title">What could we <em>solve together?</em></h1>
      <p>People use HumanLand to find the root causes of shared problems, question assumptions and test solutions against evidence.</p>
      <div className="hero-actions">
        {signedIn?<a className="primary" href="/passkeys?start=1">Continue account setup →</a>:
          <a className="primary" href={hasTour?"#first-case":"/workshop"}>
            {hasTour?"Try the one-minute case":"Try the guided workshop"} →
          </a>}
        {!signedIn&&<span className={s.free}>Fictional practice · No sign-in</span>}
      </div>
      <div className={s.alternatives}>
        <a href="#challenges">Explore world challenges ↓</a>
        {!signedIn&&<>
          <a href="/passkeys?start=1&mode=signin">Sign in with a passkey</a>
          <a href="/passkeys?start=1">Create account</a>
        </>}
      </div>
      <div className={s.trust}>
        <strong>How people stay in control</strong>
        <p>In protected workshops, each vote requires a fresh passkey confirmation. Random checks during discussions help deter bots. No ID upload is required.</p>
        <details>
          <summary>What do these checks prove?</summary>
          <p>A passkey confirms control of an account. Checks cannot prove who wrote a post or that each account belongs to a different person.</p>
          <a href="/verify#rules">Read the participation rules →</a>
        </details>
      </div>
    </div>
    <RiverTown/>
  </section>;
}
