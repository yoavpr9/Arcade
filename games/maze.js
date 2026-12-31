// Electrode maze: one continuous wire that bends through a 3D box, a ring for each player at its two ends.
// Touching the wire or dropping the ring shocks, and the ring stays where it is. The fifth shock sends it back to its start.
// The game ends when the two rings touch, anywhere on the wire.
(window.ARCADE=window.ARCADE||{}).maze=X=>{
  const {THREE,V,std,add,tex,clamp,rnd,pick,beep,sparks,hands,S,HEAD}=X;
  const TOL=.5,ZW=.25,GRAB=1,ZAP=1500,LIVES=5,SLIP=140,DROP=350;// ring clearance, weight of depth errors, grab distance, shock ms, shocks until the ring goes home, grace ms for a slip and for an opened hand
  const W=4,HY=1.95,HZ=1.35,g=new THREE.Group();g.position.set(0,-.22,0);g.scale.setScalar(.95);g.rotation.set(.2,-.16,0);
  {// clear acrylic box with blue edges
    const b=new THREE.BoxGeometry(2*W+.5,2*HY+.5,2*HZ+.7);g.add(new THREE.LineSegments(new THREE.EdgesGeometry(b),new THREE.LineBasicMaterial({color:'#4fb8ff',transparent:true,opacity:.7,fog:false})));
    add(b,new THREE.MeshBasicMaterial({color:'#1b86d8',transparent:true,opacity:.045,side:THREE.BackSide,depthWrite:false,fog:false}),0,0,0,g);
    const t=tex(128,128,x=>{x.fillStyle='#0e3f69';x.fillRect(0,0,128,128);x.strokeStyle='#3aa0ea';x.lineWidth=3;x.strokeRect(0,0,128,128);},true);t.repeat.set(9,4);
    const f=add(new THREE.PlaneGeometry(2*W+.5,2*HZ+.7),std('#ffffff',{map:t,roughness:.7,fog:false}),0,-HY-.25,0,g);f.rotation.x=-Math.PI/2;f.receiveShadow=true;}
  const white=new THREE.Color('#ffffff'),steel=std('#c9d0da',{metalness:.85,roughness:.22,emissive:'#51606f',emissiveIntensity:.45,fog:false});let wire=null,pts=[],tan=[],ds=.04,best=[0,0];
  const GLOW=['#ff1e2d','#1f6bff'],halo=tex(128,128,x=>{const q=x.createRadialGradient(64,64,10,64,64,64);q.addColorStop(0,'rgba(255,255,255,.55)');q.addColorStop(.5,'rgba(255,255,255,.16)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,128,128);});
  const rings=hands.map(H=>{const c=GLOW[H.i],q=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:c,fog:false}),r=add(new THREE.TorusGeometry(.48,.042,14,48),m,0,0,0,q),h=new THREE.Group(),am=o=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),au=[[.075,.4],[.12,.18]].map(([w,o])=>add(new THREE.TorusGeometry(.48,w,14,48),am(o),0,0,0,r)),hl=new THREE.Sprite(new THREE.SpriteMaterial({map:halo,color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})),li=new THREE.PointLight(c,5,4.5,1.4);hl.scale.setScalar(1.9);q.add(hl,li);
    add(new THREE.CylinderGeometry(.035,.035,.3,8),steel,0,.61,0,h);const k=add(new THREE.CylinderGeometry(.1,.085,.55,14),std('#23262e',{roughness:.45,fog:false}),0,1.01,0,h);k.castShadow=true;[-.17,.17].forEach(y=>add(new THREE.CylinderGeometry(.103,.103,.045,16),m,0,1.01+y,0,h));q.add(h);g.add(q);
    return {H,q,m,r,h,au,hl,li,n:0,vis:V(0,0,0),off:V(0,0,0),pos:V(0,0,0),hd:V(0,-1,0),held:false,zap:0,shocks:0,offT:0,openT:0,dots:[]};});
  const arcs=Array.from({length:9},()=>{const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(27),3));const o=new THREE.Line(e,new THREE.LineBasicMaterial({color:'#c4ecff',transparent:true,opacity:.95,blending:THREE.AdditiveBlending,fog:false}));o.frustumCulled=false;g.add(o);const l=new THREE.Sprite(new THREE.SpriteMaterial({map:halo,color:'#7cc8ff',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));l.scale.setScalar(.75);g.add(l);return {o,l,t:0,i:-1};});
  // straight pieces that only slant: no turn is sharper than 50 degrees, and none leans more than 50 degrees off the way across
  function path(){
    const MAX=50*Math.PI/180,N=9;let p;
    for(let go=0;go<400;go++){
      p=[V(W-.05,rnd(-.6,1),0)];let d=V(-1,0,0),ok=true;p.push(p[0].clone().addScaledVector(d,.75));
      for(let i=1;i<N&&ok;i++){ok=false;const a=p[p.length-1],left=a.x+W-.05,dx=i===N-1?left:Math.min(left,rnd(.7,1.05)*left/(N-i));
        for(let k=0;k<60;k++){const n=(i===N-1?V(-1,0,0):V(-1,rnd(-1.15,1.15),rnd(-.75,.75))).normalize(),t=n.angleTo(d);if(t>MAX||(i<N-1&&(t<.5||Math.acos(-n.x)>MAX)))continue;const e=a.clone().addScaledVector(n,dx/-n.x);if(Math.abs(e.y)>1.45||Math.abs(e.z)>1.05)continue;p.push(e);d=n;ok=true;break;}}
      let flips=0,last=0;for(let i=1;i<p.length;i++){const s=Math.sign(Math.round((p[i].y-p[i-1].y)*20));if(s&&last&&s!==last)flips++;if(s)last=s;}
      if(ok&&flips>=(go<300?3:1)&&Math.max(...p.map(q=>q.y))-Math.min(...p.map(q=>q.y))>(go<300?1.9:1.2))break;
    }
    const c=new THREE.CurvePath();let a=p[0];for(let i=1;i<p.length-1;i++){const u=p[i].clone().sub(p[i-1]),v=p[i+1].clone().sub(p[i]),r=Math.min(.17,u.length()*.45,v.length()*.45),s=p[i].clone().addScaledVector(u.normalize(),-r),e=p[i].clone().addScaledVector(v.normalize(),r);c.add(new THREE.LineCurve3(a,s));c.add(new THREE.QuadraticBezierCurve3(s,p[i],e));a=e;}c.add(new THREE.LineCurve3(a,p[p.length-1]));G.corners=p;return c;
  }
  const endIx=r=>r.H.i?pts.length-1-10:10,wd=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z-b.z)*ZW);
  const rest=r=>pts[r.n].clone().add(V(0,Math.abs(tan[r.n].y)>.7?0:-.4,0));// a free ring hangs on the wire
  const handle=r=>r.pos.clone().addScaledVector(r.hd,.98);
  function zap(r,now){
    r.held=false;if(r.H.item===r){r.H.item=null;r.H.used=false;}r.zap=now+ZAP;r.offT=r.openT=0;r.shocks++;const home=r.shocks>=LIVES;
    sparks(g.localToWorld(r.pos.clone()),70,'#aee6ff',4.5);sparks(g.localToWorld(r.pos.clone()),30,'#ff5a5a',3);X.shock([r.H]);HEAD.glitch=1.2;
    if(home){r.shocks=0;r.n=endIx(r);best[r.H.i]=0;[500,380,280].forEach((f,i)=>beep(f,.1,.5+i*.08,'triangle'));X.shout('insane',0);}else X.shout('ouch',3500);
  }
  const G={id:'maze',group:g,fog:[10.4,16],face:[2.35,-3.4,.1],world:true,handSize:.6,xr:[[-W,W],[-W,W]],yr:[-HY-.9,HY],zr:[-HZ,HZ],rings,get wire(){return {pts,tan,ds};},
    toWorld:H=>g.localToWorld(V(H.x,H.y,H.z)),
    build(){
      if(wire){g.remove(wire);wire.traverse(o=>o.geometry&&o.geometry.dispose());}wire=new THREE.Group();g.add(wire);
      const c=path(),len=c.getLength();c.arcLengthDivisions=400;const n=Math.round(len/.04);pts=c.getSpacedPoints(n);ds=len/n;tan=pts.map((p,i)=>pts[Math.min(n,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize());
      const t=add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.filter((_,i)=>i%3===0||i===n)),Math.round(n*.8),.055,10),steel,0,0,0,wire);t.castShadow=true;
      [0,n].forEach((i,k)=>{const p=pts[i],h=p.y+HY+.25;add(new THREE.CylinderGeometry(.055,.055,h,10),steel,p.x,p.y-h/2,p.z,wire);add(new THREE.SphereGeometry(.1,14,10),steel,p.x,p.y,p.z,wire);add(new THREE.CylinderGeometry(.34,.4,.16,28),std(GLOW[k],{emissive:GLOW[k],emissiveIntensity:.35,fog:false}),p.x,-HY-.17,p.z,wire);
        rings[k].dots=Array.from({length:LIVES},(_,j)=>{const a=(j-2)*.42;return add(new THREE.SphereGeometry(.05,10,8),new THREE.MeshBasicMaterial({color:'#fff',fog:false}),p.x+Math.sin(a)*.42,-HY-.12,p.z+Math.cos(a)*.42,wire);});// a light for each shock that is left
     });
      rings.forEach(r=>{r.n=endIx(r);r.pos.copy(rest(r));r.held=false;r.zap=0;r.shocks=r.offT=r.openT=0;r.hd.set(0,-1,0);});best=[0,0];
    },
    clear(){},onStop(){rings.forEach(r=>r.held=false);},
    step(now,dt,inside){
      rings.forEach(r=>{
        const H=r.H,h=V(H.x,H.y,H.z);
        if(r.held){
          if(!H.grip||!H.in){r.openT=r.openT||now;if(!H.in||now-r.openT>DROP){zap(r,now);return;}}else r.openT=0;
          const want=h.clone().add(r.off);want.z=pts[r.n].z+(want.z-pts[r.n].z)*.35;r.pos.lerp(want,1-Math.exp(-dt*20));
          const o=rings[1-H.i],w=Math.round(1.3/ds);let b=r.n,m=1e9;for(let i=Math.max(0,r.n-w);i<=Math.min(pts.length-1,r.n+w);i++){if(H.i?i<=o.n+4:i>=o.n-4)continue;const d=wd(pts[i],r.pos);if(d<m){m=d;b=i;}}
          if(m<=TOL)r.n=b;if(m>TOL&&m<1e8){r.offT=r.offT||now;if(now-r.offT>SLIP){zap(r,now);return;}}else r.offT=0;
          const run=Math.abs(b-endIx(r))*ds;if(run>best[H.i]+1.4){best[H.i]=run;X.advance();}
          return;
        }
        if(now<r.zap)return;
        if(!H.grip){H.used=false;return;}if(H.used||!H.in||H.item)return;
        H.used=true;// only a fist that closes next to the ring grabs it
        if(Math.min(wd(handle(r),h),wd(r.pos,h))<GRAB){r.held=true;H.item=r;r.pos.copy(pts[r.n]);r.off.copy(r.pos).sub(h);beep(620,.08);beep(930,.1,.07);}
      });
      const [a,b]=rings,gap=(b.n-a.n)*ds;if((a.held||b.held)&&gap<.7){sparks(g.localToWorld(a.pos.clone()),90,'#fff2a8',5);X.win();}
    },
    draw(now,dt){
      rings.forEach(r=>{
        const z=now<r.zap,t=tan[r.n];if(!r.held)r.pos.lerp(rest(r),1-Math.exp(-dt*7));
        r.dots.forEach((d,j)=>d.material.color.set(j<LIVES-r.shocks?'#ffffff':'#20242c'));
        r.q.position.copy(r.pos);if(z)r.q.position.add(V(rnd(-.03,.03),rnd(-.03,.03),0));
        r.r.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(V(0,0,1),r.H.i?t.clone().negate():t),1-Math.exp(-dt*12));
        // the handle is square to the wire and leans to the hand
        const want=r.held?V(r.H.x,r.H.y,r.H.z).sub(r.pos).add(V(0,-.25,0)):V(r.H.i?-.25:.25,-1,.25);want.addScaledVector(t,-want.dot(t));if(want.lengthSq()<.02)want.set(r.H.i?-1:1,-.1,.4).addScaledVector(t,-V(r.H.i?-1:1,-.1,.4).dot(t));r.hd.lerp(want.normalize(),1-Math.exp(-dt*9)).normalize();r.h.quaternion.setFromUnitVectors(V(0,1,0),r.hd);
        const near=!r.held&&!z&&r.H.in&&S.mode==='play'&&Math.min(wd(handle(r),r.H),wd(r.pos,r.H))<GRAB,c=z?(Math.sin(now/45)>0?'#ffffff':'#2a2a30'):GLOW[r.H.i],pw=z?rnd(.2,1.6):(r.held?1.35:near?1.5:.85+.2*Math.sin(now/300+r.H.i*2));
        r.m.color.set(c);if(!z)r.m.color.lerp(white,.1);r.au[0].material.opacity=.4*pw;r.au[1].material.opacity=.18*pw;r.hl.material.opacity=.7*pw;r.li.intensity=5*pw;r.r.scale.setScalar(near?1.1:1);
        if(z&&Math.random()<dt*14)sparks(g.localToWorld(r.pos.clone()),5,'#aee6ff',2.5);
      });
      // current runs along the wire: small arcs that jump from place to place
      arcs.forEach(a=>{if(now>a.t){a.t=now+rnd(60,170);a.o.visible=Math.random()<.6;a.i=a.i<0||Math.random()<.25?Math.floor(rnd(0,pts.length-12)):Math.min(pts.length-12,a.i+Math.floor(rnd(2,9)));const p=a.o.geometry.attributes.position;for(let k=0;k<9;k++){const q=pts[a.i+k],j=k%8?.13:.05;p.setXYZ(k,q.x+rnd(-j,j),q.y+rnd(-j,j),q.z+rnd(-j,j));}p.needsUpdate=true;a.l.visible=a.o.visible;a.l.position.copy(pts[a.i+4]);}});
      const any=rings.some(r=>now<r.zap);steel.emissive.set(any&&Math.sin(now/45)>0?'#ff3030':'#51606f');
    },
    grip(H){const r=rings[H.i];return r.held?g.localToWorld(handle(r)):null;},
    lights(now){return rings.some(r=>now<r.zap)?[.6,.6]:[1.3,1.8];},alarm(now){return rings.some(r=>now<r.zap)?14+10*Math.sin(now/80):0;},
    hint(inside){return inside.length===1?'mazeAlone':rings.some(r=>!r.held)?'mazeGrab':'mazeHint';}
  };
  return G;
};
