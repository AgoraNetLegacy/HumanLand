// Keep the server's question and option separate, including on narrow screens.
// No poll text is interpreted as markup or sent to an external provider.
export function reviewVote({question,choice}:{question:string;choice:string}){
 return new Promise<boolean>(resolve=>{
  const dialog=document.createElement("dialog");
  dialog.style.width="min(28rem, 94vw)";
  dialog.style.overflowWrap="anywhere";
  dialog.setAttribute("aria-labelledby","vote-heading");
  dialog.setAttribute("aria-describedby","vote-question vote-choice vote-effect");
  function line(tag:string,id:string,text:string){
   const el=document.createElement(tag);
   el.id=id;
   el.textContent=text;
   dialog.append(el);
   return el;
  }
  line("h2","vote-heading","Review your vote");
  line("p","vote-question",question);
  line("strong","vote-choice","Your choice: "+choice);
  line("p","vote-effect","Approving the passkey prompt will cast this vote immediately. You cannot change it afterward.");
  const cancel=line("button","vote-cancel","Change answer");
  const confirm=line("button","vote-confirm","Confirm and cast with passkey");
  confirm.className="primary";
  function finish(approved:boolean){
   dialog.close();
   dialog.remove();
   resolve(approved);
  }
  cancel.onclick=()=>finish(false);
  confirm.onclick=()=>finish(true);
  dialog.oncancel=e=>{e.preventDefault();finish(false)};
  document.body.append(dialog);
  dialog.showModal();
 });
}
