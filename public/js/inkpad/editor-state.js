"use strict";
/* editor state */
const S={tool:"pen",pen:{style:"fountain",size:2.2,color:INKS[1]},pencil:{size:1.6,color:INKS[0]},shape:{kind:"line",size:2,color:INKS[0],snap:true},text:{size:20,font:"sans",color:INKS[0]},hl:{size:4,color:HLS[0],alpha:.35},er:{size:14,mode:"part"},laser:{color:"#ef4444"},inp:{auto:true,stylusOnly:false,fingerDraw:true,fingerNav:true,pressure:true,curve:1,scribble:true,tilt:true,hover:true,tapUndo:true,pencilFirst:false,smooth:true,autoBeautify:false,autoText:false,fastEngine:false,lang:"auto",live:false}};try{Object.assign(S.inp,JSON.parse(localStorage.getItem("inkpad-inp")||"{}"))}catch(e){}
let zoom=1,manual=false,undo=[],redo=[],saveT=0,statusEl,curPage=0,popOpen=false,thT=0;
function openDoc(d,pi){doc=d;navigateParent("/notebook/"+encodeURIComponent(d.id));undo=[];redo=[];curPage=pi||0;popOpen=false;if(dark(d.paper)&&S.pen.color===INKS[0])S.pen.color="#ffffff";app.innerHTML="";
 const ed=el(`<div class="ed"><div class="top"><button id="bk">${ic("back")}<span>Library</span></button><button id="pt" aria-label="Toggle page sidebar">${ic("panel")}</button><input class="t" id="ti" aria-label="Notebook title"><span class="st" id="st" role="status">Saved</span><button id="un" aria-label="Undo">${ic("undo")}</button><button id="re" aria-label="Redo">${ic("redo")}</button><button id="zo" aria-label="Zoom out">${ic("minus")}</button><button id="zi" aria-label="Zoom in">${ic("plus")}</button><button id="mr" aria-label="More options">${ic("more")}</button></div><div class="tbw"><div class="tb" id="tb"></div><div id="pp"></div></div><div class="bd"><div class="ps" id="ps"></div><div class="desk" id="desk"></div></div></div>`);
 app.append(ed);statusEl=$("#sl");$("#ti").value=d.title;$("#ti").oninput=e=>{d.title=e.target.value.slice(0,80)||"Untitled notebook";schedule()};
 $("#bk").onclick=async()=>{closeText();if(REC.on)await stopRec();stopPlay();clearTimeout(saveT);await save();showLibrary()};$("#un").onclick=doUndo;$("#re").onclick=doRedo;
 $("#zo").onclick=()=>setZoom(zoom/1.2);$("#zi").onclick=()=>setZoom(zoom*1.2);
 $("#pt").onclick=()=>{$("#ps").classList.toggle("off")};$("#ps").addEventListener("transitionend",()=>{if(!manual){fit();applyZoom()}});
 if(innerWidth<=720)$("#ps").classList.add("off");
 $("#mr").onclick=e=>{const r=e.currentTarget.getBoundingClientRect();menu(r.right-180,r.bottom+4,[["Add page","plus",()=>pageOp("add",curPage)],["Duplicate page","copy",()=>pageOp("dup",curPage)],["Delete page","trash",()=>pageOp("del",curPage),1],["Paper template\u2026","file",paperDlg],["Input settings","edit",openInput],["Export as PDF","file",exportPdf],["Back up this notebook","download",backupDoc]])};
 buildTools();buildPages();recoverAudio(d);rgProbe();const DK=$("#desk");if(pi)setTimeout(()=>{const g=$$(".pg")[pi];g&&g.scrollIntoView()},60);DK.ondragover=e=>{if([...e.dataTransfer.types].includes("Files"))e.preventDefault()};DK.ondrop=e=>{const f=[...e.dataTransfer.files].filter(x=>x.type.startsWith("image/"));if(!f.length)return;e.preventDefault();let pt=null;$$("#desk canvas").forEach((c,i)=>{const r=c.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){curPage=i;pt=[(e.clientX-r.left)/zoom,(e.clientY-r.top)/zoom]}});addImages(f,pt)};$("#desk").onscroll=()=>{const dk=$("#desk"),m=dk.getBoundingClientRect().top+dk.clientHeight/2;let i=0;$$(".pg",dk).forEach((p,j)=>{if(p.getBoundingClientRect().top<=m)i=j});if(i!==curPage){curPage=i;markThumb()}}}
function fit(){const dk=$("#desk");zoom=Math.max(.4,Math.min(1.5,(dk.clientWidth-40)/PW))}
const setZoom=z=>{manual=true;zoom=Math.max(.4,Math.min(3,z));applyZoom()};
function styleCv(cv,pg){const H=pg?pgH(pg):PH;cv.style.width=PW*zoom+"px";cv.style.height=H*zoom+"px"}
function sizeCv(cv,pg){const H=pg?pgH(pg):PH;cv.width=Math.round(PW*zoom*dpr());cv.height=Math.round(H*zoom*dpr());styleCv(cv,pg)}
function applyZoom(){$$("#desk canvas").forEach((cv,i)=>{const pg=doc.pages[i];styleCv(cv,pg);if(cv._inkpadRendered===false)return;sizeCv(cv,pg);renderPage(cv,doc,pg)})}
function redrawAll(){$$("#desk canvas").forEach((cv,i)=>{if(cv._inkpadRendered!==false)renderPage(cv,doc,doc.pages[i])});thumbsSoon();if(ZW.on)zwDraw()}
function applyStoredInputSettings(){try{const value=JSON.parse(localStorage.getItem("inkpad-inp")||"{}");if(value&&typeof value==="object"&&!Array.isArray(value))Object.assign(S.inp,value)}catch(e){console.error("Could not reload input settings.",e)}if(doc){liveCancel();if(S.inp.live)setTool("pen");buildTools()}}
window.addEventListener("message",async e=>{if(e.source!==window.parent||e.origin!==location.origin)return;
 if(e.data?.type==="inkpad:test-fast"){testFast();return}
 if(e.data?.type!=="inkpad:route"||typeof e.data.path!=="string")return;
 applyStoredInputSettings();
 const path=e.data.path;
 if(path==="/library"){if(!doc)return;closeText();if(REC.on)await stopRec();stopPlay();clearTimeout(saveT);await save();showLibrary();return}
 const match=path.match(/^\/notebook\/([A-Za-z0-9_-]+)$/);if(!match||doc?.id===match[1])return;
 if(doc){clearTimeout(saveT);await save()}
 try{const d=await getDoc(match[1]);if(d&&!d.deleted&&!isF(d))openDoc(d);else showLibrary()}catch(err){console.error("Could not load notebook route.",err);toast("Could not open this notebook.")}
});
