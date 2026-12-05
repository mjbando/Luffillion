"use client";

// Original, layered SVG pixel scenery. No external images or game assets.
const palettes = [
  ['#102942','#407a91','#ffcc83','#4b888d','#23445b','#d6ab76','#a9594d'],
  ['#47364d','#d28d65','#ffd994','#c9a06d','#765b61','#eed49b','#9f6454'],
  ['#224b78','#8cc9da','#fff1b4','#accdda','#688aaa','#f5e6bc','#bc9954'],
  ['#153e5b','#62a6b4','#ffd79b','#6f9da8','#386782','#e6d2ae','#af745f'],
  ['#17132f','#5f4775','#e8c7a8','#54465f','#302b4c','#a69eac','#634c6a'],
  ['#16283e','#668a9f','#ffc7a4','#728a91','#3e596c','#d5d6c7','#7d9297'],
  ['#0a334a','#217b8a','#a5efdb','#306c78','#194556','#9cd2c6','#689ea9'],
  ['#49374e','#d09074','#ffe1a9','#bc8d85','#755567','#f1caa1','#d77866'],
  ['#493451','#bc87a8','#ffe7b8','#c08ca6','#875a79','#f7c9d2','#c97392'],
  ['#292d48','#b88776','#ffd48d','#827381','#4e4b68','#e0c69b','#b65c60'],
] as const;

function Building({x,y,w,h,wall,roof}:{x:number;y:number;w:number;h:number;wall:string;roof:string}) {
  const columns=Math.max(2,Math.floor(w/40)),rows=Math.max(1,Math.floor((h-40)/46));
  return <g>
    <path d={`M${x-8} ${y}h${w+16}v${h}h-${w+16}z`} fill="#13283a"/>
    <path d={`M${x} ${y+7}h${w}v${h-7}h-${w}z`} fill={wall}/>
    <path d={`M${x-18} ${y+2}l${w/2+18} -${Math.min(55,w/3)} ${w/2+18} ${Math.min(55,w/3)}z`} fill={roof} stroke="#273140" strokeWidth="5"/>
    <path d={`M${x+8} ${y+14}h${w-16}v5h-${w-16}z`} fill="#fbe1b1" opacity=".6"/>
    {Array.from({length:rows},(_,r)=>Array.from({length:columns},(_,c)=><g key={`${r}-${c}`}>
      <rect x={x+14+c*(w-25)/columns} y={y+29+r*46} width="20" height="26" fill="#385765"/>
      <rect x={x+17+c*(w-25)/columns} y={y+32+r*46} width="14" height="19" fill="#f6ce8b"/>
      <path d={`M${x+24+c*(w-25)/columns} ${y+32+r*46}v19m-7-10h14`} stroke="#b07b62" strokeWidth="2"/>
    </g>))}
    <rect x={x+w/2-12} y={y+h-36} width="24" height="36" fill="#56414a"/>
  </g>;
}

export default function AdventureBackdrop({saga}:{saga:number}) {
  const [skyTop,skyBottom,sun,mountain,far,wall,roof]=palettes[Math.max(0,Math.min(9,saga-1))];
  const pagoda=saga===10, undersea=saga===7, haunted=saga===5, sky=saga===3, desert=saga===2;
  return <svg className="adv-cinematic-landscape" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" aria-hidden="true">
    <defs>
      <linearGradient id="adv-scene-sky" x2="0" y2="1"><stop stopColor={skyTop}/><stop offset="1" stopColor={skyBottom}/></linearGradient>
      <linearGradient id="adv-scene-sea" x2="0" y2="1"><stop stopColor="#34788a"/><stop offset="1" stopColor="#092536"/></linearGradient>
      <radialGradient id="adv-scene-light"><stop stopColor={sun} stopOpacity=".65"/><stop offset="1" stopColor={sun} stopOpacity="0"/></radialGradient>
    </defs>
    <path fill="url(#adv-scene-sky)" d="M0 0h1600v900H0z"/><circle cx="1240" cy="190" r="300" fill="url(#adv-scene-light)"/><circle cx="1240" cy="190" r="106" fill={sun} opacity=".8"/><path d="M1115 176h250v8h-250zm16 30h218v8h-218zm28 25h162v8h-162z" fill={skyBottom} opacity=".38"/>
    <g className="adv-scene-clouds" fill="#eaf5eb" opacity=".38"><path d="M30 190h270v22H5v-12h25v-10zm40-20h90v20H70zm45-20h100v20H115zm75 20h75v20h-75z"/><path d="M870 105h240v17H850v-9h20zm40-16h75v16h-75zm42-14h90v14h-90z"/><path d="M1290 335h260v18h-275v-10h15zm40-17h75v17h-75zm46-14h100v14h-100z"/></g>
    <path d="M0 500L160 373l82 62 164-169 166 198 104-82 122 98 170-207 158 176 95-75 125 103 166-150 188 169v152H0z" fill={far}/>
    <path d="M0 557l127-100 74 34 120-112 146 155 133-64 110 71 156-137 106 119 161-98 122 116 114-72 131 88v105H0z" fill={mountain}/>
    <path d="M0 560h1600v210H0z" fill="url(#adv-scene-sea)"/>
    <g opacity=".35" fill="#d0f2dc" className="adv-scene-water">{Array.from({length:26},(_,i)=><rect key={i} x={(i*191)%1600} y={575+(i%6)*27} width={46+(i%4)*25} height="4"/>)}</g>
    <path d="M0 630h1600v86H0z" fill={far}/><path d="M0 624h1600v12H0z" fill={wall} opacity=".55"/>
    {haunted ? <g><path d="M165 637V411h35v-88h110v88h40v226zm190 0V454h42v-90h97v90h30v183zM1150 637V431h36V320h94v111h36v206z" fill="#262638"/><path d="M150 410l105-116 110 116zm227-45l68-85 75 85zm790-44l69-91 71 91z" fill="#503c5c"/><g fill="#ffd985"><path d="M230 447h16v33h-16zm58 0h16v33h-16zm125 40h16v33h-16zm49 0h16v33h-16zm745-38h16v33h-16zm40 0h16v33h-16z"/></g><path d="M0 566c250-30 340 34 600 0s480 30 1000-5v34H0z" fill="#d1bfe0" opacity=".18"/></g>
    : pagoda ? <g><path d="M1110 635V408h250v227z" fill="#e1c397"/><path d="M1080 408h310l-33-35h-244zm20-59h270l-30-33h-210zm35-60h200l-26-30h-148z" fill="#8e4c54" stroke="#463447" strokeWidth="7"/><path d="M1155 319h160v30h-160zm-20 56h200v33h-200z" fill="#e4cbaa"/><path d="M170 629V446h28v183zm155 0V446h28v183zm-182-197h237v23H143zm20-50h197v19H163z" fill="#b94746" stroke="#693e42" strokeWidth="7"/><path d="M174 401h14v31h-14zm165 0h14v31h-14z" fill="#b94746"/></g>
    : <g><Building x={52} y={490} w={148} h={148} wall={wall} roof={roof}/><Building x={205} y={450} w={155} h={188} wall={wall} roof={roof}/><Building x={365} y={520} w={117} h={118} wall={wall} roof={roof}/><Building x={1120} y={511} w={120} h={127} wall={wall} roof={roof}/><Building x={1245} y={451} w={152} h={187} wall={wall} roof={roof}/><Building x={1400} y={488} w={148} h={150} wall={wall} roof={roof}/></g>}
    {/* Landmark framing is inspired by the current saga, not a scaled map icon. */}
    {saga===1 && <g><path d="M682 631V438h26v193zm206 0V438h26v193zM656 414h284v27H656zm23-18h238v18H679z" fill="#5d4540" stroke="#273740" strokeWidth="7"/><path d="M795 441v94" stroke="#e4d0a2" strokeWidth="7"/><path d="M770 534h50v9h-50z" fill="#c1a376"/><path d="M1315 452V298h65v154z" fill="#c5b59d" stroke="#344956" strokeWidth="6"/><path d="M1303 300l44-63 46 63z" fill="#aa655c"/><path d="M1335 326h25v28h-25z" fill="#eddbab"/></g>}
    {desert&&<g><path d="M632 630V466h336v164z" fill="#d2b484"/><path d="M610 466h380v-20H610zm85-20V382q105-93 210 0v64z" fill="#edd6a4"/><path d="M796 335v-28m-11 3h22" stroke="#e5ca8c" strokeWidth="6"/><path d="M751 630v-91q49-61 98 0v91z" fill="#896451"/></g>}
    {sky&&<g><path d="M605 630V435h390v195z" fill="#ead399"/><path d="M585 435h430v-20H585zm53-20v-50h324v50z" fill="#ffe8a5"/><path d="M705 365v-60h190v60z" fill="#dcb765"/><path d="M0 602h1600v20H0z" fill="#f1f6e9" opacity=".7"/></g>}
    {undersea&&<g fill="none" stroke="#b9ffec" strokeWidth="5" opacity=".55"><circle cx="200" cy="180" r="26"/><circle cx="300" cy="304" r="16"/><circle cx="1320" cy="300" r="38"/><circle cx="1160" cy="105" r="19"/><circle cx="650" cy="180" r="12"/></g>}
    {/* The narrow-screen crop gets its own nearby waterfront buildings. */}
    <g className="adv-scene-mobile-city">
      <circle cx="972" cy="175" r="65" fill={sun} opacity=".72"/>
      <Building x={575} y={513} w={95} h={125} wall={wall} roof={roof}/>
      <Building x={670} y={546} w={66} h={92} wall={wall} roof={roof}/>
      <Building x={862} y={546} w={66} h={92} wall={wall} roof={roof}/>
      <Building x={928} y={503} w={95} h={135} wall={wall} roof={roof}/>
    </g>
    <g className="adv-scene-ship"><path d="M70 638h230l-29 36H108z" fill="#3b3033"/><path d="M87 640h198l-20 20H107z" fill="#b87246"/><path d="M189 473h8v165h-8z" fill="#5a4234"/><path d="M184 486v120H116zm18 11v105h70z" fill="#fff0c9" stroke="#b79c7b" strokeWidth="4"/><path d="M196 470h53v15h-53z" fill="#c95a4c"/><path d="M209 473h8v8h-8z" fill="#f9e4ae"/></g>
    <g fill="#345a48"><path d="M1480 634v-106h13v106z" fill="#785244"/><path d="M1484 530h-75v-13h30v-14h47v-14h13v14h47v14h31v13h-77v13h-16z"/><path d="M1484 506h20v9h-20z" fill="#81b677"/></g>
    <path d="M0 690h1600v210H0z" fill="#473c37"/><path d="M0 690h1600v16H0z" fill="#d5ae79"/><path d="M0 706h1600v20H0z" fill="#856147"/><path d="M0 729h1600v9H0zm0 84h1600v9H0zm0 73h1600v8H0z" fill="#302d31"/>
    <g stroke="#292b2c" strokeWidth="4" opacity=".7">{Array.from({length:15},(_,i)=><path key={i} d={`M${i*120+20} 738v75m60 9v64`}/>)}</g>
    <path d="M0 740h1600v8H0z" fill="#d0a572" opacity=".3"/><path d="M0 685h1600v5H0z" fill="#fbe4ad" opacity=".8"/>
  </svg>;
}
