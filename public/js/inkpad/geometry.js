"use strict";
/*GEO-START*/
let PGN=null,PRray=null;const PR={on:false,cx:0,cy:0,ang:0,r:150,step:5};
function polyFinish(){if(!PGN||PGN.pts.length<3){PGN=null;redrawAll();return}const pg=PGN.page,s={id:uid(),tool:"shape",kind:"poly",color:S.shape.color,size:S.shape.size,v:PGN.pts.map(q=>[q[0],q[1]])};s.pts=outline(s);PGN=null;pg.strokes.push(s);push({t:"add",page:pg.id,stroke:s});selPick(pg,[s])}
function polyClick(p,page){const now=performance.now();if(PGN&&PGN.page!==page)PGN=null;if(!PGN){PGN={page,pts:[[p[0],p[1]]],cur:null,t:now};return}
 const f=PGN.pts[0],l=PGN.pts[PGN.pts.length-1];if(PGN.pts.length>=3&&Math.hypot(p[0]-f[0],p[1]-f[1])<16/zoom){polyFinish();return}
 if(Math.hypot(p[0]-l[0],p[1]-l[1])<8/zoom&&now-PGN.t<400){polyFinish();return}PGN.pts.push([p[0],p[1]]);PGN.t=now}
function PRset(e){if(!PR.on||/^(er|laser|lasso|text)$/.test(S.tool))return;const A=PR.ang,d=[Math.cos(A),Math.sin(A)],n=[Math.sin(A),-Math.cos(A)],c=[PR.cx,PR.cy],r=PR.r,v=[e.clientX-c[0],e.clientY-c[1]],al=v[0]*d[0]+v[1]*d[1],up=v[0]*n[0]+v[1]*n[1],dist=Math.hypot(v[0],v[1]);
 if(dist<22&&S.tool!=="hl"){PRray={cx:c[0],cy:c[1]};RL={f:(X,Y)=>[X,Y]};return}
 if(Math.abs(up)<24&&Math.abs(al)<=r+20){RL={f:(X,Y)=>{const t=(X-c[0])*d[0]+(Y-c[1])*d[1];return[c[0]+d[0]*t,c[1]+d[1]*t]}};return}
 if(Math.abs(dist-r)<28&&up>-24)RL={f:(X,Y)=>{const vx=X-c[0],vy=Y-c[1],m=Math.hypot(vx,vy)||1;return[c[0]+vx/m*r,c[1]+vy/m*r]}}}
function protUI(){$("#prot")?.remove();$("#protctl")?.remove();if(!PR.on)return;const D=$("#desk").getBoundingClientRect(),r=PR.r,c=r+20,S2=2*c;if(!PR.cx){PR.cx=D.left+D.width/2;PR.cy=D.top+D.height/2}
 let tk="";for(let a=0;a<=180;a+=5){const L=a%30===0?22:a%10===0?14:8,co=Math.cos(a*Math.PI/180),si=Math.sin(a*Math.PI/180);tk+=`<line x1="${c+r*co}" y1="${c-r*si}" x2="${c+(r-L)*co}" y2="${c-(r-L)*si}"/>`;if(a%30===0)tk+=`<text x="${c+(r-36)*co}" y="${c-(r-36)*si+4}" text-anchor="middle" stroke="none">${a}</text>`}
 const box=el(`<div id="prot"><svg width="${S2}" height="${S2}" viewBox="0 0 ${S2} ${S2}" aria-hidden="true"><path d="M${c-r} ${c}A${r} ${r} 0 0 1 ${c+r} ${c}Z" fill="rgba(255,214,90,.4)" stroke="#5a4600"/><g stroke="#5a4600" stroke-width="1" fill="#5a4600" font-size="11">${tk}</g></svg><b class="rh" data-k="pm" title="Drag to move" style="left:${c-16}px;top:${c+24}px"></b><b class="rh" data-k="pr" title="Drag to rotate" style="left:${c+r+4}px;top:${c-16}px"></b></div>`),
  place=()=>{box.style.cssText=`left:${PR.cx-c}px;top:${PR.cy-c}px;width:${S2}px;height:${S2}px;transform:rotate(${PR.ang}rad)`;ctl.style.left=(PR.cx+20)+"px";ctl.style.top=(PR.cy+26)+"px"};const ctl=el(`<div id="protctl" style="position:fixed;z-index:16"><select aria-label="Angle snap" title="Snap the angle you draw" style="padding:2px 4px"><option value="0">Snap: off</option><option value="1">Snap 1\u00b0</option><option value="5">Snap 5\u00b0</option><option value="15">Snap 15\u00b0</option><option value="45">Snap 45\u00b0</option></select></div>`);$("select",ctl).value=String(PR.step);$("select",ctl).onchange=e=>{PR.step=+e.target.value};document.body.append(box,ctl);place();
 box.onpointerdown=e=>{const k=e.target.dataset.k;if(!k)return;e.target.setPointerCapture(e.pointerId);box._k=k;box._o=[e.clientX-PR.cx,e.clientY-PR.cy];e.preventDefault()};
 box.onpointermove=e=>{if(!box._k)return;if(box._k==="pm"){PR.cx=e.clientX-box._o[0];PR.cy=e.clientY-box._o[1]}else PR.ang=Math.atan2(e.clientY-PR.cy,e.clientX-PR.cx);place()};box.onpointerup=box.onpointercancel=()=>{box._k=null}}
/*GEO-END*/
