// Shape cube: a 4x4x4 grid, ten toys and a faded copy of each one in its own cell.
// A shape stays wherever it is put down. One of them is too heavy for a single hand.
(window.ARCADE=window.ARCADE||{}).cube=X=>{
  const {THREE,V,std,add,clamp,rnd,beep,noise,sparks,hands,S}=X;
  const N=4,C=.82,R=N*C/2,GRAB=C*1.15,g=new THREE.Group();g.position.set(0,-.4,0);g.scale.setScalar(.88);g.rotation.set(.34,-.4,0,'XYZ');
  const ctr=(i,j,k)=>V((i+.5)*C-R,(j+.5)*C-R,(k+.5)*C-R),cellOf=p=>['x','y','z'].map(a=>clamp(Math.floor((p[a]+R)/C),0,N-1)),key=c=>c.join();
  // three gridded walls as in the reference, faint edges for the rest
  {const p=[],q=[];for(let i=0;i<=N;i++){const t=i*C-R;p.push(t,-R,-R,t,-R,R,-R,-R,t,R,-R,t, t,-R,-R,t,R,-R,-R,t,-R,R,t,-R, -R,-R,t,-R,R,t,-R,t,-R,-R,t,R);for(let j=0;j<=N;j++){const u=j*C-R;q.push(t,u,-R,t,u,R,t,-R,u,t,R,u,-R,t,u,R,t,u);}}
    const ln=(a,c,o)=>{const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.add(new THREE.LineSegments(e,new THREE.LineBasicMaterial({color:c,transparent:true,opacity:o,fog:false,depthWrite:false})));};ln(p,'#8fd8ff',.75);ln(q,'#4f8fc0',.1);
    [['#ff4a4a',0,1,0],['#36e08a',1,0,0],['#4aa0ff',0,0,1]].forEach(([c,x,y,z])=>{const m=add(new THREE.CylinderGeometry(.022,.022,2*R+.5,8),new THREE.MeshBasicMaterial({color:c,fog:false}),0,0,0,g);m.position.set(x?.25:-R,y?.25:-R,z?.25:-R);m.quaternion.setFromUnitVectors(V(0,1,0),V(x,y,z));const k=add(new THREE.ConeGeometry(.07,.2,12),m.material,0,0,0,g);k.position.set(x?R+.55:-R,y?R+.55:-R,z?R+.55:-R);k.quaternion.copy(m.quaternion);});}
  // toys from the slide: doll, teddy bear, robot, duck, flying saucer, gamepad, car and football, plus a rocket and a spinning top.
  // each one is drawn with t(geometry, color, x,y,z, rx,ry,rz, sx,sy,sz) and fits in a cell
  const sp=(r,a=18,b=14)=>new THREE.SphereGeometry(r,a,b),cy=(a,b,h,n=20)=>new THREE.CylinderGeometry(a,b,h,n),bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d),to=(r,t)=>new THREE.TorusGeometry(r,t,10,24),ca=(r,l)=>new THREE.CapsuleGeometry(r,l,5,12),H=Math.PI/2;
  const rbx=(w,h,d,r=.04)=>{const s=new THREE.Shape(),a=w/2-r,b=h/2-r;s.absarc(a,b,r,0,H);s.absarc(-a,b,r,H,2*H);s.absarc(-a,-b,r,2*H,3*H);s.absarc(a,-b,r,3*H,4*H);const e=new THREE.ExtrudeGeometry(s,{depth:d-.03,bevelEnabled:true,bevelSize:.012,bevelThickness:.015,bevelSegments:2,curveSegments:6});e.center();return e;};
  const TOYS=[
    ['doll','#ff62b4',t=>{const sk='#ffd9b0',hr='#ffc02e',pk='#ff5fae';t(sp(.125),sk,0,.13,0);t(sp(.142),hr,0,.155,-.035);[-1,1].forEach(s=>{t(sp(.062),hr,s*.125,.07,-.01,0,0,0,1,1.35,1);t(sp(.017),'#1d1a22',s*.045,.13,.116);t(new THREE.ConeGeometry(.055,.1,12),'#ff1f35',s*.055,.31,.01,0,0,s*H);t(ca(.027,.11),sk,s*.14,-.07,.03,0,0,s*.75);t(ca(.034,.13),sk,s*.065,-.24,.12,H*.8,0,0);t(sp(.045),pk,s*.065,-.26,.215);});t(sp(.028),'#ff1f35',0,.31,.02);t(sp(.1),hr,0,.2,.03,0,0,0,1.15,.55,1);t(cy(.065,.09,.14),pk,0,-.06,0);t(cy(.08,.17,.1),'#ff3d9c',0,-.17,.01);}],
    ['bear','#b0601f',t=>{const b='#a9561b',l='#e39a58';t(sp(.15),b,0,.14,0);t(sp(.16),b,0,-.11,0,0,0,0,1,1.1,.95);t(sp(.1),l,0,-.1,.085,0,0,0,1,1.15,.7);t(sp(.066),l,0,.1,.12,0,0,0,1.1,.85,.9);t(sp(.024),'#1b0f08',0,.125,.178);[-1,1].forEach(s=>{t(sp(.06),b,s*.115,.265,0);t(sp(.035),l,s*.115,.265,.034);t(sp(.019),'#120a06',s*.055,.175,.135);t(ca(.045,.1),b,s*.17,-.06,.03,.3,0,s*.7);t(ca(.056,.09),b,s*.1,-.24,.11,H,0,0);t(sp(.046),l,s*.1,-.24,.2,0,0,0,1,1,.5);});}],
    ['robot','#7484ff',t=>{const m='#6b7be0',d='#4a58b4',y='#ffc81f';t(rbx(.27,.22,.2),m,0,.15,0);t(rbx(.25,.22,.17),d,0,-.09,0);t(cy(.05,.05,.05),d,0,.03,0);t(cy(.012,.012,.08),y,0,.3,0);t(sp(.026),'#ff4040',0,.345,0);t(cy(.045,.055,.03),y,0,.27,0);t(bx(.13,.035,.02),'#fff3b0',0,.095,.105);t(bx(.15,.085,.02),'#c6d0ff',0,-.1,.09);[-.045,0,.045].forEach(x=>t(bx(.012,.07,.01),d,x,-.1,.103));[-1,1].forEach(s=>{t(sp(.036),y,s*.06,.175,.1);t(sp(.016),'#ffffff',s*.06,.175,.133);t(cy(.036,.036,.05),y,s*.155,.15,0,0,0,H);t(sp(.05),y,s*.16,-.02,0);t(cy(.03,.03,.13),m,s*.185,-.1,0,0,0,s*.2);t(new THREE.TorusGeometry(.037,.015,8,16,4.6),m,s*.2,-.2,0,0,0,-.75);t(bx(.07,.08,.08),m,s*.07,-.24,0);t(bx(.1,.05,.15),d,s*.075,-.295,.02);});}],
    ['duck','#ffd21f',t=>{const b='#96501f',w='#1391a8';t(sp(.17),b,.07,-.05,0,0,0,0,1.25,.85,.9);t(new THREE.ConeGeometry(.08,.16,14),b,.28,.03,0,0,0,-1);t(cy(.075,.1,.07),'#ffffff',-.1,.06,0,0,0,.25);t(sp(.115),'#12934b',-.13,.17,0);t(sp(.075),'#ffd21f',-.255,.125,0,0,0,0,1.15,.35,1);[-1,1].forEach(s=>{t(sp(.038),'#ffffff',-.18,.2,s*.08);t(sp(.017),'#15171c',-.2,.205,s*.108);t(cy(.105,.105,.05,24),w,.08,-.17,s*.17,H,0,0);t(cy(.065,.065,.06,20),'#fff3c4',.08,-.17,s*.17,H,0,0);t(sp(.08),'#ffe9bd',.12,-.02,s*.115,0,0,0,1.2,.6,.5);});}],
    ['ufo','#19c26a',t=>{const m='#13a55a';t(sp(.31,28,12),m,0,-.05,0,0,0,0,1,.3,1);t(to(.29,.022),'#0c7f43',0,-.05,0,H);t(sp(.155),'#22c572',0,.05,0,0,0,0,1,1.05,1);t(sp(.1),'#ffb91f',0,-.13,0,0,0,0,1,.55,1);t(cy(.01,.01,.11),'#ffc81f',0,.255,0);t(sp(.027),'#ffc81f',0,.31,0);[0,2.1,4.2].forEach(a=>{t(cy(.062,.062,.03),'#ffc81f',Math.sin(a)*.14,.085,Math.cos(a)*.14,H,0,-a);t(sp(.047),'#c9f1ff',Math.sin(a)*.15,.085,Math.cos(a)*.15);});for(let i=0;i<8;i++){const a=i*Math.PI/4+.4;t(sp(.028),'#baffd8',Math.sin(a)*.235,-.005,Math.cos(a)*.235);}}],
    ['pad','#aab2c4',t=>{const m='#4a4f5c';t(rbx(.42,.17,.09,.075),m,0,.04,0);[-1,1].forEach(s=>{t(ca(.066,.13),m,s*.185,-.06,0,0,0,s*.35);t(cy(.036,.04,.05),'#22252d',s*.075,-.015,.06,H);});t(bx(.09,.028,.03),'#dfe4ee',-.14,.065,.055);t(bx(.028,.09,.03),'#dfe4ee',-.14,.065,.055);[['#ffd21f',0,1],['#ff3b4e',1,0],['#2f9bff',0,-1],['#26d07c',-1,0]].forEach(([c,x,y])=>t(sp(.021),c,.14+x*.038,.065+y*.038,.055));t(bx(.16,.03,.05),'#30343e',0,.135,0);}],
    ['car','#1aa7f0',t=>{const m='#1597dc',y='#ffd21f';t(rbx(.56,.15,.27,.06),m,0,-.05,0);t(rbx(.31,.17,.24,.07),m,.03,.09,0);t(bx(.6,.05,.29),y,0,-.115,0);t(bx(.15,.02,.12),y,-.2,.035,0);[-1,1].forEach(s=>{t(bx(.115,.095,.012),'#d6f2ff',-.045,.095,s*.133);t(bx(.1,.095,.012),'#d6f2ff',.095,.095,s*.133);t(sp(.043),'#ffffff',-.275,-.015,s*.085);t(sp(.02),'#15171c',-.313,-.012,s*.085);[-.17,.18].forEach(x=>{t(cy(.078,.078,.055,22),'#0f6f8a',x,-.155,s*.135,H);t(cy(.045,.045,.062,18),'#fff3c4',x,-.155,s*.135,H);});});t(bx(.012,.1,.2),'#d6f2ff',-.128,.095,0,0,0,-.12);}],
    ['ball','#ffffff',t=>{t(sp(.27,28,20),'#f3f5f8',0,0,0);const f=(1+Math.sqrt(5))/2,q=[];[-1,1].forEach(a=>[-f,f].forEach(b=>q.push([0,a,b],[a,b,0],[b,0,a])));q.forEach(p=>{const n=V(...p).normalize(),r=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),n));t(cy(.082,.088,.02,5),'#2b2e36',n.x*.264,n.y*.264,n.z*.264,r.x,r.y,r.z);});}],
    ['rocket','#ff3b3b',t=>{const r='#ff3232';t(ca(.12,.22),'#f3f5f8',0,0,0);t(new THREE.ConeGeometry(.115,.18,20),r,0,.25,0);t(cy(.122,.122,.04),r,0,-.09,0);t(cy(.07,.1,.07),'#555c68',0,-.25,0);t(new THREE.ConeGeometry(.065,.12,14),'#ffb21f',0,-.33,0,Math.PI);t(cy(.057,.057,.03),r,0,.06,.115,H);t(sp(.043),'#8fe3ff',0,.06,.125,0,0,0,1,1,.5);[0,1,2,3].forEach(i=>{const a=i*H+.78;t(bx(.02,.17,.13),r,Math.sin(a)*.155,-.17,Math.cos(a)*.155,0,a,0);});}],
    ['top','#ff8f1f',t=>{t(new THREE.ConeGeometry(.24,.26,26),'#ff8a1a',0,-.13,0,Math.PI);t(cy(.245,.245,.06,26),'#8b3dff',0,.03,0);t(cy(.15,.24,.08,26),'#ffd21f',0,.1,0);t(cy(.028,.028,.17),'#f3f5f8',0,.21,0);t(sp(.048),'#ff3232',0,.3,0);t(sp(.03),'#d9dee8',0,-.265,0);t(to(.17,.014),'#ffffff',0,-.075,0,H);}]];
  const build=(f,mat)=>{const q=new THREE.Group();f((e,c,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{const m=add(e,mat(c),x,y,z,q);m.rotation.set(rx,ry,rz);m.scale.set(sx,sy,sz);m.castShadow=true;});q.scale.setScalar(1.12);return q;};
  const cellG=new THREE.BoxGeometry(C*.96,C*.96,C*.96),cellE=new THREE.EdgesGeometry(cellG);
  const items=TOYS.map(([name,color,f])=>{
    const heavy=name==='robot',p=new THREE.Group(),ms={},mat=c=>ms[c]||(ms[c]=std(c,{roughness:.28,metalness:.02,emissive:c,emissiveIntensity:.2,fog:false}));p.add(build(f,mat));
    if(heavy)[[1,X.PCOL[0]],[-1,X.PCOL[1]]].forEach(([s,c])=>{const h=add(new THREE.TorusGeometry(.12,.035,10,20,Math.PI),std(c,{emissive:c,emissiveIntensity:.5,fog:false}),s*.29,0,0,p);h.rotation.z=-s*Math.PI/2;});
    const t=new THREE.Group(),fm=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.13,depthWrite:false,fog:false}),em=new THREE.LineBasicMaterial({color,transparent:true,opacity:.55,fog:false}),gs={};
    // the target: a faded copy of the toy in a faded cell
    const gh=build(f,c=>gs[c]||(gs[c]=new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.35,transparent:true,opacity:.3,fog:false})));gh.traverse(o=>o.castShadow=false);
    add(cellG,fm,0,0,0,t);t.add(gh,new THREE.LineSegments(cellE,em));g.add(p,t);
    return {name,color,heavy,p,ms:Object.values(ms),t,gh,gs:Object.values(gs),fm,em,cell:null,home:null,pos:V(0,0,0),by:[],done:false,hint:0};});
  // a colored box and its shadows on the walls show where each hand is
  const cur=hands.map(H=>{const c=X.PCOL[H.i],q=new THREE.Group(),lm=new THREE.LineBasicMaterial({color:c,fog:false}),b=new THREE.LineSegments(cellE,lm),pm=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false,fog:false}),pl=new THREE.PlaneGeometry(C*.94,C*.94),w=[0,1,2].map(()=>add(pl,pm,0,0,0,q));w[0].rotation.x=-Math.PI/2;w[2].rotation.y=Math.PI/2;q.add(b);g.add(q);return {q,b,w};});
  const free=(p,me)=>{let b=null,m=1e9;const used=new Set(items.filter(i=>i!==me&&!i.by.length).map(i=>key(i.cell)));for(let i=0;i<N;i++)for(let j=0;j<N;j++)for(let k=0;k<N;k++){if(used.has(i+','+j+','+k))continue;const d=ctr(i,j,k).distanceToSquared(p);if(d<m){m=d;b=[i,j,k];}}return b;};
  function put(it){
    it.by.forEach(H=>{H.item=null;H.used=true;});it.by=[];it.cell=free(it.pos,it);
    if(key(it.cell)===key(it.home)){it.done=true;sparks(g.localToWorld(ctr(...it.cell)),34,it.color,3);[659,784,1047].forEach((f,i)=>beep(f,.12,i*.08));X.progress('cubeGood');if(items.every(q=>q.done))X.win();}
    else if(items.some(q=>q!==it&&!q.done&&key(q.home)===key(it.cell))){X.buzz();X.react('cubeWrong',.7);}
    else beep(300,.07,0,'triangle');
  }
  const G={id:'cube',group:g,fog:[10.4,15.5],face:[2.35,-3.4,.1],world:true,handSize:.55,xr:[[-R,R],[-R,R]],yr:[-R,R],zr:[-R,R],items,put,
    toWorld:H=>g.localToWorld(V(H.x,H.y,H.z)),
    build(){const all=[];for(let i=0;i<N;i++)for(let j=0;j<N;j++)for(let k=0;k<N;k++)all.push([i,j,k]);all.sort(()=>Math.random()-.5);
      // no two targets behind one another on the same line of sight
      const homes=[];all.forEach(c=>{if(homes.length<10&&!homes.some(h=>h[0]===c[0]&&h[1]===c[1]))homes.push(c);});const rest=all.filter(c=>!homes.includes(c)),st=[];rest.forEach(c=>{if(st.length<10&&!st.some(h=>h[0]===c[0]&&h[1]===c[1]))st.push(c);});
      items.forEach((it,i)=>{it.home=homes[i];it.cell=st[i];it.pos.copy(ctr(...it.cell));it.by=[];it.done=false;it.hint=0;it.t.position.copy(ctr(...it.home));});},
    clear(){},onStop(){items.forEach(i=>i.by=[]);},
    step(now,dt,inside){
      hands.forEach(H=>{
        const it=H.item;
        if(it){if(!H.grip||!H.in){if(it.heavy&&it.by.length===1&&!it.lifted){it.by=[];H.item=null;}else put(it);it.lifted=false;}return;}
        if(!H.grip){H.used=false;return;}if(H.used||!H.in)return;H.used=true;
        const h=V(H.x,H.y,H.z);let b=null,m=GRAB;items.forEach(q=>{if(q.done||(q.by.length&&!q.heavy))return;const d=q.pos.distanceTo(h);if(d<m){m=d;b=q;}});
        if(b){H.item=b;b.by.push(H);beep(620,.08);if(b.heavy&&b.by.length===1){beep(120,.2,.05,'sawtooth',.09);X.react('heavy',1);}if(b.by.length===2){b.lifted=true;[523,784].forEach((f,i)=>beep(f,.1,i*.07));}}
      });
      items.forEach(it=>{if(!it.by.length)return;const a=it.by.map(H=>V(H.x,H.y,H.z));
        if(it.heavy){if(it.by.length<2){if(a[0].distanceTo(it.pos)>C*1.8){it.by[0].item=null;it.by=[];}return;}if(a[0].distanceTo(a[1])>C*2.6){put(it);it.lifted=false;return;}it.pos.lerp(a[0].add(a[1]).multiplyScalar(.5),1-Math.exp(-dt*12));}
        else it.pos.lerp(a[0],1-Math.exp(-dt*18));});
    },
    draw(now,dt){
      items.forEach(it=>{const held=it.by.length>0;if(!held)it.pos.lerp(ctr(...it.cell),1-Math.exp(-dt*12));it.p.position.copy(it.pos);
        if(it.heavy&&it.by.length===1)it.p.position.x+=Math.sin(now/28)*.025;
        const side=it.name==='car'||it.name==='duck'?.55:0;it.p.rotation.y=.4+side+(it.done?0:Math.sin(now/900+it.home[0])*.45);it.gh.rotation.y=.4+side;it.gh.visible=!it.done;const near=!held&&!it.done&&S.mode==='play'&&hands.some(H=>H.in&&!H.item&&it.pos.distanceTo(V(H.x,H.y,H.z))<GRAB),hin=it.hint>now?.5+.5*Math.sin(now/110):0;
        it.p.scale.setScalar(near||held?1.18:1);const gl=it.done?.32+.1*Math.sin(now/300):held?.42:near?.4:.2+hin*.5;it.ms.forEach(m=>m.emissiveIntensity=gl);
        it.fm.opacity=it.done?.22:held?.24+.14*Math.sin(now/130):.11+hin*.3;it.em.opacity=it.done?.9:held?1:.45+hin*.5;const go=held?.55:.3;it.gs.forEach(m=>m.opacity=go);});
      cur.forEach((c,i)=>{const H=hands[i];c.q.visible=H.in&&S.mode==='play';if(!c.q.visible)return;const p=ctr(...cellOf(H));c.b.position.copy(p);c.w[0].position.set(p.x,-R+.01,p.z);c.w[1].position.set(p.x,p.y,-R+.01);c.w[2].position.set(-R+.01,p.y,p.z);});
    },
    lights(){return [1.5,1.7];},
    hint(inside,now){const left=items.filter(q=>!q.done);if(left.length===1&&left[0].heavy){left[0].hint=now+7000;return 'heavy';}const it=left.find(q=>q.by.length)||left.find(q=>!q.heavy)||left[0];it.hint=now+7000;return 'cubeHint';}
  };
  return G;
};
