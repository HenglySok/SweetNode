"use strict";
/*ZW-START*/
const ZW={on:false,page:null,pi:0,x:40,y:40,w:300,h:100,x0:40,auto:true,cw:1024,ch:240,k:{sx:3,sy:3,ox:0,oy:0},cv:null};
function zwClamp(){const Hp=pgH(ZW.page);ZW.w=Math.max(80,Math.min(PW,ZW.w));ZW.h=ZW.w*ZW.ch/ZW.cw;if(ZW.h>Hp){ZW.h=Hp;ZW.w=ZW.h*ZW.cw/ZW.ch}ZW.x=Math.max(0,Math.min(PW-ZW.w,ZW.x));ZW.y=Math.max(0,Math.min(Hp-ZW.h,ZW.y));ZW.k.sx=ZW.k.sy=ZW.cw/ZW.w;ZW.k.ox=ZW.x;ZW.k.oy=ZW.y}
function zwRender(live){const cv=ZW.cv,c=cv.getContext("2d"),sx=ZW.k.sx,pg=ZW.page,d=dpr();c.setTransform(d,0,0,d,0,0);c.fillStyle="#fff";c.fillRect(0,0,ZW.cw,ZW.ch);c.save();c.scale(sx,sx);c.translate(-ZW.x,-ZW.y);
 if(pg.bg&&pg.bg.k==="pdf"){pg._vis=true;pdfBackdrop(c,pg,{width:Math.min(1500,PW*sx*d),dataset:{ed:1}})}else drawBg(c,doc.paper,doc.tpl);
 pg.strokes.forEach(s=>drawStroke(c,s));if(live)drawStroke(c,live);c.restore();c.strokeStyle="rgba(47,123,246,.35)";c.lineWidth=1;c.beginPath();c.moveTo(0,ZW.ch*.66);c.lineTo(ZW.cw,ZW.ch*.66);c.stroke();return c}
function zwDraw(){if(!ZW.on)return;zwClamp();zwRender();const cv=$$("#desk canvas")[ZW.pi];if(cv)renderPage(cv,doc,ZW.page)}
function zwEnsure(){const D=$("#desk"),cv=$$("#desk canvas")[ZW.pi];if(!D||!cv)return;const dr=D.getBoundingClientRect(),cr=cv.getBoundingClientRect(),top=cr.top-dr.top+D.scrollTop+ZW.y*zoom,vis=D.clientHeight-(ZW.ch+60);if(top<D.scrollTop+10||top+ZW.h*zoom>D.scrollTop+Math.max(120,vis))D.scrollTop=Math.max(0,top-50)}
function zwMove(f){f();zwDraw();zwEnsure()}
function zwSetW(w){ZW.w=w;zwDraw()}
function zwNewLine(){const y0=ZW.y;zwMove(()=>{ZW.x=ZW.x0;ZW.y+=ZW.h*.85});zwClamp();if(ZW.y<=y0+1){const t=toast("End of the page. Add a page to keep writing.");setTimeout(()=>t.remove(),2500)}}
function zwCommit(st){if(!ZW.auto||st.tool==="shape")return;let mx=-1e9;(st.pts||[]).forEach(q=>{mx=Math.max(mx,q[0])});if(mx<0)return;
 if(mx>ZW.x+.72*ZW.w){const nx=Math.min(PW-ZW.w,mx-.3*ZW.w);if(nx>ZW.x+1){ZW.x=nx;zwDraw()}else if(mx>PW-.12*ZW.w){ZW.x=ZW.x0;ZW.y+=ZW.h*.85;zwDraw();zwEnsure()}}}
function zwToolMsg(){if($("#zwmsg"))return;const t=toast("Handwriting focus works with the pen, pencil, highlighter and eraser. Choose one of them.");t.id="zwmsg";setTimeout(()=>t.remove(),2500)}
function zwClose(quiet){const p=$("#zw");if(p)p.remove();const D=$("#desk");if(D)D.style.paddingBottom="";const was=ZW.on;ZW.on=false;ZW.cv=null;if(!quiet&&doc&&was){redrawAll();buildTools()}}
function zwToggle(){if(ZW.on)zwClose();else zwOpen();if(doc)buildTools()}
function zwOpen(){if(!doc)return;const pg=doc.pages[curPage],W=Math.max(320,innerWidth||1024),H=Math.max(220,Math.min(420,Math.round((innerHeight||768)*.38))),tb=46,cv=document.createElement("canvas"),panel=el(`<div id="zw" role="region" aria-label="Handwriting focus"><div class="zwb"></div></div>`);
 Object.assign(ZW,{on:true,page:pg,pi:curPage,cw:W,ch:H-tb,cv});const cs=$$("#desk canvas")[curPage],dk=$("#desk").getBoundingClientRect(),cr=cs.getBoundingClientRect();
 ZW.w=300;ZW.x=ZW.x0=40;ZW.y=Math.max(20,(Math.max(dk.top,cr.top)-cr.top)/zoom+50);
 cv.width=Math.round(W*dpr());cv.height=Math.round((H-tb)*dpr());cv.style.width=W+"px";cv.style.height=(H-tb)+"px";cv.className="zwc";cv._k=ZW.k;cv._render=zwRender;cv._commit=zwCommit;
 const bar=$(".zwb",panel),ib=(i,l,f)=>{const b=el(`<button type="button" title="${l}" aria-label="${l}">${ic(i,20)}</button>`);b.onclick=f;return b};
 bar.append(ib("indent","Indent",()=>zwMove(()=>{ZW.x+=40})),ib("outdent","Outdent",()=>zwMove(()=>{ZW.x-=40})),el(`<span style="flex:1"></span>`),
  ib("arrowl","Move the window left",()=>zwMove(()=>{ZW.x-=ZW.w*.6})),ib("arrowr","Move the window right",()=>zwMove(()=>{ZW.x+=ZW.w*.6})),ib("ret","New line",zwNewLine),ib("xx","Close handwriting focus",()=>zwToggle()),
  ib("more","Handwriting focus options",e=>{const r=e.currentTarget.getBoundingClientRect();menu(Math.max(8,r.right-230),Math.max(8,r.top-150),[["Zoom: high (small window)","focus",()=>zwSetW(220)],["Zoom: medium","focus",()=>zwSetW(300)],["Zoom: low (large window)","focus",()=>zwSetW(420)],[ZW.auto?"Turn off auto-advance":"Turn on auto-advance","focus",()=>{ZW.auto=!ZW.auto}]])}));
 panel.style.height=H+"px";panel.append(cv);document.body.append(panel);$("#desk").style.paddingBottom=(H+40)+"px";attach(cv,pg);zwDraw();zwEnsure()}
/*ZW-END*/
