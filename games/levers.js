// Lever game: two corridors, six levers in each. Every lever has a hidden partner on the other side.
// Raising a lever drops its partner, unless somebody holds the partner up (or, for a lone player, a clamp does).
// Two partners that are up together lock, and the light of one more corridor segment comes on.
(window.ARCADE=window.ARCADE||{}).levers=X=>{
  const {THREE,V,std,add,tex,clamp,rnd,pick,scr,unscr,FL,CY,beep,noise,sparks,hands,S}=X;
  const g=new THREE.Group(),L=.74,UP=1.12,GRAB=.75,CLAMP_MS=20000;
  // plan of the mine (right side, the left is a mirror): a rock corner points at the players, a gallery runs away on each side of it
  const E=[6.35,-8.8],Q0=[0,-.9],wl=Math.hypot(E[0]-Q0[0],E[1]-Q0[1]),wd=[(E[0]-Q0[0])/wl,(E[1]-Q0[1])/wl],wn=[-wd[1],wd[0]];
  const wp=(s,t,y,o=0)=>V(s*(Q0[0]+(E[0]-Q0[0])*t+wn[0]*o),y,Q0[1]+(E[1]-Q0[1])*t+wn[1]*o),TOPY=3.05;
  const STY={
    ember:{rock:'#4a4440',rough:.75,seam:'#ff6a12',seamN:26,lamp:'#ffb35a',fog:'#120a06',floor:'#3a332e',wood:true,sky:[1.05,1.3],lever:'#d8b98a'},
    crystal:{rock:'#3a4658',rough:.45,seam:'#25e6ff',seamN:16,lamp:'#8fe9ff',fog:'#050d16',floor:'#2c3544',crystal:true,sky:[1.05,1.25],lever:'#b9d3e6'},
    alarm:{rock:'#4b4c4f',rough:.85,seam:'',seamN:0,lamp:'#eaf4ff',fog:'#0d0708',floor:'#3d3e42',steel:true,sky:[.85,1.1],lever:'#ffc629'}
  },style=STY[X.mine]?X.mine:'ember',Y=STY[style];
  const hash=(a,b,c)=>{const q=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return q-Math.floor(q);};
  const bump=(a,b,c)=>.5*Math.sin(a*1.7+c)*Math.cos(b*1.9-c)+.55*(hash(Math.round(a*3),Math.round(b*3),c)-.5)+.3*Math.sin(a*4.3+b*3.1);
  const grain=tex(512,512,(x,w,h)=>{x.fillStyle='#9a9a9a';x.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const q=Math.random(),r=2+q*q*34,c=Math.random()<.55?0:255;x.fillStyle=`rgba(${c},${c},${c},${.03+Math.random()*.09})`;x.beginPath();const a=rnd(0,w),b=rnd(0,h);for(let k=0;k<6;k++)x.lineTo(a+Math.cos(k+q)*r*rnd(.5,1.2),b+Math.sin(k+q)*r*rnd(.4,1));x.fill();}
    x.strokeStyle='rgba(0,0,0,.55)';for(let i=0;i<26;i++){x.lineWidth=rnd(.6,2.4);x.beginPath();let a=rnd(0,w),b=rnd(0,h);x.moveTo(a,b);for(let k=0;k<7;k++){a+=rnd(-34,34);b+=rnd(-10,30);x.lineTo(a,b);}x.stroke();}},true);
  const rockM=new THREE.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:2.5,color:Y.rock,roughness:Y.rough,metalness:.12,flatShading:true,side:THREE.DoubleSide});
  // a rough surface: f(u,v) gives a point and the direction it bulges to
  function rock(nu,nv,f,amp,seed,ku=nu/7,kv=nv/7){const p=[],ix=[],uv=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const [q,n]=f(i/nu,j/nv),h=bump(i*.42,j*.42,seed)*amp;p.push(q.x+n.x*h,q.y+n.y*h,q.z+n.z*h);uv.push(i/nu*ku,j/nv*kv);if(i<nu&&j<nv){const a=i*(nv+1)+j,b=a+nv+1;ix.push(a,b,a+1,b,b+1,a+1);}}
    const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(p,3));e.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));e.setIndex(ix);e.computeVertexNormals();const m=new THREE.Mesh(e,rockM);m.receiveShadow=true;g.add(m);return m;}
  const dm=std('#23262c',{metalness:.6,roughness:.45}),blk=std('#24262b',{metalness:.6,roughness:.38}),steelM=std('#5d646f',{metalness:.7,roughness:.4}),wood=std('#6b4526',{roughness:.9}),glow=new THREE.MeshBasicMaterial({color:Y.seam||'#ffffff',fog:false}),lamps=[];
  const emb=new THREE.MeshBasicMaterial({color:'#ff6a12',fog:false}),crysM=new THREE.MeshStandardMaterial({color:'#7cf3ff',emissive:'#14c8f0',emissiveIntensity:1,roughness:.1,flatShading:true}),redM=new THREE.MeshBasicMaterial({color:'#ff2020',fog:false}),beacons=[];
  const hazard=std('#ffffff',{map:tex(128,128,x=>{x.fillStyle='#e8b400';x.fillRect(0,0,128,128);x.fillStyle='#17171a';for(let i=-2;i<4;i++){x.beginPath();x.moveTo(i*64,128);x.lineTo(i*64+32,128);x.lineTo(i*64+160,0);x.lineTo(i*64+128,0);x.fill();}},true),roughness:.6});
  const box=(w,h,d,m,x,y,z,ry=0,par=g)=>{const o=add(new THREE.BoxGeometry(w,h,d),m,x,y,z,par);o.rotation.y=ry;o.castShadow=true;if(m===hazard){const q=o.geometry.attributes,L=[w,h,d];for(let i=0;i<q.uv.count;i++){const f=i>>2,[a,b]=f<2?[2,1]:f<4?[0,2]:[0,1];q.uv.setXY(i,q.uv.getX(i)*L[a]*2.4,q.uv.getY(i)*L[b]*2.4);}}return o;};
  const inner=t=>t<1?[Q0[0]+(E[0]-Q0[0])*t,Q0[1]+(E[1]-Q0[1])*t]:[E[0]+.37*(t-1)*26,E[1]-(t-1)*26],outer=z=>5.5+.41*(1-z);
  [1,-1].forEach(s=>{
    const n=V(s*wn[0],0,wn[1]),yaw=Math.atan2(n.x,n.z);
    rock(44,24,(u,v)=>[wp(s,u,FL-.1+v*(TOPY-FL+.3),-.12),n],.16,s+3,3,2);
    rock(30,14,(u,v)=>{const [x,z]=inner(1+u);return [V(s*x,FL-.1+v*(TOPY-FL+.3),z),V(s,0,0)];},.3,s+7,8,2);
    rock(46,16,(u,v)=>{const z=3-u*u*34;return [V(s*outer(z),FL-.1+v*(TOPY-FL+.4),z),V(-s,0,0)];},.34,s+11,9,2);
    // props: a frame at each step of the gallery
    const frame=(xi,xo,z,big)=>{const m=Y.wood?wood:Y.steel?steelM:dm,k=big?.3:.24,h=TOPY-FL;box(k,h,k,m,s*xi,FL+h/2,z);box(k,h,k,m,s*xo,FL+h/2,z);box(xo-xi+k*2.2,k,k*1.1,m,s*(xi+xo)/2,TOPY-.2,z);
      if(Y.crystal){box(.05,h,.05,glow,s*(xi+.16),FL+h/2,z+.13);box(.05,h,.05,glow,s*(xo-.16),FL+h/2,z+.13);box(xo-xi,.05,.05,glow,s*(xi+xo)/2,TOPY-.34,z+.13);}
      if(Y.wood)[xi,xo].forEach((x,i)=>{const b=box(.16,1.1,.16,wood,s*(x+(i?-.36:.36)),TOPY-.62,z);b.rotation.z=s*(i?-.75:.75);});
      if(Y.steel)[xi,xo].forEach(x=>{const b=box(k*1.06,1.1,k*1.06,hazard,s*x,FL+.6,z);});};
    const zs=[-9.2,-13,-18,-25];zs.forEach(z=>frame(E[0]+.37*(E[1]-z)+.12,outer(z)-.25,z));
    // rails and the ore cart track
    [0,1].forEach(k=>{const a=V(s*(4.3+k*.75),FL+.07,2.4),b=V(s*(outer(-28)-3+k*1.1),FL+.07,-28),r=box(.09,.09,a.distanceTo(b),steelM,0,0,0);r.position.copy(a).add(b).multiplyScalar(.5);r.lookAt(b);});
    for(let i=0;i<16;i++){const t=(i/16)**1.4,x=4.67+(outer(-28)-2.45-4.67)*t,z=2.2-30*t;box(1.35,.07,.24,Y.wood?wood:dm,s*x,FL+.03,z);}
    // cables or pipes along the lever wall
    [.0,.17,.34].forEach((o,i)=>{const p=add(new THREE.CylinderGeometry(.055,.055,wl+.4,8),i===1?steelM:dm,0,0,0,g);p.position.copy(wp(s,.5,TOPY-.55+o,.2));p.quaternion.setFromUnitVectors(V(0,1,0),V(s*wd[0],0,wd[1]));});
    // steel plates carry the levers
    [.19,.42,.76].forEach((t,k)=>[1,-1].forEach(r=>{const p=box([.95,1.12,1.4][k],[1.9,2.05,2.3][k],.12,Y.steel?steelM:dm,0,0,0);p.position.copy(wp(s,t,.25+r*(1.17+.1*k),.1));p.rotation.y=yaw;[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>add(new THREE.SphereGeometry(.045,8,6),steelM,a*([.95,1.12,1.4][k]/2-.1),b*([1.9,2.05,2.3][k]/2-.1),.07,p));}));
    // lamps: two over the levers, one in the gallery; each belongs to a pair
    [[.3,.95],[.66,1.05]].map(([t,o])=>wp(s,t,TOPY-.42,o)).concat([V(s*8.1,TOPY-.5,-9.9)]).forEach((p,k)=>{
      const q=new THREE.Group();q.position.copy(p);g.add(q);const m=new THREE.MeshBasicMaterial({color:'#15120f',fog:false}),sc=[1,1.15,1.5][k];q.scale.setScalar(sc);
      if(Y.steel){box(.95,.1,.3,dm,0,.09,0,0,q);box(.86,.07,.2,m,0,.01,0,0,q);}
      else if(Y.crystal){const h=add(new THREE.TorusGeometry(.26,.045,8,6),m,0,0,0,q);h.rotation.x=Math.PI/2;box(.04,.5,.04,dm,0,.28,0,0,q);}
      else{add(new THREE.SphereGeometry(.13,16,12),m,0,0,0,q);[0,1,2,3].forEach(i=>{const c=add(new THREE.TorusGeometry(.18,.014,6,18),dm,0,0,0,q);c.rotation.y=i*Math.PI/4;});const c=add(new THREE.ConeGeometry(.25,.16,18),dm,0,.2,0,q);box(.03,.5,.03,dm,0,.45,0,0,q);}
      const l=new THREE.PointLight(Y.lamp,0,k===2?17:9,1.2);l.position.copy(p).add(V(0,-.35,.35));g.add(l);lamps.push({m,l,v:0,k,s});});
    [-14.5,-21].forEach((z,i)=>{const x=(inner(1+(E[1]-z)/26)[0]+outer(z))/2,m=new THREE.MeshBasicMaterial({color:Y.lamp,fog:false});add(new THREE.SphereGeometry(.17,12,8),m,s*x,TOPY-.5,z,g).scale.y=.6;const l=new THREE.PointLight(Y.lamp,i?10:14,8,1.3);l.position.set(s*x,TOPY-.9,z);g.add(l);});
    // coal seams, crystals or warning lights
    for(let i=0;i<Y.seamN;i++){const far=i%3===0,t=far?1+Math.random()*.5:rnd(.1,.98),y=rnd(FL+.2,TOPY-.3);let p;if(far){const z=-rnd(1,16);p=V(s*(outer(z)-.25),y,z);}else p=wp(s,t,y,.02);
      if(Y.crystal){const c=new THREE.Group();c.position.copy(p);for(let k=0;k<4;k++){const h=rnd(.14,.42),o=add(new THREE.CylinderGeometry(.0,.055,h,5),crysM,0,0,0,c);o.position.set(rnd(-.14,.14),h*.4,rnd(0,.1));o.rotation.set(rnd(-.4,1.1),0,rnd(-.8,.8));}c.rotation.y=far?-s*1.4:yaw;if(!far&&y>-1.9&&y<2.45)c.position.copy(wp(s,pick([.09,.32,.32,.6,.6,.95]),y,.06));g.add(c);}
      else{// hot coals in a crack
        const c=new THREE.Group();c.position.copy(far?p:wp(s,t,y,.05));c.rotation.y=far?-s*1.35:yaw;g.add(c);let a=0,b=0;for(let k=0;k<9;k++){const r=rnd(.02,.075),o=add(new THREE.DodecahedronGeometry(r,0),k%3?emb:rockM,0,0,0,c);o.position.set(a,b,0);o.rotation.set(k,k*2,0);a+=rnd(.03,.15);b+=rnd(-.09,.07);}if(i%4===0){const l=new THREE.PointLight('#ff5a10',2.2,2.4,1.5);l.position.set(.3,0,.35);c.add(l);}}}
    if(Y.steel){const b=new THREE.Group();b.position.copy(wp(s,.055,TOPY-.95,.16));add(new THREE.CylinderGeometry(.12,.12,.2,16),redM,0,0,0,b);add(new THREE.CylinderGeometry(.15,.15,.07,16),dm,0,-.13,0,b);g.add(b);const l=new THREE.PointLight('#ff1a1a',0,11,1);l.position.copy(wp(s,.12,TOPY-1,.9));g.add(l);beacons.push(l);
      const h=box(wl*.98,.2,.05,hazard,0,0,0,yaw);h.position.copy(wp(s,.5,FL+.16,.12));const c=box(.1,TOPY-FL,.32,hazard,s*.06,(FL+TOPY)/2,Q0[1]+.1,s*.8);}
  });
  if(!Y.steel){const m=Y.wood?wood:dm,p=box(.34,TOPY-FL,.34,m,0,(FL+TOPY)/2,Q0[1]+.06,Math.PI/4);if(Y.crystal)box(.05,TOPY-FL,.05,glow,0,(FL+TOPY)/2,Q0[1]+.32);}
  rock(36,26,(u,v)=>[V((u-.5)*44,TOPY+.12,4-v*36),V(0,-1,0)],.3,21,14,11);
  {const f=rock(44,34,(u,v)=>[V((u-.5)*44,FL-.06,4-v*36),V(0,1,0)],.1,31,14,11);f.material=rockM.clone();f.material.color.set(Y.floor);}
  for(let i=0;i<60;i++){const s=i%2?1:-1,o=add(new THREE.DodecahedronGeometry(rnd(.06,.24),0),rockM,0,0,0,g);if(i%3){o.position.copy(wp(s,rnd(.05,1),FL+.06,rnd(.15,.5)));}else{const z=-rnd(-1,14);o.position.set(s*(outer(z)-rnd(.3,.7)),FL+.06,z);}o.rotation.set(rnd(0,6),rnd(0,6),0);o.castShadow=true;}
  // dust in the air
  const dust=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(Array.from({length:240*3},(_,i)=>i%3===0?rnd(-6,6):i%3===1?rnd(FL,TOPY):rnd(-8,4)),3)),new THREE.PointsMaterial({color:Y.lamp,size:.03,transparent:true,opacity:.35,depthWrite:false}));g.add(dust);
  // ---- levers (slide reference: half-round base with a D handle)
  function lever(s,k){
    const c=k%3,sc=[.92,1.08,1.3][c],y=.25+(k<3?1:-1)*(1.17+.1*c),q=new THREE.Group();q.position.copy(wp(s,[.19,.42,.76][c],y,.17));q.rotation.y=s*.6;q.scale.setScalar(sc);g.add(q);
    const plate=add(new THREE.BoxGeometry(.5,1.02,.1),blk,0,0,.02,q);plate.castShadow=true;
    [[.31,.13,blk],[.335,.05,steelM],[.12,.19,steelM]].forEach(([r,h,m])=>{const d=add(new THREE.CylinderGeometry(r,r,h,28,1,false,0,Math.PI),m,0,0,.06,q);d.rotation.set(0,0,Math.PI/2);d.castShadow=true;});
    const arm=new THREE.Group();arm.position.z=.12;q.add(arm);// points along +Z when level
    const hm=std(Y.lever,{metalness:.45,roughness:.4,emissive:'#ffffff',emissiveIntensity:0});
    const bar=(x0,z0,x1,z1,r=.045)=>{const a=V(x0,0,z0),b=V(x1,0,z1),m=add(new THREE.CylinderGeometry(r,r,a.distanceTo(b),10),hm,0,0,0,arm);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,1,0),b.sub(a).normalize());m.castShadow=true;};
    bar(0,.1,0,.42,.06);bar(0,.42,-.2,.66);bar(0,.42,.2,.66);bar(-.2,.66,-.2,.8);bar(.2,.66,.2,.8);bar(-.22,.8,.22,.8,.06);
    const lm=new THREE.MeshBasicMaterial({color:'#ff2a2a',fog:false});add(new THREE.SphereGeometry(.075,14,10),lm,0,.66,.08,q);
    const cl=new THREE.Group();add(new THREE.BoxGeometry(.42,.14,.2),std('#ff2f45',{emissive:'#ff2f45',emissiveIntensity:.4}),0,0,0,cl);[-1,1].forEach(e=>add(new THREE.BoxGeometry(.07,.3,.22),std('#d9dee8',{metalness:.7,roughness:.3}),e*.24,.08,0,cl));cl.visible=false;q.add(cl);
    return {s,k,q,sc,arm,hm,lm,cl,a:-UP,up:false,held:null,lock:false,mate:null,clampT:0,hint:0};
  }
  const levers=[1,-1].flatMap(s=>[0,1,2,3,4,5].map(k=>lever(s,k)));
  const v=V(0,0,0),tip=l=>{l.q.updateWorldMatrix(true,false);return v.set(0,Math.sin(l.a)*L,.12+Math.cos(l.a)*L).applyMatrix4(l.q.matrixWorld).clone();};
  let locked=0,fails=0;
  const G={id:'levers',group:g,fisheye:true,fog:[11,34],fogColor:Y.fog,face:[1.42,.55,.07],xr:[[.35,4.9],[-4.9,-.35]],levers,
    build(){locked=0;fails=0;const r=levers.slice(0,6),l=levers.slice(6).sort(()=>Math.random()-.5);
      levers.forEach(q=>{q.held=null;q.lock=false;q.clampT=0;q.hint=0;});
      r.forEach((q,i)=>{q.mate=l[i];l[i].mate=q;q.up=Math.random()<.5;l[i].up=!q.up;[q,l[i]].forEach(e=>e.a=e.up?UP:-UP);});
      lamps.forEach(q=>q.v=0);},
    clear(){},
    step(now,dt,inside){
      const solo=X.solo(now,inside);
      hands.forEach(H=>{
        const l=H.item;
        if(l){
          const p=l.q.position,f=scr(p);
          if(!H.grip||!H.in||l.lock||Math.abs(H.x-f.x)>1.5){H.item=null;l.held=null;if(l.up&&!l.lock&&solo&&X.$('clip').checked&&!levers.some(q=>q.clampT)){l.clampT=now+CLAMP_MS;beep(500,.06,0,'square',.08);beep(760,.08,.06,'square',.08);}return;}
          const wy=unscr(H.x,H.y,p.z+.4).y,want=Math.asin(clamp((wy-p.y)/(L*l.sc),-.9,.9));l.a+=(want-l.a)*(1-Math.exp(-dt*16));
          if(!l.up&&l.a>.72)raise(l,now);else if(l.up&&l.a<-.3){l.up=false;noise(.06,.1);}
          return;
        }
        if(!H.grip){H.used=false;return;}if(H.used||!H.in)return;H.used=true;
        let b=null,m=GRAB;levers.forEach(q=>{if(q.lock||q.held||q.s!==(H.i?-1:1))return;const t=scr(tip(q)),d=Math.hypot(t.x-H.x,t.y-H.y);if(d<m){m=d;b=q;}});
        if(b){H.item=b;b.held=H;b.clampT=0;beep(420,.05);}
      });
      if(fails>=4&&X.say('leverFail'))fails=0;
      if(locked===6)X.win();
    },
    draw(now,dt){
      levers.forEach(l=>{
        if(l.clampT&&now>l.clampT){l.clampT=0;l.up=false;beep(300,.12,0,'triangle');}
        if(!l.held){const t=l.up?UP:-UP,k=1-Math.exp(-dt*(t<l.a?13:9)),was=l.a;l.a+=(t-l.a)*k;if(was>-.9&&l.a<=-.9&&!l.up)noise(.09,.22);}
        l.arm.rotation.x=-l.a;const hot=hands.some(H=>H.in&&!H.item&&!l.lock&&S.mode==='play'&&l.s===(H.i?-1:1)&&Math.hypot(scr(tip(l)).x-H.x,scr(tip(l)).y-H.y)<GRAB),hin=l.hint>now;
        l.hm.emissive.set(l.lock?'#3ddc97':'#ffffff');l.hm.emissiveIntensity=l.lock?.45:l.held?.35:hot?.28:hin?.3+.3*Math.sin(now/110):0;
        l.lm.color.set(l.lock?'#3dff9a':hin&&Math.sin(now/110)>0?'#ffffff':l.up?'#ffb02e':'#ff2a2a');
        l.cl.visible=!!l.clampT;if(l.clampT){l.cl.position.set(0,Math.sin(UP)*.45,.12+Math.cos(UP)*.45);l.cl.rotation.x=-UP;l.cl.position.x=l.clampT-now<5000?Math.sin(now/30)*.03:0;}
      });
      lamps.forEach(q=>{const on=(q.k*2+(q.s<0?1:0))<locked;q.v+=((on?1:0)-q.v)*(1-Math.exp(-dt*3));const f=on&&q.v<.8&&Math.random()<.25?.2:1,c=q.l.color,b=.07+q.v*f*1.25;q.m.color.setRGB(c.r*b,c.g*b,c.b*b);q.l.intensity=q.v*f*(q.k===2?34:15);});
      const p=.5+.5*Math.sin(now/700);emb.color.setRGB(1,.25+.2*p,.03).multiplyScalar(.55+.45*p);crysM.emissiveIntensity=.7+.35*p;const a=Math.max(0,Math.sin(now/260))*(locked<6?1:0);redM.color.setRGB(.25+a*.9,.02,.02);beacons.forEach(l=>l.intensity=a*22);
      dust.rotation.y=Math.sin(now/9000)*.1;dust.position.y=Math.sin(now/4000)*.15;
    },
    // the hand sticks to the handle it holds
    grip(H){return H.item?tip(H.item):null;},
    lights(now){return [Y.sky[0]+locked*.07,Y.sky[1]+locked*.05];},
    onStop(){levers.forEach(l=>{l.held=null;});},
    hint(inside,now){const l=levers.find(q=>q.held&&q.up)||levers.find(q=>!q.lock);if(l)l.hint=l.mate.hint=now+7000;return inside.length===1?'leverAlone':'leverHold';}
  };
  function raise(l,now){
    l.up=true;const m=l.mate;beep(520,.07,0,'square',.07);noise(.05,.15);
    if(m.up&&(m.held||m.clampT)){[l,m].forEach(q=>{q.lock=true;q.clampT=0;if(q.held){q.held.item=null;q.held.used=true;q.held=null;}sparks(tip(q),30,'#7dffc0',3);});locked++;fails=0;[392,523,659,784].forEach((f,i)=>beep(f,.13,i*.07));X.progress('leverLock');}
    else if(m.up){m.up=false;fails++;beep(180,.16,.08,'sawtooth',.09);X.react('leverDrop',.5);}
  }
  return G;
};
