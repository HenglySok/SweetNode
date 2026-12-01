"use strict";
/*PDF-START*/
let IO=null,PDFERR="";const PDFD=new Map(),PDFC=new Map(),PDFQ=[];let pdfBusy=0,PT=0;
const LIBS={pdfjs:{g:"pdfjsLib",urls:["https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js","https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js"],worker:["https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js","https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js"],name:"PDF.js"},lib:{g:"PDFLib",urls:["https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js","https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js"],name:"pdf-lib"}};
function loadScript(u){return new Promise((res,rej)=>{const s=document.createElement("script"),t=setTimeout(()=>{s.remove();rej(new Error("timeout"))},window.__libTimeout||20000);s.src=u;s.onload=()=>{clearTimeout(t);res()};s.onerror=()=>{clearTimeout(t);s.remove();rej(new Error("failed"))};document.head.append(s)})}
const LPR={};
function useLib(k){const C=LIBS[k];if(window[C.g])return Promise.resolve(window[C.g]);
 return LPR[k]||(LPR[k]=(async()=>{for(const u of C.urls){try{await loadScript(u);if(window[C.g]){if(k==="pdfjs")window.pdfjsLib.GlobalWorkerOptions.workerSrc=C.worker[C.urls.indexOf(u)];return window[C.g]}}catch(e){}}
  LPR[k]=null;throw new Error(`Couldn\u2019t load ${C.name} from cdnjs or jsDelivr. Check your connection and try again. PDF features need a connection the first time they are used.`)})())}
const toast=m=>{const t=el(`<div role="status" style="position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--pop);border:1px solid var(--line);box-shadow:var(--sh);padding:10px 16px;border-radius:12px;z-index:70"></div>`);t.textContent=m;document.body.append(t);return t};
function getPdf(bid){let p=PDFD.get(bid);if(!p){p=(async()=>{const lib=await useLib("pdfjs"),r=await getBlob(bid);if(!r)throw new Error("The PDF data for this notebook is missing.");return lib.getDocument({data:new Uint8Array(r.data.slice(0))}).promise})();p.catch(()=>PDFD.delete(bid));PDFD.set(bid,p)}return p}
function pdfBitmap(pg,cv){const b=pg.bg,key=b.bid+":"+b.i,e=PDFC.get(key),want=Math.min(1500,Math.max(cv.width,60)),ed=!!cv.dataset.ed;
 if(e){e.t=Date.now();if(e.w>=want*.85||e.w>=1500)return e.cv}
 if((!ed||pg._vis)&&!PDFQ.some(j=>j.key===key&&j.w>=want)){PDFQ.push({key,bid:b.bid,i:b.i,w:want,ed});pumpPdf()}
 return e?e.cv:null}
function pumpPdf(){while(pdfBusy<2&&PDFQ.length){PDFQ.sort((a,b)=>b.ed-a.ed);const j=PDFQ.shift();pdfBusy++;(async()=>{try{const d=await getPdf(j.bid),p=await d.getPage(j.i+1),v0=p.getViewport({scale:1}),vp=p.getViewport({scale:j.w/v0.width}),c=document.createElement("canvas");c.width=Math.round(vp.width);c.height=Math.round(vp.height);
  await p.render({canvasContext:c.getContext("2d"),viewport:vp}).promise;PDFC.set(j.key,{cv:c,w:c.width,t:Date.now()});PDFERR="";if(PDFC.size>14){const old=[...PDFC.entries()].sort((a,b)=>a[1].t-b[1].t)[0][0];PDFC.delete(old)}
  clearTimeout(PT);PT=setTimeout(()=>{if(doc){redrawAll();thumbsSoon()}else showLibrary()},60)}catch(e){PDFERR=String(e&&e.message||e)}finally{pdfBusy--;pumpPdf()}})()}}
function pdfBackdrop(c,pg,cv){const H=pgH(pg),bm=pdfBitmap(pg,cv);c.fillStyle="#fff";c.fillRect(0,0,PW,H);if(bm)c.drawImage(bm,0,0,PW,H);else if(PDFERR){c.fillStyle="#888";c.font="20px sans-serif";c.fillText("Couldn\u2019t render this PDF page",40,60)}}
function pickPdf(){const f=el(`<input type="file" accept=".pdf,application/pdf" hidden>`);document.body.append(f);f.onchange=()=>{importPdf(f.files[0]);f.remove()};f.click()}
async function importPdf(file){if(!file)return;if(file.size>80e6){alert("PDFs over 80 MB aren\u2019t supported.");return}const busy=toast("Importing PDF\u2026");
 try{const lib=await useLib("pdfjs");await useLib("lib");const buf=await file.arrayBuffer();
  if(String.fromCharCode(...new Uint8Array(buf,0,5))!=="%PDF-")throw new Error("That file isn\u2019t a PDF.");
  const pd=await lib.getDocument({data:new Uint8Array(buf.slice(0))}).promise,bid="pdf:"+uid()+uid(),pages=[];let rotated=false;
  for(let i=1;i<=pd.numPages;i++){const p=await pd.getPage(i),v=p.getViewport({scale:1});if(p.rotate%360)rotated=true;pages.push({id:uid(),strokes:[],h:Math.round(PW*v.height/v.width*100)/100,bg:{k:"pdf",bid,i:i-1}})}
  await putBlob({id:bid,type:"pdf",mime:"application/pdf",data:buf,name:file.name,pages:pd.numPages,created:Date.now()});
  const d={id:uid(),title:file.name.replace(/\.pdf$/i,"").slice(0,80)||"PDF",tpl:"blank",paper:"#ffffff",created:Date.now(),modified:Date.now(),v:3,fav:false,deleted:false,folder:L.nav==="docs"&&!L.q?L.folder:null,pdf:{bid,name:file.name,n:pd.numPages},pages};
  await putDoc(d);busy.remove();openDoc(d);if(rotated)alert("Some pages in this PDF are rotated. You can annotate them, but exported annotations on rotated pages may be misaligned.")}
 catch(e){busy.remove();alert(e.message||"Couldn\u2019t import that PDF.")}}
async function exportPdf(){if(!doc)return;const dls=await getDls();
 if(!dls){alert("Saving files isn\u2019t available in this view. Open the SweetNotes page on its own in a browser tab on claude.ai (not inside the editing preview), then try the export again.");return}
 closeText();const busy=toast("Exporting PDF\u2026"),K=2.5,warn=[];
 try{const {PDFDocument}=await useLib("lib"),out=await PDFDocument.create();let src=null;
  if(doc.pdf){const r=await getBlob(doc.pdf.bid);if(!r)throw new Error("The original PDF is missing, so this notebook can\u2019t be exported with it.");src=await PDFDocument.load(r.data,{ignoreEncryption:true})}
  const bids=new Set();doc.pages.forEach(p=>p.strokes.forEach(s=>s.tool==="image"&&bids.add(s.bid)));
  await Promise.all([...bids].map(b=>new Promise(r=>{let n=0;const t=()=>{if(getImg(b)||n++>80)r();else setTimeout(t,50)};t()})));
  const snap=async cv=>new Uint8Array(await new Promise(r=>cv.toBlob(r,"image/png")).then(b=>b.arrayBuffer()));
  for(let n=0;n<doc.pages.length;n++){const pg=doc.pages[n],H=pgH(pg),cv=document.createElement("canvas");cv.width=Math.round(PW*K);cv.height=Math.round(H*K);let page;
   if(pg.bg&&src){const [cp]=await out.copyPages(src,[pg.bg.i]);page=out.addPage(cp);if(cp.getRotation().angle%360)warn.push(n+1);
    if(pg.strokes.length){const c=cv.getContext("2d");c.setTransform(K,0,0,K,0,0);pg.strokes.forEach(s=>drawStroke(c,s));const img=await out.embedPng(await snap(cv)),{width:w,height:h}=page.getSize();page.drawImage(img,{x:0,y:0,width:w,height:h})}}
   else{page=out.addPage([595.28,Math.round(595.28*H/PW*100)/100]);renderPage(cv,doc,pg);const img=await out.embedPng(await snap(cv));page.drawImage(img,{x:0,y:0,width:page.getWidth(),height:page.getHeight()})}}
  const bytes=await out.save();busy.remove();
  await dls.save({filename:((doc.title.replace(/[^\w\- ]+/g,"").trim())||"notebook")+".pdf",data:bytes});
  if(warn.length)alert(`Pages ${warn.join(", ")} are rotated in the original PDF, so annotations on them may be misaligned.`)}
 catch(e){busy.remove();if(e&&e.code==="declined")return;alert((e&&e.message)||"Couldn\u2019t export the PDF.")}}
/*PDF-END*/
