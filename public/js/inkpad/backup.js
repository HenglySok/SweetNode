"use strict";
/*BAK-START*/
const CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRCT[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function zipStore(files){const enc=new TextEncoder(),parts=[],cd=[];let off=0;
 for(const f of files){const nm=enc.encode(f.name),crc=crc32(f.data),sz=f.data.length,lh=new DataView(new ArrayBuffer(30));
  lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(12,0x21,true);lh.setUint32(14,crc,true);lh.setUint32(18,sz,true);lh.setUint32(22,sz,true);lh.setUint16(26,nm.length,true);
  parts.push(new Uint8Array(lh.buffer),nm,f.data);
  const ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(14,0x21,true);ch.setUint32(16,crc,true);ch.setUint32(20,sz,true);ch.setUint32(24,sz,true);ch.setUint16(28,nm.length,true);ch.setUint32(42,off,true);
  cd.push(new Uint8Array(ch.buffer),nm);off+=30+nm.length+sz}
 const cs=cd.reduce((a,b)=>a+b.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
 return new Blob([...parts,...cd,new Uint8Array(e.buffer)],{type:"application/zip"})}
async function unzip(buf){const u=new Uint8Array(buf),dv=new DataView(buf instanceof ArrayBuffer?buf:u.buffer),bad=()=>new Error("The backup archive is damaged or isn\u2019t a valid zip file.");let e=-1;
 for(let i=u.length-22;i>=Math.max(0,u.length-65557);i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}if(e<0)throw bad();
 const n=dv.getUint16(e+10,true),dec=new TextDecoder(),out=[];let p=dv.getUint32(e+16,true);
 for(let k=0;k<n;k++){if(p+46>u.length||dv.getUint32(p,true)!==0x02014b50)throw bad();const method=dv.getUint16(p+10,true),crc=dv.getUint32(p+16,true),csz=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true),name=dec.decode(u.subarray(p+46,p+46+nl));
  p+=46+nl+xl+cl;if(lo+30>u.length||dv.getUint32(lo,true)!==0x04034b50)throw bad();const ds=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true);if(ds+csz>u.length)throw bad();
  let data=u.subarray(ds,ds+csz);
  if(method===8){if(!window.DecompressionStream)throw new Error("This backup uses compression this browser can\u2019t read.");data=new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer())}else if(method!==0)throw new Error("This backup uses an unsupported compression method.");
  if(crc32(data)!==crc)throw new Error(`The backup is damaged (checksum mismatch in ${name}). Nothing was restored.`);out.push({name,data})}
 return out}
const anchorSave={save:async({filename,data})=>{const bl=data instanceof Blob?data:new Blob([data]),u=URL.createObjectURL(bl),a=document.createElement("a");a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}};
const getDls=async()=>{if(window.claude&&window.claude.use)return await window.claude.use("downloads").catch(()=>null);return anchorSave};
async function collectBackup(items){const files=[],warn=[],ids=new Set(),enc=new TextEncoder(),j=o=>enc.encode(JSON.stringify(o));
 const dj=items.map(d=>{const c=JSON.parse(JSON.stringify(d));(c.pages||[]).forEach(p=>{delete p._vis;p.strokes.forEach(s=>{delete s.editing;delete s._i})});return c});
 dj.forEach(d=>{if(isF(d))return;if(d.pdf)ids.add(d.pdf.bid);if(d.cover&&d.cover.bid)ids.add(d.cover.bid);(d.audio||[]).forEach(a=>ids.add(a.id));d.pages.forEach(p=>{if(p.bg)ids.add(p.bg.bid);p.strokes.forEach(s=>s.tool==="image"&&ids.add(s.bid))})});
 dj.forEach((d,i)=>files.push({name:`docs/${String(i+1).padStart(5,"0")}.json`,data:j(d)}));let bi=0;
 for(const id of ids){const r=await getBlob(id);let data=r&&r.data;if(r&&!data&&r.chunks)data=await new Blob(r.chunks,{type:r.mime}).arrayBuffer();if(!data){warn.push("Missing file: "+id);continue}
  const meta={...r};delete meta.data;delete meta.chunks;delete meta.partial;const n=String(++bi).padStart(5,"0");files.push({name:`blobs/${n}.json`,data:j(meta)},{name:`blobs/${n}.bin`,data:new Uint8Array(data)})}
 files.unshift({name:"manifest.json",data:j({format:"inkpad-backup",version:1,app:"SweetNotes",created:new Date().toISOString(),folders:dj.filter(isF).length,notebooks:dj.filter(d=>!isF(d)).length,files:bi,warnings:warn})});return{files,warn}}
async function runBackup(items,label){const dls=await getDls();if(!dls){alert("Saving files isn\u2019t available in this view. Open the SweetNotes page on its own in a browser tab on claude.ai (not inside the editing preview), then try the backup again.");return}if(!items.length){alert("There is nothing to back up yet.");return}
 const busy=toast("Preparing backup\u2026");try{if(doc)await save();const {files,warn}=await collectBackup(items),blob=zipStore(files);busy.remove();
  await dls.save({filename:`sweetnotes-${(label||"backup").replace(/[^\w\- ]+/g,"").trim().slice(0,40)||"backup"}-${new Date().toISOString().slice(0,10)}.zip`,data:blob});
  if(warn.length)alert(`Backup saved, but ${warn.length} file(s) were missing and are not included.`)}catch(e){busy.remove();if(e&&e.code==="declined")return;alert((e&&e.message)||"Couldn\u2019t create the backup.")}}
async function backupDoc(){if(doc)await save();runBackup([doc],doc.title)}
function askChoice(msg,opts){return new Promise(res=>{let out=null;const d=el(`<dialog><p style="margin:0 0 12px;font-size:15px"></p><div style="display:flex;flex-direction:column;gap:6px"></div></dialog>`);$("p",d).textContent=msg;
 opts.forEach(([k,l],i)=>{const b=el(`<button type="button" class="${i===0?"pri":""}" style="justify-content:center"></button>`);b.textContent=l;b.onclick=()=>{out=k;d.close()};$("div",d).append(b)});d.onclose=()=>{d.remove();res(out)};document.body.append(d);d.showModal()})}
function pickBackup(){const f=el(`<input type="file" accept=".zip,application/zip" hidden>`);document.body.append(f);f.onchange=()=>{restoreBackup(f.files[0]);f.remove()};f.click()}
async function restoreBackup(file){if(!file)return;let busy=toast("Reading backup\u2026");
 try{if(file.size>2e9)throw new Error("That file is too large to restore in the browser.");
  const ents=await unzip(await file.arrayBuffer()),by={},dec=new TextDecoder();ents.forEach(e=>by[e.name]=e.data);
  const pj=n=>{try{return JSON.parse(dec.decode(by[n]))}catch(e){throw new Error(`The backup is damaged (${n} can\u2019t be read).`)}};
  if(!by["manifest.json"])throw new Error("This isn\u2019t a SweetNotes backup (no manifest found).");const mf=pj("manifest.json");
  if(mf.format!=="inkpad-backup")throw new Error("This isn\u2019t a SweetNotes backup.");if(!(mf.version>=1&&mf.version<=1))throw new Error("This backup was made by a newer version of SweetNotes. Update SweetNotes to restore it.");
  const docs=ents.filter(e=>/^docs\/\d+\.json$/.test(e.name)).map(e=>pj(e.name)),metas=ents.filter(e=>/^blobs\/\d+\.json$/.test(e.name)).map(e=>({meta:pj(e.name),bin:e.name.replace(/\.json$/,".bin")}));
  docs.forEach(d=>{if(!d||typeof d.id!=="string"||typeof d.title!=="string"||(d.kind!=="folder"&&!Array.isArray(d.pages)))throw new Error("The backup contains an invalid notebook entry.")});
  metas.forEach(m=>{if(!m.meta||typeof m.meta.id!=="string"||!by[m.bin])throw new Error("The backup is missing image, PDF or audio data.")});
  const existing=await allDocs(),have=new Set(existing.map(d=>d.id)),clash=docs.filter(d=>have.has(d.id));let mode="copy";busy.remove();busy=null;
  if(clash.length){mode=await askChoice(`${clash.length} item${clash.length>1?"s":""} in this backup already exist here. Existing items are never overwritten.`,[["copy","Keep both (import as copies)"],["skip","Skip the existing ones"],["cancel","Cancel"]]);if(!mode||mode==="cancel")return}
  busy=toast("Restoring\u2026");const take=docs.filter(d=>!(mode==="skip"&&have.has(d.id))),idm=new Map(),bm=new Map(),writes=[],used=new Set();
  take.forEach(d=>{if(have.has(d.id)){idm.set(d.id,uid());d.title=d.title+" (restored)"}if(isF(d))return;if(d.pdf)used.add(d.pdf.bid);if(d.cover&&d.cover.bid)used.add(d.cover.bid);(d.audio||[]).forEach(a=>used.add(a.id));d.pages.forEach(p=>{if(p.bg)used.add(p.bg.bid);p.strokes.forEach(s=>s.tool==="image"&&used.add(s.bid))})});
  for(const m of metas){if(!used.has(m.meta.id))continue;const ex=await getBlob(m.meta.id),data=by[m.bin];if(ex){if(ex.data&&ex.data.byteLength===data.length)continue;bm.set(m.meta.id,m.meta.id.split(":")[0]+":"+uid()+uid())}writes.push(m)}
  const have2=new Set(metas.map(m=>m.meta.id));let lost=0;for(const id of used)if(!have2.has(id)&&!(await getBlob(id)))lost++;
  const known=new Set(existing.map(d=>d.id)),out=take.map(d0=>{let s=JSON.stringify(d0);for(const [a,b] of [...idm,...bm])s=s.split(`"${a}"`).join(`"${b}"`);return JSON.parse(s)});out.forEach(d=>known.add(d.id));
  out.forEach(d=>{const k=isF(d)?"parent":"folder";if(d[k]&&!known.has(d[k]))d[k]=null});
  for(const m of writes)await putBlob({...m.meta,id:bm.get(m.meta.id)||m.meta.id,data:by[m.bin].slice().buffer});
  for(const d of out)await putDoc(migrateDoc(d));
  busy.remove();busy=null;const nb=out.filter(d=>!isF(d)).length,nf=out.length-nb,t=toast(`Restored ${nb} notebook${nb===1?"":"s"} and ${nf} folder${nf===1?"":"s"}${mode==="skip"&&clash.length?`, skipped ${clash.length} existing`:""}.`);setTimeout(()=>t.remove(),5000);showLibrary();if(lost)alert(`${lost} image, PDF or audio file${lost>1?"s":""} used by these notebooks ${lost>1?"were":"was"} missing from the backup, so ${lost>1?"they":"it"} can\u2019t be shown.`)}
 catch(e){if(busy)busy.remove();alert((e&&e.message)||"Couldn\u2019t restore that backup.")}}
/*BAK-END*/
