import {ValueBrowser} from "@/app/components/value-browser";
import Categories from "./categories";
import {Topics} from "../investigations/topics";
import {readerAccount} from "../components/reader-account";
import {notFound} from "next/navigation";
import {demoEnabled} from "@/lib/demo";
import {publishedLibrary} from "@/lib/issues/archive";
import {db} from "@/lib/db";
import {ArchiveNotice,archiveFailure} from "./notice";
import {indexIssue} from "@/lib/issues/search";
import {WorkspaceFrame} from "../components/navigation";
import {sampleCard} from "@/lib/investigations/housing";
import Directory from "./directory";
import s from "./library.module.css";

export const dynamic="force-dynamic";
export const metadata={title:"World challenges · HumanLand"};

export default async function Page(){
  if(!demoEnabled())notFound();
  const library=await publishedLibrary(db).catch(archiveFailure);
  if(library==="restart")return <ArchiveNotice update/>;
  if(!library)return <ArchiveNotice/>;
  return <WorkspaceFrame account={await readerAccount()} active="challenges" title="WORLD CHALLENGES">
    <main data-archive="ready" className={"content product-content "+s.main}>
      <a href="/">← Explore</a>
      <h1>World challenges</h1>
      <ValueBrowser surface="challenges">
      <div id="topics">
        <Categories/>
        <Topics full/>
      </div>
      <Directory items={library.map(indexIssue)} example={sampleCard()} full/>
      </ValueBrowser>
      <section className={s.guide}>
        <small>How to read a case</small>
        <h2>Where did the conclusion change?</h2>
        <p>Start with the experiment. Check what the source actually measured, read the disagreement and compare earlier editions. Each case ends with a question you can bring into your own workshop.</p>
        <p>These examples contain invented places, dates and observations for local practice. They do not represent member activity or verified findings.</p>
      </section>
    </main>
  </WorkspaceFrame>;
}
