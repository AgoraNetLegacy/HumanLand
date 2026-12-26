export function Night(){
  return <svg viewBox="0 0 400 205" aria-hidden="true" fill="none">
    <circle cx="306" cy="52" r="36" fill="#fff2c8"/>
    <path d="M20 151 69 88l36 20 43-65 66 69 47-24 47 22 43-37 49 36v66H20Z" fill="#3b6471"/>
    <path d="m117 90 31-47 29 31-25-10-7 10-7-4Z" fill="#87afa7"/>
    <path d="M0 165 99 113l53 13 60-54 57 38 42-21 89 26v53H0Z" fill="#224752"/>
    {[38,81,224,260,325,372].map((x,i)=><g key={x} transform={"translate("+x+" "+(91+i%3*12)+")"}>
      <path d="M0 0h29v70H0Z" fill="#112f3b"/>
      <path d="M6 9h4m5 0h6M6 19h4m5 10h6" stroke="#ffdc97" strokeWidth="5"/>
    </g>)}
    <path d="M0 159h400v35H0Z" fill="#102b37"/>
    <path d="M10 181h380" stroke="#82a79e" strokeWidth="2" strokeDasharray="18 12"/>
    <path d="M308 164V89h25" stroke="#bcdad1" strokeWidth="4" strokeLinejoin="round"/>
    <path d="m319 91-31 68h85l-41-68Z" fill="#fff1af" opacity=".12"/>
    <path d="M319 90h14" stroke="#fff4be" strokeWidth="4"/>
    <path d="M300 164H97v-52q0-11 11-11h168q14 0 17 15l7 29Z" fill="#97debf"/>
    <path d="M97 149h202v11H97Z" fill="#419e88"/>
    <path d="m298 139 73 20h-73Z" fill="#ffe5a8" opacity=".32"/>
    {[106,137,168,199].map(x=><rect key={x} x={x} y="111" width="26" height="22" rx="3" fill="#1d4551"/>)}
    <path d="M235 164v-53h26v53m7-53h14l9 24h-23Z" fill="#143541"/>
    <path d="M248 115v47" stroke="#619c99" strokeWidth="2"/>
    <path d="M109 130h20m45 0h17" stroke="#f5cd84" strokeWidth="4"/>
    <path d="M294 144h6" stroke="#ffe49e" strokeWidth="7"/>
    {[132,272].map(x=><g key={x}><circle cx={x} cy="162" r="12" fill="#0a2230"/><circle cx={x} cy="162" r="5" fill="#bacdc2"/></g>)}
    <path d="M60 44h6m-3-3v6m173-16h6m-3-3v6m134 20h5m-2-3v6" stroke="#bde5d9" strokeWidth="2"/>
  </svg>;
}
