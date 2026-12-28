/* ---------- Settings: play speed, skip night hours, night shading on the time bar, scoring version ---------- */
const SPEEDS=[["Slow",1500],["Normal",900],["Fast",450],["Faster",200]];
const SET=(()=>{const d={speed:1,skip:false,shade:true};try{const j=JSON.parse(localStorage.getItem("swellchart.set")||"null");if(j&&typeof j==="object")Object.assign(d,j)}catch(e){}return d})();
const setSave=()=>{try{localStorage.setItem("swellchart.set",JSON.stringify(SET))}catch(e){}};
const playMs=()=>SPEEDS[clamp(SET.speed|0,0,SPEEDS.length-1)][1];
/* Night for the time bar and chart shading, per forecast hour. Day runs from sunrise rounded down to the hour through sunset rounded up
   (6:56 AM to 4:52 PM is lit from 6 AM through 5 PM). Several places together use the widest daylight. Scores and best windows keep the
   forecast's own day flag. Same rule as nightFlags in the iPhone app. */
function nightHours(wxs){const lit={},T=DATA.times,at=t=>[+t.slice(11,13),+t.slice(14,16)];
  for(const w of wxs){const q=w.sun;if(!q||!q.d||!q.r||!q.s)continue;q.d.forEach((d,k)=>{if(!q.r[k]||!q.s[k])return;const[a]=at(q.r[k]),[h,m]=at(q.s[k]),b=h+(m>0?1:0);if(!(a<=b))return;
    const r=lit[d];lit[d]=r?[Math.min(r[0],a),Math.max(r[1],b)]:[a,b]})}
  const f=wxs.find(w=>w.day);if(!f&&!Object.keys(lit).length)return null;
  return T.map((t,i)=>{const r=lit[t.slice(0,10)],h=+t.slice(11,13);return r?h<r[0]||h>r[1]:!!f&&f.day[i]===0})}
const NIGHTS=new WeakMap();
const nightOf=s=>{if(!s.wx)return[];let v=NIGHTS.get(s.wx);if(!v||v.t!==DATA.times){v={t:DATA.times,n:nightHours([s.wx])||[]};NIGHTS.set(s.wx,v)}return v.n};
/* The open spot's own hours on its page; the whole coast's everywhere else. */
let COAST=null;
const refNight=()=>{if(!DATA)return null;const s=S.sel!=null?DATA.spots[S.sel]:null;if(s&&s.wx&&nightOf(s).length)return nightOf(s);
  if(!COAST||COAST.d!==DATA)COAST={d:DATA,n:nightHours([...new Set(DATA.spots.filter(x=>x.ok&&x.wx).map(x=>x.wx))])};return COAST.n};
function playStep(){const n=DATA.times.length,rd=refNight();let i=TI>=n-1?NOWI:TI+1;
  if(SET.skip&&rd){let g=0;while(rd[i]&&g++<n){i++;if(i>=n)i=NOWI}}
  setTime(i,true)}
/* Time bar: lighter where it is daylight, darker at night, with clean edges. Stops are placed with the slider thumb's inset so they line up with the thumb. */
function shadeBar(){const el=$("t");if(!el)return;const rd=refNight();
  if(!SET.shade||!rd){el.style.removeProperty("--trk");return}
  const n=DATA.times.length,D="color-mix(in srgb,var(--ink) 52%,transparent)",N="color-mix(in srgb,var(--ink) 10%,transparent)",px=f=>`calc(9px + (100% - 18px) * ${(f/(n-1)).toFixed(5)})`;
  const st=[];let i=0;while(i<n){const night=!!rd[i];let j=i;while(j<n&&!!rd[j]===night)j++;const a=i===0?0:i-0.5,b=j>=n?n-1:j-0.5,c=night?N:D;
    st.push(`${c} ${i===0?"0":px(a)}`,`${c} ${j>=n?"100%":px(b)}`);i=j}
  el.style.setProperty("--trk",`linear-gradient(90deg,${st.join(",")})`)}
function setOpen(){let el=document.getElementById("set");if(!el){el=document.createElement("div");el.id="set";document.body.appendChild(el);el.onclick=e=>{if(e.target===el)setClose()}}
  const seg=(k,list,cur)=>`<div class="seg2" role="group">${list.map(([n,v])=>`<button data-sk="${k}" data-sv="${v}" aria-pressed="${String(cur)===String(v)}">${n}</button>`).join("")}</div>`;
  el.hidden=false;el.innerHTML=`<div class="setc" role="dialog" aria-label="Settings"><div class="seth"><b>Settings</b><button id="setx">Done</button></div>
   <div class="setr"><span>Play speed<small>How fast the time bar plays</small></span>${seg("speed",SPEEDS.map(([n],i)=>[n,i]),SET.speed)}</div>
   <div class="setr"><span>Skip night hours<small>Playing jumps from sunset to sunrise</small></span><button class="sw" data-sw="skip" aria-pressed="${SET.skip}" aria-label="Skip night hours"><i></i></button></div>
   <div class="setr"><span>Night shading on the time bar<small>Darker at night, lighter in daylight</small></span><button class="sw" data-sw="shade" aria-pressed="${SET.shade}" aria-label="Night shading on the time bar"><i></i></button></div>
   <div class="setr"><span>Scoring version<small>Original is the default; Current is the lighter tune</small></span>${seg("model",[["Original","original"],["Current","current"]],CUR?"current":"original")}</div>
   <div class="setr"><span>Local Spots<small>Seal Beach: adds North of Pier, South of Pier and Cloudbreak</small></span><button class="sw" data-sw="local" aria-pressed="${LOCAL_ON}" aria-label="Local Spots"><i></i></button></div></div>`;
  el.querySelector("#setx").onclick=setClose;
  el.querySelectorAll("[data-sw]").forEach(b=>b.onclick=()=>{const k=b.dataset.sw;if(k==="local"){try{localStorage.setItem("swellchart.local",LOCAL_ON?"0":"1")}catch(e){}location.reload();return}SET[k]=!SET[k];b.setAttribute("aria-pressed",SET[k]);setSave();if(k==="shade")shadeBar()});
  el.querySelectorAll("[data-sk]").forEach(b=>b.onclick=()=>{const k=b.dataset.sk,v=b.dataset.sv;
    if(k==="model"){try{localStorage.setItem("swellchart.model2",v)}catch(e){}location.reload();return}
    SET.speed=+v;setSave();b.parentNode.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));if(playT){clearInterval(playT);playT=setInterval(playStep,playMs())}})}
function setClose(){const el=document.getElementById("set");if(el)el.hidden=true}
document.getElementById("gear").onclick=setOpen;
