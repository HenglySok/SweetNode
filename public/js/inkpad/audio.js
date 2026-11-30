"use strict";
/*AUD-START*/
let REPLAY=null,RP=false;
const REC={on:false,paused:false,id:null,mr:null,stream:null,chunks:[],segs:[],ent:null,mime:"",tick:0,disp:0,total:0},PL={audio:null,id:null,url:null,replay:true,rate:1,raf:0,n:-1};
const fmt=ms=>{const s=Math.floor((ms||0)/1000);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
const recNow=()=>{const s=REC.segs[REC.segs.length-1];return s?s.off+((s.end==null?performance.now():s.end)-s.start):0};
function mapTime(ts){for(const s of REC.segs){const e=s.end==null?performance.now():s.end;if(ts>=s.start&&ts<=e)return Math.round(s.off+ts-s.start)}return null}
function stampRec(a){const ss=a.t==="add"?[a.stroke]:a.t==="addm"?a.strokes:null;if(!ss)return;
 if(!REC.on||REC.paused){if(a.t==="addm")ss.forEach(s=>{delete s.rec});return}
 ss.forEach(s=>{const t0=a.t==="add"&&s.pts&&s.pts[0]&&s.pts[0][3],m=t0?mapTime(t0):recNow();if(m!=null)s.rec={id:REC.id,t:m}})}
async function delBlobKey(id){if(!db){BM.delete(id);return}await new Promise(r=>{const t=db.transaction("blobs","readwrite");t.objectStore("blobs").delete(id);t.oncomplete=r;t.onerror=r})}
async function startRec(){if(REC.on||!doc)return;
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder){alert("Audio recording isn\u2019t supported in this browser.");return}
 let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){alert(e&&e.name==="NotAllowedError"?"Microphone access was blocked. Allow the microphone for this page. In an embedded view it may be unavailable, so try opening the page in its own tab.":"Couldn\u2019t access a microphone.");return}
 const mime=["audio/webm;codecs=opus","audio/webm","audio/mp4","audio/ogg;codecs=opus"].find(m=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m))||"",id="aud:"+uid()+uid();let mr;
 try{mr=new MediaRecorder(stream,mime?{mimeType:mime}:undefined)}catch(e){stream.getTracks().forEach(t=>t.stop());alert("Couldn\u2019t start recording in this browser.");return}
 const ent={id,name:"Recording "+((doc.audio||[]).length+1),dur:0,created:Date.now(),mime:mr.mimeType||mime||"audio/webm",partial:true};(doc.audio=doc.audio||[]).push(ent);
 Object.assign(REC,{on:true,paused:false,id,mr,stream,chunks:[],segs:[{start:performance.now(),end:null,off:0}],ent,mime:ent.mime,total:0});
 mr.ondataavailable=e=>{if(e.data&&e.data.size)REC.chunks.push(e.data)};mr.start(1000);
 REC.tick=setInterval(async()=>{ent.dur=Math.round(recNow());try{await putBlob({id,type:"audio",mime:ent.mime,partial:true,chunks:REC.chunks.slice(),dur:ent.dur,created:ent.created});schedule()}catch(e){}},3000);
 REC.disp=setInterval(()=>{const x=$("#rt"),y=$("#rl");const s=fmt(recNow())+(REC.paused?" (paused)":"");if(x)x.textContent=s;if(y)y.textContent=s},500);
 await save();RP=true;recUI();buildTools()}
function togglePause(){if(!REC.on)return;const s=REC.segs[REC.segs.length-1];
 if(!REC.paused){s.end=performance.now();REC.total=s.off+s.end-s.start;REC.mr.pause();REC.paused=true}else{REC.segs.push({start:performance.now(),end:null,off:REC.total});REC.mr.resume();REC.paused=false}recUI()}
function stopRec(){return new Promise(res=>{if(!REC.on)return res();const s=REC.segs[REC.segs.length-1];if(s.end==null){s.end=performance.now();REC.total=s.off+s.end-s.start}
 const {mr,ent,id,mime}=REC;
 mr.onstop=async()=>{clearInterval(REC.tick);clearInterval(REC.disp);REC.stream.getTracks().forEach(t=>t.stop());const blob=new Blob(REC.chunks,{type:mime}),dur=Math.round(REC.total);REC.on=false;REC.paused=false;
  try{if(!blob.size){doc.audio=doc.audio.filter(x=>x!==ent);await delBlobKey(id)}else{await putBlob({id,type:"audio",mime,data:await blob.arrayBuffer(),dur,created:ent.created});ent.partial=false;ent.dur=dur}await save()}catch(e){alert("Couldn\u2019t save the recording.")}
  recUI();if(doc)buildTools();res()};try{mr.stop()}catch(e){mr.onstop()}})}
const countUpTo=(id,t)=>{let n=0;doc.pages.forEach(p=>p.strokes.forEach(s=>{if(s.rec&&s.rec.id===id&&s.rec.t<=t)n++}));return n};
function replayOff(){PL.n=-1;if(REPLAY){REPLAY=null;redrawAll()}}
function stopPlay(){cancelAnimationFrame(PL.raf);if(PL.audio){try{PL.audio.pause()}catch(e){}PL.audio.onpause=PL.audio.onended=PL.audio.onseeked=PL.audio.onplay=null}if(PL.url)URL.revokeObjectURL(PL.url);PL.audio=null;PL.id=null;PL.url=null;REPLAY=null;PL.n=-1;if(doc)redrawAll()}
function updateSeek(){const a=PL.audio,s=$("#sk"),l=$("#sl");if(!a)return;const ent=(doc.audio||[]).find(x=>x.id===PL.id),max=ent?ent.dur:0;if(s&&document.activeElement!==s){s.max=max||Math.round((a.duration||0)*1000);s.value=Math.round(a.currentTime*1000)}if(l)l.textContent=fmt(a.currentTime*1000)+" / "+fmt(max)}
function loop(){cancelAnimationFrame(PL.raf);const a=PL.audio;if(!a||!doc)return;
 const f=()=>{if(PL.audio!==a)return;const t=a.currentTime*1000;if(PL.replay){const n=countUpTo(PL.id,t);if(!REPLAY||n!==PL.n){REPLAY={id:PL.id,t};PL.n=n;redrawAll()}else REPLAY.t=t}else replayOff();updateSeek();if(!a.paused&&!a.ended)PL.raf=requestAnimationFrame(f)};f()}
async function playRec(ent,from){stopPlay();const r=await getBlob(ent.id);if(!r||!r.data){alert("This recording\u2019s audio is missing or still being recovered.");return}
 const url=URL.createObjectURL(new Blob([r.data],{type:r.mime||ent.mime})),a=new Audio(url);PL.audio=a;PL.id=ent.id;PL.url=url;a.playbackRate=PL.rate;if(from!=null)a.currentTime=Math.max(0,from/1000);
 a.onplay=()=>{loop();recUI()};a.onpause=()=>{loop();recUI()};a.onseeked=loop;a.onended=()=>{replayOff();recUI()};
 try{await a.play()}catch(e){alert("Couldn\u2019t play this recording.")}recUI()}
function playFrom(rec){const e=(doc.audio||[]).find(a=>a.id===rec.id);if(!e)return;RP=true;playRec(e,Math.max(0,rec.t-1000));buildTools()}
async function dropRec(ent){if(PL.id===ent.id)stopPlay();doc.audio=doc.audio.filter(x=>x!==ent);doc.pages.forEach(p=>p.strokes.forEach(s=>{if(s.rec&&s.rec.id===ent.id)delete s.rec}));await save();await gcBlobs();recUI()}
async function recoverAudio(d){let ch=false;for(const e of d.audio||[]){if(!e.partial||(REC.on&&REC.id===e.id))continue;const r=await getBlob(e.id);
  if(r&&r.chunks&&r.chunks.length){const b=new Blob(r.chunks,{type:r.mime||e.mime});await putBlob({id:e.id,type:"audio",mime:r.mime||e.mime,data:await b.arrayBuffer(),dur:r.dur||e.dur,created:e.created});e.dur=r.dur||e.dur;e.partial=false;e.recovered=true;ch=true}
  else if(r&&r.data){e.partial=false;ch=true}else{d.audio=d.audio.filter(x=>x!==e);ch=true}}
 if(ch&&doc===d){schedule();recUI()}}
function recUI(){$("#recbar")?.remove();const old=$("#recp");if(old)old.remove();if(!doc||(!RP&&!REC.on))return;
 const ib=(i,l,f)=>{const b=el(`<button title="${l}" aria-label="${l}">${ic(i,18)}</button>`);b.onclick=f;return b};
 if(!RP){const b=el(`<div id="recbar" role="status"><span style="color:#e5484d">\u25cf</span><span id="rt">${fmt(recNow())}</span></div>`);b.append(ib(REC.paused?"play":"pause",REC.paused?"Resume recording":"Pause recording",togglePause),ib("stop","Stop recording",()=>stopRec()));document.body.append(b);return}
 const p=el(`<div id="recp"><div style="display:flex;align-items:center;margin-bottom:8px"><b style="flex:1">Recordings</b></div></div>`),close=el(`<button aria-label="Close recordings">Close</button>`);close.onclick=()=>{stopPlay();RP=false;recUI()};$("div",p).append(close);
 if(REC.on){const r=el(`<div style="display:flex;align-items:center;gap:6px;margin-bottom:8px"><span style="color:#e5484d">\u25cf</span><span id="rl" style="flex:1"></span></div>`);$("#rl",r)||0;r.querySelector("#rl").textContent=fmt(recNow())+(REC.paused?" (paused)":"");r.append(ib(REC.paused?"play":"pause",REC.paused?"Resume recording":"Pause recording",togglePause),ib("stop","Stop recording",()=>stopRec()));p.append(r)}
 else{const s=el(`<button class="pri" style="width:100%;justify-content:center;margin-bottom:8px">${ic("mic",16)}Start recording</button>`);s.onclick=startRec;p.append(s)}
 const list=doc.audio||[];if(!list.length)p.append(el(`<div class="dm">No recordings yet. Writing you do while recording is linked to the audio.</div>`));
 list.forEach(ent=>{const live=REC.on&&REC.id===ent.id,row=el(`<div class="rr"><div style="flex:1;min-width:0"><div class="rn" style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></div><div class="dm"></div></div></div>`);
  $(".rn",row).textContent=ent.name;$(".dm",row).textContent=fmt(ent.dur)+(live?" \u00b7 recording":ent.partial?" \u00b7 unfinished":ent.recovered?" \u00b7 recovered":"");
  if(!live){const pl=PL.id===ent.id&&PL.audio&&!PL.audio.paused;row.append(ib(pl?"pause":"play",pl?"Pause":"Play",()=>{if(PL.id===ent.id&&PL.audio){PL.audio.paused?PL.audio.play():PL.audio.pause()}else playRec(ent)}),
   ib("edit","Rename",()=>askText("Recording name",ent.name).then(n=>{if(n&&n.trim()){ent.name=n.trim().slice(0,60);schedule();recUI()}})),
   ib("trash","Delete",async()=>{if(await askOk(`Delete \u201c${ent.name}\u201d? The audio and its timing links will be removed.`))dropRec(ent)}))}
  p.append(row)});
 if(PL.audio){const w=el(`<div style="margin-top:10px"><input id="sk" type="range" min="0" max="0" value="0" style="width:100%" aria-label="Seek"><div style="display:flex;align-items:center;gap:8px;margin-top:4px"><span id="sl" class="dm" style="flex:1"></span><select id="sp" aria-label="Speed"></select></div><label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input id="rw" type="checkbox" style="width:auto"><span>Replay writing with audio</span></label></div>`),sp=$("#sp",w);
  [.75,1,1.25,1.5,2].forEach(v=>{const o=el(`<option value="${v}">${v}\u00d7</option>`);sp.append(o)});sp.value=PL.rate;sp.onchange=()=>{PL.rate=+sp.value;PL.audio.playbackRate=PL.rate};
  $("#rw",w).checked=PL.replay;$("#rw",w).onchange=e=>{PL.replay=e.target.checked;loop()};$("#sk",w).oninput=e=>{PL.audio.currentTime=e.target.value/1000};p.append(w)}
 document.body.append(p);updateSeek()}
/*AUD-END*/
