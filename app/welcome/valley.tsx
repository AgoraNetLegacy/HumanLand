// The same river, mountain village and Seed of Life as the Explore illustration.
function Pines({trees,fill}:{trees:number[][];fill:string}){
  return <g fill={fill}>{trees.map(([x,y,h])=>
    <use key={x} href="#pine" transform={`translate(${x} ${y}) scale(${h/100})`}/>
  )}</g>;
}

function Village(){
  const homes=[[1005,425,0.58],[1030,418,0.74],[1064,430,0.62],[1100,412,0.75],[1140,419,0.9],
    [1170,449,1.04],[1120,450,0.83],[1074,451,1.15],[1217,434,0.80],[1250,421,0.66]];
  return <g>
    <path fill="#fff1c6" d="M1180 415v-59h20v59z"/>
    <path fill="#245b50" d="m1175 358 15-29 15 29zM1187 375v-9q3-6 6 0v9z"/>
    {homes.map(([x,y,k],i)=><g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
      <path fill="#fff3ca" d="M0 0v-24l15-16 15 16V0z"/>
      <path fill="#e5c79c" d="M30 0v-24h24V0z"/>
      <path fill={i%3===0?"#ac593a":"#24554a"} d="M-4-23 14-43h27l17 20H29L15-37 2-23z"/>
      <path fill="#254d43" d="M11 0v-14h7V0zm24-17h5v7h-5zm9 0h5v7h-5z"/>
    </g>)}
  </g>;
}

export default function Valley({logo}:{logo:string}){
  return <svg aria-hidden="true" viewBox="0 0 1440 640" fill="none" focusable="false">
    <defs>
      <linearGradient id="air"><stop offset=".32" stopColor="#f5f7ed"/><stop offset=".66" stopColor="#f5f7ed" stopOpacity="0"/></linearGradient>
      <linearGradient id="river" x2="0" y2="1">
        <stop stopColor="#fff1bb"/><stop offset="1" stopColor="#79bdac"/>
      </linearGradient>
      <radialGradient id="light">
        <stop stopColor="#ffe7a6"/><stop offset="1" stopColor="#fff4ce" stopOpacity="0"/>
      </radialGradient>
      <path id="pine" d="M-2 0v-14l-19 4 12-21-9 2 11-22-7 2 10-23-5 3 9-31 10 32-6-4 10 24-7-3 12 23-10-3 13 21-20-4V0z"/>
    </defs>
    <circle fill="url(#light)" cx="1100" cy="237" r="365"/>
    <circle fill="#ffdf92" cx="1100" cy="237" r="107"/>
    <image href={logo} x="1008" y="145" width="184" height="184" opacity=".32"/>
    <g stroke="#ddae59" opacity=".48">
      {[118,132,151].map(r=><circle key={r} cx="1100" cy="237" r={r}/>)}
    </g>
    <path fill="#fffdf1" opacity=".82" d="M733 210q50-6 70-6 36-23 72-4 27-6 62 10zM1183 248q30-11 54-8 28-22 70-9 36-19 88 8l45 9z"/>
    <g stroke="#356456" strokeWidth="2.7" strokeLinecap="round">
      <path d="M818 126q12 1 18 10 5-9 16-12m10 39q10 0 14 8 6-9 14-10m-5-56q8 0 13 6 4-7 12-8m337 68q6 0 11 6 6-6 13-6"/>
    </g>
    <path fill="#b8d5c9" d="m360 451 230-170 110 69 138-119 55 35 58-30 69 44 35-15 78 39 96-55 65 38 146-111v397H360z"/>
    <path fill="#8ebaa9" d="m420 439 216-128 50 32 97-59 33 11 81-85 75 83 36 15 38 42 119-56 50 26 102-91 29 17 94-57v344H420z"/>
    <path fill="#eff5e5" d="m843 267 54-57 62 69-42-29 7 12-27-21-13 15-6-6zM1262 278l55-49 29 17 22-13-25 25-25-12-26 26 2-13z"/>
    <path fill="#6b9f90" d="M475 430q164-72 237-65l95-42 86 20 48-12 130 54 130-29 81-47 72-8 86-42v246H475z"/>
    <path fill="#568e7f" d="M310 428Q615 379 748 341q98-24 222 43l130 32 340-39v151H310Z"/>
    <path fill="#a8c99e" d="M663 424q198-29 293-24 305-9 484-78v202H663Z"/>
    <path fill="#3c7866" d="M630 412q138-82 338-9l-65 19-238 55zm420-11q259-21 390-122v145z"/>
    <Pines fill="#3c7866" trees={Array.from({length:45},(_,i)=>[1068+i*9,402-i*1.14-i*i*.027,15+(i*29)%35])}/>
    <Pines fill="#377362" trees={[[1023,421,48],[1060,429,78],[1088,410,53],[1169,421,75],[1221,426,86],[1246,433,134],[1267,432,87],[1293,435,145]]}/>
    <Village/>
    <path fill="#82aa73" d="M762 430q164-18 284-4t242 28l152 66v37H565z"/>
    <path fill="#e7c975" d="M951 437q89-19 270 35l-62-3q-93-35-208-32Z"/>
    <path fill="#27624f" d="M0 475q219-58 482-6 175-15 292-61 85-34 191 23-139 10-180 50L0 618z"/>
    <Pines fill="#27624f" trees={Array.from({length:35},(_,i)=>[662+i*8,453-Math.sin(i/14)*50,15+(i*23)%40])}/>
    <path fill="#528665" d="M0 480q274-60 511-13t358-21q134 33 238 3 224 35 333 10v181H0z"/>
    <path fill="url(#river)" d="M1011 398q-160 17-24 36 232 30 21 63Q794 524 1225 640H662q-113-116 263-155 207-18 47-43-151-24 39-44Z"/>
    <path stroke="#fff0bc" strokeLinecap="round" strokeWidth="3" d="M956 419h23m-7 5h16m36 34h33m-21 8h20m-230 52h76m-8 13h44m-234 40h115m45 21h73m-157 14h47"/>
    <path fill="#215b4b" d="M978 516q201-82 310-95l152-86v305h-171q-181-80-291-124Z"/>
    <path fill="#f5f7ed" opacity=".17" d="M1154 459q-132 22-176 57l79-13z"/>
    <path fill="url(#air)" d="M0 0h1440v537H0Z"/>
    <path fill="#95b590" d="M0 472q142-19 318 25t425-19l89 24q-158 12-188 138H0Z"/>
    <path fill="#437e64" d="M0 470q139 30 264 68t420 2l71 5q-113 17-110 95H0Z"/>
    <Pines fill="#437e64" trees={[[51,515,113],[87,509,83],[112,536,101],[153,534,66],[182,544,75],[202,552,61],[567,569,64],[597,566,47],[625,559,60]]}/>
    <path fill="#195344" d="M0 492q288 153 509 82t289-7q-124 4-172 73H0Z"/>
    <Pines fill="#195344" trees={[[2,541,235],[56,573,159],[109,576,141],[135,585,86],[167,596,90],[461,614,84],[514,601,128],[547,615,89],[647,577,146],[690,554,106],[721,562,72]]}/>
    <path fill="#103f36" d="M0 522q177 116 383 84t264 34H0ZM1018 640q130-89 222-111 81-21 200-141v252z"/>
    <Pines fill="#103f36" trees={[[15,620,204],[92,614,112],[205,625,83],[286,640,66],[330,642,45],[425,630,83],[470,635,80],[1241,555,106],[1282,539,165],[1339,514,267],[1391,473,169],[1436,486,315]]}/>
    <path fill="#0b342e" d="M1160 640q110-39 280-173v173Z"/>
    <Pines fill="#0b342e" trees={[[1330,615,172],[1376,604,144],[1420,589,296]]}/>
  </svg>;
}
