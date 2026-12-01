"use strict";
/* ink */
/* Beautiful handwriting: live smoothing + optional Claude-powered rewrite (English and Chinese) */
function smoothPts(P){if(P.length<6)return P;const R=[P[0]];for(let i=1;i<P.length-1;i++){const l=R[R.length-1];if(Math.hypot(P[i][0]-l[0],P[i][1]-l[1])>=1.5)R.push(P[i])}R.push(P[P.length-1]);const n=R.length;if(n<7)return P;
 const fx=new Array(n).fill(false);fx[0]=fx[n-1]=true;
 for(let i=3;i<n-3;i++){const a=R[i-3],b=R[i],c=R[i+3],x1=b[0]-a[0],y1=b[1]-a[1],x2=c[0]-b[0],y2=c[1]-b[1],m=Math.hypot(x1,y1)*Math.hypot(x2,y2);if(m>0&&(x1*x2+y1*y2)/m<.5)fx[i]=true}
 let X=R.map(q=>q[0]),Y=R.map(q=>q[1]),Z=R.map(q=>q[2]);
 for(let k=0;k<4;k++){const X2=X.slice(),Y2=Y.slice(),Z2=Z.slice();for(let i=1;i<n-1;i++){Z2[i]=(Z[i-1]+2*Z[i]+Z[i+1])/4;if(fx[i])continue;X2[i]=(X[i-1]+2*X[i]+X[i+1])/4;Y2[i]=(Y[i-1]+2*Y[i]+Y[i+1])/4}X=X2;Y=Y2;Z=Z2}
 return R.map((q,i)=>[X[i],Y[i],Z[i],q[3],q[4],q[5]])}
let BZ=false;
/* Fast handwriting service: sends stroke coordinates (not images) to Google's handwriting recognizer; opt-in */
async function gRecognize(ss){const L=S.inp.lang||"auto",info=ss.map(s=>({s,b:sbox([s])}));info.forEach(i=>i.cy=(i.b[1]+i.b[3])/2);
 const lines=[];for(const it of info.slice().sort((p,q)=>p.cy-q.cy)){const ln=lines[lines.length-1];if(ln){const h=ln.y2-ln.y1,c=(ln.y1+ln.y2)/2;if(it.cy-c<=Math.max(.6*h,26)){ln.items.push(it);ln.y1=Math.min(ln.y1,it.b[1]);ln.y2=Math.max(ln.y2,it.b[3]);continue}}lines.push({items:[it],y1:it.b[1],y2:it.b[3]})}
 const itc={en:"en",zh_CN:"zh",zh_TW:"zh-hant"};
 const ask=async(items,lang)=>{const t0=items[0].s.pts[0][3]||0,x1=Math.min(...items.map(i=>i.b[0])),y1=Math.min(...items.map(i=>i.b[1])),x2=Math.max(...items.map(i=>i.b[2])),y2=Math.max(...items.map(i=>i.b[3]));
  const ink=items.map(({s})=>{const xs=[],ys=[],ts=[];s.pts.forEach((q,k)=>{xs.push(Math.round(q[0]-x1));ys.push(Math.round(q[1]-y1));ts.push(Math.max(0,Math.round((q[3]||k*8)-t0)))});return[xs,ys,ts]});
  const body=JSON.stringify({options:"enable_pre_space",requests:[{writing_guide:{writing_area_width:Math.max(50,Math.round(x2-x1)),writing_area_height:Math.max(50,Math.round(y2-y1))},pre_context:"",max_num_results:1,max_completions:0,language:lang,ink}]});
  const eps=[[`https://inputtools.google.com/request?itc=${itc[lang]}-t-i0-handwrit&app=demopage`,"application/json"],["https://www.google.com/inputtools/request?ime=handwriting&app=mobilesearch&cs=1&oe=UTF-8","text/plain"]];let err="network";
  for(const [u,ct] of eps){try{const r=await fetch(u,{method:"POST",headers:{"Content-Type":ct},body});if(!r.ok){err="HTTP "+r.status;continue}const j=await r.json();if(j[0]!=="SUCCESS"){err="service said "+j[0];continue}return String((j[1]&&j[1][0]&&j[1][0][1]&&j[1][0][1][0])||"").trim()}catch(e){err=e&&e.name==="TypeError"?"blocked by the browser or offline":String(e&&e.message||e)}}
  throw new Error(err)};
 const pick=async items=>{if(L==="en")return ask(items,"en");if(L==="zh")return ask(items,"zh_CN");if(L==="zht")return ask(items,"zh_TW");
  let e1=null,e2=null;const [a,b]=await Promise.all([ask(items,"en").catch(e=>{e1=e;return""}),ask(items,"zh_CN").catch(e=>{e2=e;return""})]);if(e1&&e2)throw e1;const cj=(b.match(/[\u3400-\u9fff]/g)||[]).length,tot=b.replace(/\s/g,"").length||1;return cj/tot>=.6?b:(a||b)};
 const out=await Promise.all(lines.map(ln=>{ln.items.sort((p,q)=>ss.indexOf(p.s)-ss.indexOf(q.s));return pick(ln.items)}));return out.filter(Boolean).join("\n")}

function autoTextRow(){const r=el(`<label style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;font-size:14px"><span>Live handwriting to text</span><input type="checkbox" ${S.inp.live?"checked":""} style="width:auto"></label>`);$("input",r).onchange=async e=>{const want=e.target.checked;if(want!==!!S.inp.live)await toggleAutoText();e.target.checked=!!S.inp.live};return r}
function consentDlg(msg,ok){const d=el(`<dialog style="width:min(420px,94vw)"><h2 style="margin:0 0 8px;font-size:18px">Auto handwriting to text</h2><p class="dm" style="margin:0 0 12px"></p><div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" data-k="n">Not now</button><button type="button" class="pri" data-k="y">Use fast service</button></div></dialog>`);$("p",d).textContent=msg;d.onclick=e=>{const k=e.target.dataset&&e.target.dataset.k;if(k==="n")d.close();if(k==="y"){d.close();ok()}};d.onclose=()=>d.remove();document.body.append(d);d.showModal()}
const saveInp=()=>{try{localStorage.setItem("inkpad-inp",JSON.stringify(S.inp))}catch(e){}};
const LV={q:[],t:0,t2:0,pg:null,txt:"",ss:[],ver:0};
function liveHide(){clearTimeout(LV.t);clearTimeout(LV.t2);const b=$("#lvbar");if(b)b.remove()}
function liveCancel(){LV.q=[];LV.ss=[];LV.txt="";LV.ver++;liveHide()}
function liveBar(state,msg){let b=$("#lvbar");if(!b){b=el(`<div id="lvbar" role="status" style="position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);max-width:92vw;display:flex;gap:8px;align-items:center;background:var(--pop);border:1px solid var(--line);box-shadow:var(--sh);padding:8px 8px 8px 14px;border-radius:12px;z-index:60"><span class="lvt" style="font-size:15px;white-space:pre-wrap;max-height:30vh;overflow:auto"></span><span class="lvb" style="display:flex;gap:6px"></span></div>`);document.body.append(b)}
 $(".lvt",b).textContent=msg;const bb=$(".lvb",b);bb.textContent="";const add=(l,fn,pri)=>{const x=el(`<button type="button"${pri?' class="pri"':""} style="padding:5px 10px"></button>`);x.textContent=l;x.onclick=fn;bb.append(x)};
 if(state==="ok"){add("Insert now",liveCommit,1);add("Keep ink",liveCancel)}
 else if(state==="setup"){add("Use fast service",()=>consentDlg("Live handwriting needs a handwriting reader. The fast handwriting service sends your pen strokes (coordinates, not images) to Google to be read. You can change this later in More \u2192 Input settings.",()=>{S.inp.fastEngine=true;saveInp();liveRead()}),1);add("Close",liveCancel)}
 else if(state==="err"){add("Retry",liveRead,1);add("Close",liveCancel)}}
let FB=false;
async function readInk(ss){let err="";if(S.inp.fastEngine&&!FB){try{return{v:await gRecognize(ss)}}catch(e){err=(e&&e.message)||"network";if(/blocked|Failed to fetch/i.test(err))FB=true}}
 const f=await rgProbe();if(f){const {blob}=await selPNG(ss);const r=await f("This image contains handwriting that may be English, Chinese (Simplified or Traditional), or a mix of both. Transcribe it exactly as written, in its original language and script. Keep line breaks and punctuation. Do not translate and do not correct anything. Output ONLY the transcription with no commentary. If you cannot read it, output nothing.",{images:blob});return{v:String(r.text||"").replace(/^```\w*\n?|\n?```$/g,"").trim()}}
 return{v:"",err:err||(FB?"blocked":"no-engine")}}
function liveAdd(pg,s){if(!S.inp.live)return;if(LV.pg!==pg)LV.q=[];LV.pg=pg;LV.q.push(s);LV.ver++;clearTimeout(LV.t);clearTimeout(LV.t2);liveBar("busy","Reading\u2026");LV.t=setTimeout(liveRead,S.inp.fastEngine?350:1200)}
async function liveRead(){const pg=LV.pg;if(!pg)return;const ss=LV.q.filter(x=>pg.strokes.includes(x));if(!ss.length){liveHide();return}const v=LV.ver;liveBar("busy","Reading\u2026");
 let r;try{r=await readInk(ss)}catch(e){r={v:"",err:String(e&&e.message||e)}}
 if(v!==LV.ver)return;
 if(r.v){LV.txt=r.v;LV.ss=ss;liveBar("ok",r.v);clearTimeout(LV.t2);LV.t2=setTimeout(liveCommit,2000)}
 else if(r.err==="no-engine")liveBar("setup","Live handwriting needs a handwriting reader.");
 else if(r.err)liveBar("err","This page can\u2019t reach a handwriting reader here ("+r.err+"). Open the SweetNotes page inside Claude, or open index.html in Chrome or Safari with internet on.");
 else liveBar("err","Couldn\u2019t read that yet. Keep writing.")}
function liveCommit(){clearTimeout(LV.t2);const pg=LV.pg,v=LV.txt;if(!pg||!v)return;const ss=LV.ss.filter(x=>pg.strokes.includes(x));if(!ss.length){liveCancel();return}
 const box=sbox(ss),from=pg.strokes.slice(),lines=v.split("\n").length,size=Math.round(Math.max(16,Math.min(44,(box[3]-box[1])/lines/1.3||24))),o=mkRecogText("text",v,box[0]+6,box[1]+4,Math.max(200,box[2]-box[0]+60),size,ss[0].color);textFix(o);
 pg.strokes=pg.strokes.filter(x=>!ss.includes(x));pg.strokes.push(o);const act={t:"swap",page:pg.id,from,to:pg.strokes.slice()};push(act);if(SEL)selClear();redrawAll();LV.q=[];LV.ss=[];LV.txt="";LV.ver++;liveHide();undoToast("Converted to text",act)}
async function testFast(){const t=toast("Testing the handwriting service\u2026");try{const st={tool:"pen",pts:Array.from({length:12},(_,i)=>[50,50+i*4,.5,i*10,0,0])},v=await gRecognize([st]);t.remove();const x=toast("The handwriting service is reachable"+(v?" (it read \u201c"+v+"\u201d)":""));setTimeout(()=>x.remove(),3500)}catch(e){t.remove();const x=toast("Can\u2019t reach the handwriting service ("+((e&&e.message)||"network")+")");setTimeout(()=>x.remove(),6000)}}
async function toggleAutoText(){const I=S.inp;I.live=!I.live;liveCancel();if(I.live){setTool("pen");popOpen=false;PGN=null;if(SEL)selClear()}
 saveInp();buildTools();const t=toast(I.live?"Live handwriting is on. Write with the Pen: the text appears at the bottom as you write, then replaces your ink after a short pause.":"Live handwriting is off");setTimeout(()=>t.remove(),I.live?6000:1500)}
async function beautifyInk(ss,pg,auto,font){ss=ss.filter(s=>s.tool!=="text"&&s.tool!=="image"&&s.pts&&s.pts.length);if(!ss.length||BZ)return;
 const fast=!!S.inp.fastEngine;let f=fast?null:await rgProbe();
 if(!fast&&!f){if(!auto){const tt=toast("Handwriting to text needs Claude or the fast handwriting service. Turn on the fast service in More \u2192 Input settings.");setTimeout(()=>tt.remove(),5000)}else if(!AB.warned){AB.warned=true;flash("Auto handwriting to text needs Claude or the fast service (Input settings)")}return}
 BZ=true;const t=toast("Reading handwriting\u2026"),warn=m=>{const n=Date.now();if(!auto||n-(AB.w||0)>8000){AB.w=n;flash(m)}};
 try{let v="",box=sbox(ss);
  if(fast){try{v=await gRecognize(ss);AB.err=""}catch(e){v="";AB.err=(e&&e.message)||"";f=await rgProbe()}}
  if(!v&&f){const {blob,box:b2}=await selPNG(ss);box=b2;const r=await f("This image contains handwriting that may be English, Chinese (Simplified or Traditional), or a mix of both. Transcribe it exactly as written, in its original language and script. Keep line breaks and punctuation. Do not translate and do not correct anything. Output ONLY the transcription with no commentary. If you cannot read it, output nothing.",{images:blob});v=String(r.text||"").replace(/^```\w*\n?|\n?```$/g,"").trim()}
  if(!v){warn(fast&&!f?"Couldn\u2019t reach the handwriting service"+(AB.err?" ("+AB.err+")":""):"Couldn\u2019t read that handwriting");return}
  if(font!=="sans")await Promise.race([Promise.all([document.fonts.load("22px Caveat",v),document.fonts.load('22px "Ma Shan Zheng"',v)]),new Promise(r=>setTimeout(r,1200))]).catch(()=>{});
  const live=ss.filter(s=>pg.strokes.includes(s));if(!live.length)return;
  const from=pg.strokes.slice(),lines=v.split("\n").length,size=Math.round(Math.max(16,Math.min(44,(box[3]-box[1])/lines/1.3||24))),o=mkRecogText("text",v,box[0]+6,box[1]+4,Math.max(200,box[2]-box[0]+60),size,live[0].color);
  o.font=font||"hand";textFix(o);pg.strokes=pg.strokes.filter(s=>!live.includes(s));pg.strokes.push(o);
  const act={t:"swap",page:pg.id,from,to:pg.strokes.slice()};push(act);if(SEL)selClear();redrawAll();undoToast(font==="sans"?"Converted to text":"Handwriting beautified",act)}
 catch(e){warn("Couldn\u2019t convert that handwriting")}finally{BZ=false;t.remove()}}
const AB={q:[],t:0,pg:null,warned:false};
function autoBeautyAdd(pg,s){if(S.inp.live||(!S.inp.autoBeautify&&!S.inp.autoText))return;if(AB.pg!==pg)AB.q=[];AB.pg=pg;AB.q.push(s);clearTimeout(AB.t);
 const run=()=>{const ss=AB.q.filter(x=>pg.strokes.includes(x));if(BZ){AB.q=ss;AB.t=setTimeout(run,800);return}AB.q=[];if(ss.length>=2)beautifyInk(ss,pg,true,S.inp.autoText?"sans":"hand")};AB.t=setTimeout(run,1600)}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(typeof doc!=="undefined"&&doc){redrawAll();thumbsSoon()}});
const touches=new Map();let penDown=false,penUp=0,pinch=null,penSeen=false;
