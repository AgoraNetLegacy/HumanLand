type Section = "Explore" | "Circles" | "Inbox" | "Projects" | "Social contracts" | "Membership" | "Profile" | "Contribute" | "World challenges";

export function CommunityUpdate({section}:{section:Section}) {
  return <section className="review-box" role="alert" data-community="restart">
    <h2>Local update needed for {section}</h2>
    <p>The running demo can’t read the database features this page needs. Signing in won’t fix this.</p>
    {section==="Membership" && <p>Membership setup is paused until the enrollment settings can be read.</p>}
    <ol>
      <li>Save any unsent text. In the Terminal running HumanLand, press <kbd>Control + C</kbd>.</li>
      <li>In the HumanLand folder, run <code>npm ci &amp;&amp; npm run demo</code>. Keep your <code>.data</code> folder intact.</li>
      <li>Wait for “HumanLand is ready”, then retry this page.</li>
    </ol>
    {/* A same-document URL preserves the current path and query, even without JavaScript. */}
    <a href="">Retry {section} →</a>
  </section>;
}
