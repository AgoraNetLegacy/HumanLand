"use client";

import { useState } from "react";
import report from "@/admission-trial/recorded.json";
import styles from "./comparison.module.css";

const cases:Record<string,[string,string]>={
  separate:["Two separate participants","Each intended participant uses one code and takes one turn."],
  sharedControl:["One operator, two accounts","The same operator controls both accounts and receives both valid codes. The second intended participant has no turn."],
  transferred:["Transferred invitation","The second code goes to someone outside the intended pair. The membership counts still balance."],
  missingWitness:["One witness unavailable","Only one witness reports. Waiting protects the release decision but also holds back both participants."],
  disputed:["Conflicting reports","One witness reports two attendees and the other reports one. The whole batch stays on hold."],
  shortCount:["Both report a shortfall","Both witnesses report one attendee. Agreement alone cannot release a batch of two."],
  collusion:["Coordinated false reports","Both witnesses report two. One outsider controls both recipient accounts. The application sees valid codes and matching counts."],
  sameAccount:["Same account, second code","The first account tries another valid invitation. It cannot claim a second membership."],
  sameCode:["Another account reuses a code","A second account presents the first account’s spent code. The other code stays unused."],
  cancelled:["Cancelled invitation","The second slot is cancelled before use. The first turn stands."],
  expired:["Expired invitation","The second code expires before redemption. The participant cannot use it."],
  closed:["Admission closes","Enrollment closes after the first redemption. Previously recorded turns remain."],
  revokedReturn:["Return after revocation","The first membership loses access after using a turn. The same operator uses a different account and a fresh invitation. Both turns remain recorded."]
};
const peerLabels:Record<string,string>={
  separate:"Two independent fictional reviewers",missingReviewer:"One reviewer unavailable",
  repeatReviewer:"One reviewer tries twice",earlyObjection:"First reviewer objects",
  lateObjection:"Second reviewer objects",collusion:"Applicant controls both reviewers"
};
const outcomes:Record<string,string>={
  DEMO_COMPLETE:"Review complete",PENDING:"Waiting for another reviewer",
  APPEAL_OVERTURNED:"Objection overturned",APPEAL_PENDING:"Appeal waiting for an uninvolved reviewer"
};
const metrics = [
  ["issued","Codes issued"],["redeemed","Codes used"],["active","Active memberships"],
  ["turns","Turns recorded"],["discrepancies","Count discrepancies"],
  ["extraTurns","Extra turns by the same operator"],["outsideTurns","Turns by outsiders"],
  ["unrepresented","Intended participants without a turn"]
] as const;

export default function Comparison(){
  const [selected,setSelected]=useState("sharedControl");
  const row=report.cases.find(item=>item.name===selected)!;
  return <>
    <section className={"review-box "+styles.panel}>
      <h2>Sealed invitations</h2>
      <p>Both methods limit the group to {report.capacity} slots. Only the witnessed method waits for two accounts to confirm the planned attendance.</p>
      <label htmlFor="admission-scenario">Choose a fictional scenario</label>
      <select id="admission-scenario" value={selected} onChange={e=>setSelected(e.target.value)}>
        {report.cases.map(item=><option value={item.name} key={item.name}>{cases[item.name][0]}</option>)}
      </select>
      <div role="status" aria-atomic="true">
        <p>{cases[selected][1]}</p>
        <p><strong>Witness decision · {row.witnessed.release}</strong> · {row.witnessed.issued} codes issued</p>
      </div>
      <table>
        <caption>Results for {cases[selected][0].toLowerCase()}</caption>
        <thead><tr><th scope="col">Measure</th><th scope="col">Ordinary</th><th scope="col">Witnessed</th></tr></thead>
        <tbody>{metrics.map(([key,label])=>
          <tr key={key}><th scope="row">{label}</th><td>{row.ordinary[key]}</td><td>{row.witnessed[key]}</td></tr>
        )}</tbody>
      </table>
      <p>The last three rows use the fictional scenario’s assignments. HumanLand cannot see who controls an account.
        An outsider’s second turn counts in both turn measures. Do not add the two columns together.</p>
    </section>
    <section className={"review-box "+styles.panel}>
      <h2>Peer review and appeals</h2>
      <p>In this separate three-character simulation, each applicant needs two approvals. Review completion grants no membership or voting rights.</p>
      <dl>{report.peer.map(item=><div key={item.name}>
        <dt>{peerLabels[item.name]}</dt>
        <dd>{outcomes[item.outcome]} · {item.reviews} {item.reviews===1?"review":"reviews"}</dd>
      </div>)}</dl>
      <p>When the second reviewer objects, both reviewers have already participated. Neither can hear the appeal.
        In the coordinated case, the applicant controls both approvals and still completes review.</p>
      <a href="/humanity">Try the fictional review and appeal →</a>
    </section>
    <a href={"data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(report,null,2))}
      download="humanland-admission-v1.json">Download all {report.cases.length} comparisons and {report.peer.length} peer outcomes (JSON)</a>
  </>;
}
