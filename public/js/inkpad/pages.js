"use strict";
/* pages + thumbnails */
const dirtyThumbs=new Set();
function buildPages(){clearTimeout(thT);dirtyThumbs.clear();const dk=$("#desk");dk.innerHTML="";if(!manual)fit();if(IO)IO.disconnect();IO=window.IntersectionObserver?new IntersectionObserver(es=>es.forEach(e=>{const cv=e.target,pg=cv._pg;if(!pg)return;pg._vis=e.isIntersecting;
  if(e.isIntersecting&&!cv._inkpadRendered){sizeCv(cv,pg);renderPage(cv,doc,pg)}
  else if(!e.isIntersecting&&cv._inkpadRendered&&!cv._drawing){cv.width=1;cv.height=1;cv._inkpadRendered=false}
 }),{root:$("#desk"),rootMargin:"800px 0px"}):null;
 doc.pages.forEach(pg=>{const w=el(`<div class="pg"><canvas></canvas></div>`),cv=$("canvas",w);cv.dataset.ed=1;cv._pg=pg;styleCv(cv,pg);
  if(IO){cv.width=1;cv.height=1;cv._inkpadRendered=false;IO.observe(cv)}else{pg._vis=true;sizeCv(cv,pg);renderPage(cv,doc,pg)}
  attach(cv,pg);dk.append(w)});buildThumbs()}
function buildThumbs(){const ps=$("#ps");ps.innerHTML="";const ab=el(`<button style="width:100%;justify-content:center;margin-bottom:8px">${ic("plus",16)}<span>Add page</span></button>`);ab.onclick=()=>pageOp("add",doc.pages.length-1);ps.append(ab);
 doc.pages.forEach((pg,i)=>{const t=el(`<div class="th ${i===curPage?"on":""}" draggable="true" tabindex="0" aria-label="Page ${i+1}"></div>`);t.append(thumb(doc,pg,96),el(`<small>${i+1}</small>`));
  t.onclick=()=>{curPage=i;markThumb();$$(".pg")[i].scrollIntoView({behavior:"smooth",block:"start"})};
  t.oncontextmenu=e=>{e.preventDefault();menu(e.clientX,e.clientY,[["Add page after","plus",()=>pageOp("add",i)],["Duplicate","copy",()=>pageOp("dup",i)],["Move up","back",()=>pageOp("up",i)],["Delete","trash",()=>pageOp("del",i),1]])};
  t.ondragstart=e=>{e.dataTransfer.setData("text/plain",i)};t.ondragover=e=>{e.preventDefault();t.classList.add("dr")};t.ondragleave=()=>t.classList.remove("dr");
  t.ondrop=e=>{e.preventDefault();const f=+e.dataTransfer.getData("text/plain");if(f===i)return;const [m]=doc.pages.splice(f,1);doc.pages.splice(i,0,m);curPage=i;undo=[];redo=[];buildPages();schedule()};ps.append(t)})}
const markThumb=()=>$$(".th").forEach((t,i)=>t.classList.toggle("on",i===curPage));
function thumbsSoon(pg){if(!doc)return;if(pg)dirtyThumbs.add(pg);else doc.pages.forEach(p=>dirtyThumbs.add(p));clearTimeout(thT);const owner=doc;thT=setTimeout(()=>{if(doc!==owner||!$("#ps")){dirtyThumbs.clear();return}const thumbs=$$(".th");dirtyThumbs.forEach(page=>{const i=doc.pages.indexOf(page),t=thumbs[i],old=t&&$("canvas",t);if(i>=0&&old)t.replaceChild(thumb(doc,page,96),old)});dirtyThumbs.clear()},300)}
async function pageOp(a,i){const p=doc.pages;
 if(a==="add")p.splice(i+1,0,{id:uid(),strokes:[],...(p[i]&&p[i].bg?{h:p[i].h}:{})});if(a==="dup")p.splice(i+1,0,JSON.parse(JSON.stringify({...p[i],id:uid()})));
 if(a==="up"&&i>0)[p[i-1],p[i]]=[p[i],p[i-1]];
 if(a==="del"){if(p.length===1){alert("A notebook needs at least one page.");return}if(!await askOk("Delete this page and its writing?"))return;p.splice(i,1)}
 curPage=Math.min(a==="add"||a==="dup"?i+1:i,p.length-1);undo=[];redo=[];buildPages();schedule()}
