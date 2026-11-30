"use strict";
/*SYNC-START*/
const SY={on:false,url:"",token:"",email:"",auto:true,cursor:0,revs:{},busy:false,last:0,status:"Not signed in",notes:[],timer:0,changed:false};
const obTx=(m,f)=>new Promise((res,rej)=>{if(!db)return res(null);const t=db.transaction("outbox",m),q=f(t.objectStore("outbox"));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)});
const obPut=e=>obTx("readwrite",s=>s.put(e)),obDel=id=>obTx("readwrite",s=>s.delete(id)),obGet=id=>obTx("readonly",s=>s.get(id)),obAll=async()=>(await obTx("readonly",s=>s.getAll()))||[],obClear=()=>obTx("readwrite",s=>s.clear());
const metaGet=k=>new Promise(r=>{if(!db)return r(null);const t=db.transaction("meta","readonly"),q=t.objectStore("meta").get(k);t.oncomplete=()=>r(q.result?q.result.v:null);t.onerror=()=>r(null)});
const metaSet=(k,v)=>new Promise(r=>{if(!db)return r();const t=db.transaction("meta","readwrite");t.objectStore("meta").put({id:k,v});t.oncomplete=r;t.onerror=r});
const syncSave=()=>metaSet("sync",SY.on?{url:SY.url,token:SY.token,email:SY.email,auto:SY.auto,cursor:SY.cursor,revs:SY.revs,last:SY.last,notes:SY.notes}:null);
const getDoc=id=>db?tx("readonly",s=>s.get(id)):Promise.resolve(mem.get(id)||null);
async function syncInit(){try{const c=await metaGet("sync");if(c&&c.token){Object.assign(SY,c,{on:true,status:"Ready"});syncSoon(1500)}}catch(e){}}
function syncMark(kind,id){if(!SY.on)return;const other=kind==="doc"?"del:"+id:"doc:"+id;obPut({id:kind+":"+id,kind,ref:id,ts:Date.now()}).then(()=>obDel(other)).then(()=>syncSoon()).catch(()=>{})}
function syncSoon(ms=4000){if(!SY.on||!SY.auto)return;clearTimeout(SY.timer);SY.timer=setTimeout(()=>syncNow(),ms)}
const setSyncStatus=s=>{SY.status=s;if(window.__syncUI)window.__syncUI()};
async function httpErr(r){let m="Server error ("+r.status+").";try{const j=await r.json();if(j&&j.error)m=j.error}catch(e){}const e=new Error(m);e.status=r.status;return e}
async function api(path,o={}){const h={...(o.headers||{}),Authorization:"Bearer "+SY.token};let r;try{r=await fetch(SY.url+"/api"+path,{...o,headers:h})}catch(e){const er=new Error("Can\u2019t reach the sync server.");er.net=true;throw er}
 if(r.status===401){const er=new Error("Your sync session expired. Sign in again.");er.auth=true;throw er}return r}
function blobIdsOf(d){if(isF(d))return[];const s=new Set();if(d.pdf)s.add(d.pdf.bid);if(d.cover&&d.cover.bid)s.add(d.cover.bid);(d.audio||[]).filter(a=>!a.partial).forEach(a=>s.add(a.id));(d.pages||[]).forEach(p=>{if(p.bg)s.add(p.bg.bid);p.strokes.forEach(x=>x.tool==="image"&&s.add(x.bid))});return[...s]}
const b64=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o))));
async function pullBlobsFor(d){for(const id of blobIdsOf(d)){if(await getBlob(id))continue;const r=await api("/blobs/"+encodeURIComponent(id));if(r.status===404)continue;if(!r.ok)throw await httpErr(r);let meta={};try{meta=JSON.parse(decodeURIComponent(escape(atob(r.headers.get("X-Blob-Meta")||btoa("{}")))))}catch(e){}await putBlob({...meta,id,data:await r.arrayBuffer()})}}
async function syncConflict(local,j){const copy=JSON.parse(JSON.stringify(local));copy.id=uid();copy.title=local.title+" (conflict copy)";copy.modified=Date.now();await putDoc(copy);
 SY.revs[local.id]=j.rev;await pullBlobsFor(j.doc);await putDocRaw(migrateDoc(j.doc));SY.changed=true;
 SY.notes.push({t:Date.now(),m:`\u201c${local.title}\u201d was changed on two devices. The other device\u2019s version is now the main copy, and the edits from this device were saved as \u201c${copy.title}\u201d. Nothing was lost.`})}
async function pushOne(e){
 if(e.kind==="del"){const r=await api("/docs/"+encodeURIComponent(e.ref)+"?baseRev="+(SY.revs[e.ref]||0),{method:"DELETE"});if(r.status===409){delete SY.revs[e.ref];await obDel(e.id);return}if(!r.ok)throw await httpErr(r);SY.revs[e.ref]=(await r.json()).rev;await obDel(e.id);return}
 const d=await getDoc(e.ref);if(!d){await obDel(e.id);return}const ids=blobIdsOf(d);
 if(ids.length){const rc=await api("/blobs/check",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ids})});if(!rc.ok)throw await httpErr(rc);
  for(const id of (await rc.json()).missing){const b=await getBlob(id);if(!b||!b.data)continue;const meta={...b};delete meta.data;delete meta.chunks;const ru=await api("/blobs/"+encodeURIComponent(id),{method:"PUT",headers:{"Content-Type":"application/octet-stream","X-Blob-Meta":b64(meta)},body:b.data});if(!ru.ok)throw await httpErr(ru)}}
 const r=await api("/docs/"+encodeURIComponent(d.id),{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({baseRev:SY.revs[d.id]||0,doc:d})});
 if(r.status===409){const j=await r.json();if(j.deleted){SY.revs[d.id]=j.rev;return}await syncConflict(d,j);await obDel(e.id);return}
 if(!r.ok)throw await httpErr(r);SY.revs[d.id]=(await r.json()).rev;const cur=await obGet(e.id);if(cur&&cur.ts===e.ts)await obDel(e.id)}
async function pullAll(){for(;;){const r=await api("/changes?since="+SY.cursor);if(!r.ok)throw await httpErr(r);const j=await r.json();
 for(const it of j.items){const pend=await obGet("doc:"+it.id);
  if(it.deleted){SY.revs[it.id]=it.rev;if(!pend){const had=await getDoc(it.id);if(had){await delDocRaw(it.id);SY.changed=true}}continue}
  if(SY.revs[it.id]===it.rev)continue;
  if(pend){const local=await getDoc(it.id);if(local){await syncConflict(local,{rev:it.rev,doc:it.doc});await obDel("doc:"+it.id);continue}}
  await pullBlobsFor(it.doc);await putDocRaw(migrateDoc(it.doc));SY.revs[it.id]=it.rev;SY.changed=true}
 SY.cursor=j.cursor;await syncSave();if(!j.more)break}}
async function syncNow(){if(!SY.on||SY.busy)return;SY.busy=true;SY.changed=false;setSyncStatus("Syncing\u2026");
 try{const q=(await obAll()).sort((a,b)=>a.ts-b.ts);for(const e of q)await pushOne(e);if(!doc)await pullAll();SY.last=Date.now();await syncSave();setSyncStatus(doc?"Up to date (updates from other devices wait until you close the notebook)":"Up to date")}
 catch(e){setSyncStatus(e.auth?"Sign in again":e.net?"Offline \u2014 changes are saved here and will sync later":"Sync problem: "+e.message);if(!e.auth)syncSoon(Math.min(300000,30000))}
 finally{SY.busy=false;await syncSave();if(SY.changed&&!doc)showLibrary()}}
async function syncAuth(mode,url,email,pw){url=String(url||"").trim().replace(/\/+$/,"");if(!/^https:\/\/[^/\s]+$/.test(url)&&!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(url))throw new Error("Use an https:// server address. http:// is allowed only for localhost.");
 let r;try{r=await fetch(url+"/api/"+(mode==="register"?"register":"login"),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password:pw})})}catch(e){throw new Error("Can\u2019t reach that server. Check the address, your connection, and that the server allows this page\u2019s origin.")}
 if(!r.ok)throw await httpErr(r);const j=await r.json();Object.assign(SY,{url,token:j.token,email:j.email,on:true,cursor:0,revs:{},notes:[],status:"Ready",last:0});await obClear();
 for(const d of await allDocs())await obPut({id:"doc:"+d.id,kind:"doc",ref:d.id,ts:Date.now()});await syncSave();syncSoon(300)}
async function syncOut(){try{if(SY.token)await api("/logout",{method:"POST"})}catch(e){}Object.assign(SY,{on:false,token:"",email:"",url:"",cursor:0,revs:{},notes:[],status:"Not signed in"});clearTimeout(SY.timer);await obClear();await metaSet("sync",null)}
function syncDlg(){const d=el(`<dialog style="width:min(440px,94vw)"><h2 style="margin:0 0 6px;font-size:18px">Cloud sync <span class="dm">(optional)</span></h2><div id="sy"></div></dialog>`),F=(id,l,t,ph)=>`<label for="${id}" style="display:block;margin:10px 0 4px;color:var(--mut);font-size:12px">${l}</label><input id="${id}" type="${t}" placeholder="${ph}" style="width:100%" autocomplete="off">`;
 const render=async()=>{const b=$("#sy",d);if(!b)return;b.innerHTML="";
  if(!SY.on){b.innerHTML=`<p class="dm" style="margin:0">Sync notebooks with a server you control. Everything keeps working offline and is queued until you\u2019re online. See the server README for setup. This needs the standalone page; it isn\u2019t available inside Claude previews.</p>${F("sy-url","Server address","url","https://sync.example.com")}${F("sy-email","Email","email","")}${F("sy-pw","Password (10+ characters)","password","")}<div id="sy-err" role="alert" style="color:#e5484d;min-height:20px;margin-top:8px"></div><div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button type="button" data-k="x">Close</button><button type="button" data-k="register">Create account</button><button type="button" class="pri" data-k="login">Sign in</button></div>`}
  else{const q=(await obAll()).length;b.innerHTML=`<div style="margin:8px 0"><b></b><div class="dm" id="sy-srv"></div></div><div id="sy-st" role="status"></div><div class="dm" id="sy-meta"></div><label style="display:flex;gap:8px;align-items:center;margin:10px 0"><input id="sy-auto" type="checkbox" style="width:auto"><span>Sync automatically</span></label><div id="sy-notes"></div><div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:10px"><button type="button" data-k="x">Close</button><button type="button" data-k="out">Sign out</button><button type="button" class="pri" data-k="sync">Sync now</button></div>`;
   $("b",b).textContent=SY.email;$("#sy-srv",b).textContent=SY.url;$("#sy-st",b).textContent=SY.status;$("#sy-meta",b).textContent=`${q} change${q===1?"":"s"} waiting to upload \u00b7 last sync: ${SY.last?new Date(SY.last).toLocaleString():"never"}`;$("#sy-auto",b).checked=SY.auto;$("#sy-auto",b).onchange=e=>{SY.auto=e.target.checked;syncSave()};
   SY.notes.forEach((n,i)=>{const r=el(`<div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin-top:6px;font-size:13px"><span></span> <button type="button" data-n="${i}" style="padding:2px 8px">Dismiss</button></div>`);$("span",r).textContent=n.m;$("#sy-notes",b).append(r)})}};
 window.__syncUI=()=>{if(d.isConnected)render()};
 d.onclick=async e=>{const k=e.target.dataset&&e.target.dataset.k,n=e.target.dataset&&e.target.dataset.n;
  if(n!==undefined&&n!==null&&e.target.dataset.n!==undefined){SY.notes.splice(+n,1);await syncSave();render();return}
  if(k==="x")d.close();if(k==="sync")syncNow();
  if(k==="out"&&await askOk("Sign out? Notebooks stay on this device. Changes not yet uploaded will not be uploaded unless you sign in again.")){await syncOut();render()}
  if(k==="login"||k==="register"){const err=$("#sy-err",d);err.textContent="";e.target.disabled=true;try{await syncAuth(k,$("#sy-url",d).value,$("#sy-email",d).value,$("#sy-pw",d).value);render()}catch(x){err.textContent=x.message;e.target.disabled=false}}};
 d.onclose=()=>{window.__syncUI=null;d.remove()};document.body.append(d);d.showModal();render()}
addEventListener("online",()=>SY.on&&syncSoon(500));setInterval(()=>{if(SY.on&&SY.auto&&!SY.busy)syncNow()},60000);
/*SYNC-END*/




function pickFolder(all,item){return new Promise(res=>{let out;const ex=isF(item)?new Set([item.id,...descs(all,item.id).map(x=>x.id)]):new Set(),
 d=el(`<dialog><h2 style="margin:0 0 8px;font-size:18px">Move to</h2><div id="fl" style="max-height:50vh;overflow:auto"></div><div style="text-align:right;margin-top:12px"><button type="button" data-k="x">Cancel</button></div></dialog>`);
 const add=(label,id,depth)=>{const b=el(`<button type="button" style="width:100%;justify-content:flex-start;padding-left:${10+depth*18}px">${ic("folder",16)}<span></span></button>`);$("span",b).textContent=label;b.onclick=()=>{out=id;d.close()};$("#fl",d).append(b)};
 const walk=(par,depth)=>all.filter(f=>isF(f)&&!f.deleted&&f.parent===par&&!ex.has(f.id)).sort((a,b)=>a.title.localeCompare(b.title)).forEach(f=>{add(f.title,f.id,depth);walk(f.id,depth+1)});
 add("Library (top level)",null,0);walk(null,1);d.onclick=e=>{if(e.target.dataset&&e.target.dataset.k==="x")d.close()};d.onclose=()=>{d.remove();res(out)};document.body.append(d);d.showModal()})}
function goFolder(id){L.nav="docs";L.folder=id;L.q="";showLibrary()}
function menuFor(all,d){const F=isF(d),act=async f=>{f();d.modified=Date.now();await putDoc(d);showLibrary()};
 if(d.deleted)return[["Restore","restore",async()=>{await setDeleted(all,d,false);showLibrary()}],["Delete permanently","trash",async()=>{if(await askOk(`Delete \u201c${d.title}\u201d${F?" and everything inside it":""} permanently?`)){for(const x of [d,...(F?descs(all,d.id):[])])await delDoc(x.id);await gcBlobs();showLibrary()}},1]];
 return[["Open","open",()=>F?goFolder(d.id):openDoc(d)],["Rename","edit",()=>askText(F?"Folder name":"Notebook title",d.title).then(n=>{n&&n.trim()&&act(()=>d.title=n.trim().slice(0,80))})],
  ...(F?[]:[[d.fav?"Remove from favorites":"Add to favorites","star",()=>act(()=>d.fav=!d.fav)]]),
  ["Back up","download",()=>runBackup(F?[d,...descs(all,d.id)]:[d],d.title)],...(F?[]:[["Change cover\u2026","file",async()=>{const c=await coverDlg(d.cover,d.title);if(c!==undefined)act(()=>{if(c)d.cover=c;else delete d.cover})}]]),["Move to\u2026","move",async()=>{const t=await pickFolder(all,d);if(t!==undefined)moveItem(all,d,t)}],
  ...(F?[]:[["Duplicate","copy",async()=>{const k=JSON.parse(JSON.stringify(d));k.id=uid();k.title=d.title+" copy";k.created=k.modified=Date.now();await putDoc(k);showLibrary()}]]),
  ["Move to Trash","trash",async()=>{await setDeleted(all,d,true);showLibrary()},1]]}
async function showLibrary(){doc=null;navigateParent("/library");if(SY.on&&SY.auto&&!SY.busy)syncSoon(800);closeText();stopPlay();recUI();RP=false;zwClose(true);R.on=false;PR.on=false;PGN=null;$("#prot")?.remove();SEL=null;LP=null;$("#ruler")?.remove();
 const all=await allDocs(),live=all.filter(d=>!d.deleted);app.innerHTML="";if(L.folder&&!live.some(d=>d.id===L.folder))L.folder=null;
 const side=el(`<aside class="side"><div class="brand"><span class="logo">${ic("edit",14)}</span><span>SweetNotes</span></div><input type="search" placeholder="Search notebooks and text" aria-label="Search" value="${esc(L.q)}"></aside>`);
 NAVS.forEach(([k,i,l])=>{const b=el(`<button class="nav ${L.nav===k&&!L.q?"on":""}" title="${l}">${ic(i)}<span class="lbl">${l}</span></button>`);b.onclick=()=>{L.nav=k;L.q="";if(k==="docs")L.folder=null;showLibrary()};side.append(b)});
 side.append(el(`<div class="sp"></div>`));{const bu=el(`<button class="nav" title="Back up all notebooks">${ic("download")}<span class="lbl">Back up all</span></button>`),cl=el(`<button class="nav" title="Cloud sync (optional)">${ic("cloud")}<span class="lbl">Cloud sync</span></button>`),rs=el(`<button class="nav" title="Restore from a backup file">${ic("upload")}<span class="lbl">Restore</span></button>`);bu.onclick=async()=>runBackup(await allDocs(),"all");rs.onclick=pickBackup;cl.onclick=syncDlg;side.append(bu,rs,cl)}const tb=el(`<button class="nav" title="Switch theme">${ic("moon")}<span class="lbl">Theme</span></button>`);
 tb.onclick=()=>{theme=theme==="auto"?"dark":theme==="dark"?"light":"auto";theme==="auto"?document.documentElement.removeAttribute("data-theme"):document.documentElement.dataset.theme=theme};side.append(tb);
 const main=el(`<main class="main"><div class="mh"><div class="crumb"></div><h1></h1></div><div class="body"></div></main>`),mh=$(".mh",main);
 const sel=el(`<select aria-label="Sort"><option value="modified">Last modified</option><option value="title">Name</option><option value="created">Date created</option></select>`);sel.value=L.sort;sel.onchange=()=>{L.sort=sel.value;paint()};
 const vb=el(`<button aria-label="Toggle grid or list view">${ic(L.view==="grid"?"list":"grid")}</button>`);vb.onclick=()=>{L.view=L.view==="grid"?"list":"grid";showLibrary()};
 const nb=el(`<button class="pri">${ic("plus",16)}New</button>`);
 nb.onclick=e=>{const r=e.currentTarget.getBoundingClientRect();menu(Math.max(8,r.left-60),r.bottom+4,[["New notebook","file",openNew],["Import PDF","file",pickPdf],["New folder","folder",async()=>{const n=await askText("Folder name","");if(n&&n.trim()){await putDoc({id:uid(),kind:"folder",title:n.trim().slice(0,80),parent:L.nav==="docs"&&!L.q?L.folder:null,created:Date.now(),modified:Date.now(),deleted:false,v:DOC_V});showLibrary()}}]])};
 mh.append(sel,vb,nb);app.append(side,main);
 const paint=()=>{const q=L.q.trim().toLowerCase(),title=NAVS.find(n=>n[0]===L.nav)[2],cr=$(".crumb",main),body=$(".body",main);cr.innerHTML="";
  const part=(label,id)=>{const b=el(`<button class="bc"></button>`);b.textContent=label;b.onclick=()=>goFolder(id);
   b.ondragover=e=>{e.preventDefault();b.classList.add("dropt")};b.ondragleave=()=>b.classList.remove("dropt");
   b.ondrop=e=>{e.preventDefault();const it=all.find(d=>d.id===e.dataTransfer.getData("text/inkpad"));if(it)moveItem(all,it,id)};cr.append(b)};
  if(q)cr.textContent="Library \u203a Search";else if(L.nav==="docs"){part("Library",null);pathOf(all,L.folder).forEach(f=>{cr.append(document.createTextNode(" \u203a "));part(f.title,f.id)})}else cr.textContent="Library \u203a "+title;
  $("h1",main).textContent=q?`Results for \u201c${L.q}\u201d`:L.nav==="docs"&&L.folder?(live.find(d=>d.id===L.folder)||{title}).title:title;
  let items;
  if(q)items=live.filter(d=>d.title.toLowerCase().includes(q)||(!isF(d)&&searchHits(d,q).length));
  else if(L.nav==="docs")items=live.filter(d=>parentOf(d)===L.folder);
  else if(L.nav==="trash")items=all.filter(d=>d.deleted&&!all.some(p=>p.id===parentOf(d)&&p.deleted));
  else if(L.nav==="fav")items=live.filter(d=>!isF(d)&&d.fav);
  else items=live.filter(d=>!isF(d)).sort((a,b)=>b.modified-a.modified).slice(0,12);
  items.sort((a,b)=>(isF(b)-isF(a))||(L.sort==="title"?a.title.localeCompare(b.title):b[L.sort]-a[L.sort]));
  body.innerHTML="";if(!storageOK)body.append(el(`<p style="color:#e5484d">Browser storage is unavailable, so notebooks last only until you close this tab.</p>`));
  if(!items.length){const em=el(`<div class="empty"><b></b></div>`);$("b",em).textContent=L.nav==="trash"?"Trash is empty":q?"No matches":L.nav==="docs"?"This folder is empty":"Nothing here yet";body.append(em);return}
  const g=el(`<div class="${L.view==="grid"?"grid":"lst"}"></div>`);body.append(g);
  items.forEach(d=>{const F=isF(d),w=L.view==="grid"?124:44,h=Math.round(w*PH/PW),c=el(`<div class="dc" tabindex="0" draggable="${!d.deleted}"><div class="cv"></div><div class="dn"></div><div class="dm"></div><button class="mo" aria-label="More options">${ic("more",16)}</button></div>`),cv=$(".cv",c);
   if(F)cv.append(el(`<div class="fd" style="width:${w}px;height:${h}px">${ic("folder",Math.round(w*.7))}</div>`));else{const bk=el(`<div class="bk" style="--sp:${SPINE[parseInt(d.id,36)%6]}"></div>`);bk.append(d.cover?coverCanvas(d,w):thumb(d,d.pages[0],w));cv.append(bk)}
   $(".dn",c).textContent=d.title+(d.fav?" \u2605":"");const n=F?live.filter(x=>parentOf(x)===d.id).length:0,hs=q&&!F?searchHits(d,q):[];
   let meta=F?`${n} item${n===1?"":"s"}`:`${d.pages.length} pages \u00b7 ${new Date(d.modified).toLocaleDateString()}`;if(hs.length)meta=`Page ${hs[0].page+1}: \u2026${hs[0].snip}\u2026`;
   if(q){const pp=pathOf(all,parentOf(d)).map(x=>x.title).join(" \u203a ");if(pp)meta+=` \u00b7 in ${pp}`}$(".dm",c).textContent=meta;
   const open=()=>{if(d.deleted)return;if(F)goFolder(d.id);else openDoc(d,hs.length?hs[0].page:0)};
   c.onclick=e=>{const mo=e.target.closest(".mo");if(mo){const r=mo.getBoundingClientRect();menu(r.left,r.bottom+4,menuFor(all,d))}else open()};
   c.oncontextmenu=e=>{e.preventDefault();menu(e.clientX,e.clientY,menuFor(all,d))};c.onkeydown=e=>{if(e.key==="Enter")open()};
   c.ondragstart=e=>{e.dataTransfer.setData("text/inkpad",d.id);e.dataTransfer.effectAllowed="move"};
   if(F&&!d.deleted){c.ondragover=e=>{e.preventDefault();c.classList.add("dropt")};c.ondragleave=()=>c.classList.remove("dropt");c.ondrop=e=>{e.preventDefault();c.classList.remove("dropt");const it=all.find(x=>x.id===e.dataTransfer.getData("text/inkpad"));if(it&&it.id!==d.id)moveItem(all,it,d.id)}}
   g.append(c)})};
 $("input",side).oninput=e=>{L.q=e.target.value;paint()};paint()}
let newPaper=PAPERS[0];$("#ntp").innerHTML=Object.entries(TPL).map(([k,v])=>`<option value="${k}" ${k==="ruled"?"selected":""}>${v}</option>`).join("");
function openNew(){const sw=$("#npc");sw.innerHTML="";PAPERS.forEach(p=>{const s=document.createElement("span");s.style.background=p;s.tabIndex=0;s.setAttribute("aria-label","Paper "+p);if(p===newPaper)s.className="on";s.onclick=()=>{newPaper=p;$$("span",sw).forEach(x=>x.className="");s.className="on";tplGrid()};sw.append(s)});$("#nt").value="";newCover=null;ncvUI();tplGrid();$("#dlg").showModal();$("#nt").focus()}
$("#ncancel").onclick=()=>$("#dlg").close();$("#nf").onsubmit=e=>{e.preventDefault();$("#ncreate").click()};$("#ncreate").onclick=async()=>{$("#dlg").close();const n=Math.max(1,Math.min(50,parseInt($("#nn").value)||1));
 const d={id:uid(),title:$("#nt").value.trim()||"Untitled notebook",tpl:$("#ntp").value,paper:newPaper,created:Date.now(),modified:Date.now(),v:3,folder:L.nav==="docs"&&!L.q?L.folder:null,...(newCover?{cover:newCover}:{}),pages:Array.from({length:n},()=>({id:uid(),strokes:[]}))};await putDoc(d);openDoc(d)};
