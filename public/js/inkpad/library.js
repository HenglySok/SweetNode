"use strict";
/* menus */
let menuEl=null;const closeMenu=()=>{menuEl&&menuEl.remove();menuEl=null};
function menu(x,y,items){closeMenu();menuEl=el(`<div class="menu" role="menu"></div>`);items.forEach(([l,i,f,red])=>{const b=el(`<button role="menuitem" class="${red?"rd":""}">${ic(i,16)}<span>${l}</span></button>`);b.onclick=()=>{closeMenu();f()};menuEl.append(b)});
 document.body.append(menuEl);const r=menuEl.getBoundingClientRect();menuEl.style.left=Math.min(x,innerWidth-r.width-8)+"px";menuEl.style.top=Math.min(y,innerHeight-r.height-8)+"px"}
addEventListener("pointerdown",e=>{if(menuEl&&!menuEl.contains(e.target))closeMenu()},true);
/* library */
const app=$("#app");let doc=null,L={folder:null,nav:"docs",view:"grid",sort:"modified",q:""},theme="auto";
const NAVS=[["recents","clock","Recents"],["fav","star","Favorites"],["docs","file","Documents"],["trash","trash","Trash"]];
const isF=d=>d.kind==="folder",parentOf=d=>isF(d)?d.parent:d.folder;
function descs(all,id){const out=[],walk=i=>all.forEach(d=>{if(parentOf(d)===i&&d.id!==i){out.push(d);if(isF(d))walk(d.id)}});walk(id);return out}
function pathOf(all,id){const p=[];let c=all.find(d=>d.id===id),n=0;while(c&&n++<60){p.unshift(c);const pid=c.parent;c=all.find(d=>d.id===pid)}return p}
function searchHits(d,q){const h=[];(d.pages||[]).forEach((p,i)=>p.strokes.forEach(s=>{if(s.tool==="text"&&s.text){const t=s.text.toLowerCase(),k=t.indexOf(q);if(k>=0)h.push({page:i,snip:s.text.slice(Math.max(0,k-20),k+q.length+30).replace(/\s+/g," ")})}}));return h}
async function setDeleted(all,item,flag){for(const x of [item,...(isF(item)?descs(all,item.id):[])]){x.deleted=flag;x.modified=Date.now();await putDoc(x)}
 if(!flag){const par=parentOf(item);if(par&&!all.some(d=>d.id===par&&!d.deleted)){if(isF(item))item.parent=null;else item.folder=null;await putDoc(item)}}}
async function moveItem(all,item,target){if(!item||parentOf(item)===target)return;
 if(isF(item)&&(target===item.id||descs(all,item.id).some(x=>x.id===target))){alert("A folder can\u2019t be moved into itself.");return}
 if(isF(item))item.parent=target;else item.folder=target;item.modified=Date.now();await putDoc(item);showLibrary()}
