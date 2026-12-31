const studies=[
  {
    title:"Customer support · Faster resolutions",
    finding:"During a staggered rollout to 5,172 support agents, access to an AI assistant increased issues resolved per hour by 15% on average. Gains varied across workers.",
    question:"Try 15% here. Would checking a repair take as much time as checking a reply?",
    source:"Brynjolfsson, Li & Raymond · Generative AI at Work",
    url:"https://arxiv.org/abs/2304.11771"
  },
  {
    title:"Software · A slowdown",
    finding:"Researchers randomly allowed or withheld early 2025 AI tools across 246 tasks. Sixteen experienced developers took 19% longer with the tools in familiar codebases.",
    question:"Longer task time differs from lower output per hour. For the same work, 19% more time means roughly 16% less output per hour. Try −16%. Would newer tools change the result?",
    source:"Becker et al. · METR study (PDF)",
    url:"https://metr.org/Early_2025_AI_Experienced_OS_Devs_Study-paper.pdf"
  },
  {
    title:"Shorter weeks · Well-being",
    finding:"In a four-day week study with pay protected, 2,896 employees at 141 organizations reported improvements in burnout and job satisfaction. Twelve comparison companies did not show the same pattern.",
    question:"The study tested a work schedule. It leaves open whether AI can finance a shorter week in this shop.",
    source:"Fan et al. · Nature Human Behaviour (2025)",
    url:"https://www.nature.com/articles/s41562-025-02259-6"
  }
];
const theories=[
  {
    title:"Which tasks disappear, and which emerge?",
    finding:"Automation can displace workers. New tasks can also increase demand for human skills. Compare cutting jobs with assigning staff to inspections, training or urgent repairs.",
    question:"Which new tasks would customers value enough to pay for?",
    source:"Acemoglu & Restrepo · Automation and New Tasks (2019)",
    url:"https://www.nber.org/papers/w25684"
  },
  {
    title:"Do wages or profits drive demand?",
    finding:"In a wage-led economy, higher pay can stimulate spending enough to lift output. In a profit-led economy, investment or export responses can outweigh that effect. A single shop cannot settle this debate.",
    question:"Try fewer jobs, then reduce orders. How much local spending would have to disappear to erase the savings?",
    source:"Onaran & Galanis · Is aggregate demand wage-led or profit-led? (ILO)",
    url:"https://www.ilo.org/publications/aggregate-demand-wage-led-or-profit-led-national-and-global-effects"
  }
];

export function Research(){
  return <details id="research" style={{scrollMarginTop:130}}>
    <summary>Evidence · 3 workplace studies &amp; competing theories</summary>
    <p>These studies concern different jobs and interventions. The shop and its 25% starting gain are fictional. Source links open outside the demo in a new tab.</p>
    {[studies,theories].map((group,i)=><section key={i}>
      <h3>{i?"Competing economic explanations":"What happened at work?"}</h3>
      {group.map(item=><article key={item.url}>
        <strong>{item.title}</strong><p>{item.finding}</p>
        <a target="_blank" rel="noopener noreferrer" href={item.url}>{item.source} ↗</a>
        <p><em>{item.question}</em></p>
      </article>)}
    </section>)}
    <h3>A proposed eight-week trial</h3>
    <p>Record a baseline and compare teams handling similar repairs. Stagger shorter shifts at full pay. Ask workers privately about unpaid time, stress and fatigue. Track repeat repairs, waiting times, sales and all costs. Pause if safety, quality or unpaid time worsens. Review the results and objections together at week eight.</p>
  </details>;
}
