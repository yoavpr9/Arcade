// Shape cube: a 4x4x4 grid, ten colored shapes and ten faded cells of the same color and shape.
// A shape stays wherever it is put down. One of them is too heavy for a single hand.
(window.ARCADE=window.ARCADE||{}).cube=X=>{
  const {THREE,V,std,add,clamp,rnd,beep,noise,sparks,hands,S,badge}=X;
  const N=4,C=.82,R=N*C/2,GRAB=C*1.15,g=new THREE.Group();g.position.set(0,-.4,0);g.scale.setScalar(.88);g.rotation.set(.34,-.4,0,'XYZ');
  const ctr=(i,j,k)=>V((i+.5)*C-R,(j+.5)*C-R,(k+.5)*C-R),cellOf=p=>['x','y','z'].map(a=>clamp(Math.floor((p[a]+R)/C),0,N-1)),key=c=>c.join();
  // three gridded walls as in the reference, faint edges for the rest
  {const p=[],q=[];for(let i=0;i<=N;i++){const t=i*C-R;p.push(t,-R,-R,t,-R,R,-R,-R,t,R,-R,t, t,-R,-R,t,R,-R,-R,t,-R,R,t,-R, -R,-R,t,-R,R,t,-R,t,-R,-R,t,R);for(let j=0;j<=N;j++){const u=j*C-R;q.push(t,u,-R,t,u,R,t,-R,u,t,R,u,-R,t,u,R,t,u);}}
    const ln=(a,c,o)=>{const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.add(new THREE.LineSegments(e,new THREE.LineBasicMaterial({color:c,transparent:true,opacity:o,fog:false,depthWrite:false})));};ln(p,'#8fd8ff',.75);ln(q,'#4f8fc0',.1);
    [['#ff4a4a',0,1,0],['#36e08a',1,0,0],['#4aa0ff',0,0,1]].forEach(([c,x,y,z])=>{const m=add(new THREE.CylinderGeometry(.022,.022,2*R+.5,8),new THREE.MeshBasicMaterial({color:c,fog:false}),0,0,0,g);m.position.set(x?.25:-R,y?.25:-R,z?.25:-R);m.quaternion.setFromUnitVectors(V(0,1,0),V(x,y,z));const k=add(new THREE.ConeGeometry(.07,.2,12),m.material,0,0,0,g);k.position.set(x?R+.55:-R,y?R+.55:-R,z?R+.55:-R);k.quaternion.copy(m.quaternion);});}
  const ext=(f,d=.2)=>{const s=new THREE.Shape();f(s);const e=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2,curveSegments:20});e.center();return e;};
  const poly=(s,n,f)=>{for(let i=0;i<n;i++){const [a,r]=f(i);s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);}s.closePath();};
  const KIND=[
    ['star','#ffd21f',ext(s=>poly(s,10,i=>[i*Math.PI/5,i%2?.13:.31]))],['heart','#ff2d3f',ext(s=>{s.moveTo(0,-.27);s.bezierCurveTo(-.5,.05,-.27,.38,0,.15);s.bezierCurveTo(.27,.38,.5,.05,0,-.27);})],
    ['ball','#2f6bff',new THREE.SphereGeometry(.26,24,18)],['box','#22c55e',new THREE.BoxGeometry(.46,.46,.46)],['cone','#ff8a1f',new THREE.ConeGeometry(.27,.52,24)],['ring','#9b4dff',new THREE.TorusGeometry(.19,.085,14,28)],
    ['cross','#f1f4ff',ext(s=>{const a=.1,b=.28;[[-a,b],[a,b],[a,a],[b,a],[b,-a],[a,-a],[a,-b],[-a,-b],[-a,-a],[-b,-a],[-b,a],[-a,a]].forEach((p,i)=>s[i?'lineTo':'moveTo'](...p));s.closePath();})],
    ['diamond','#1fe0e8',new THREE.OctahedronGeometry(.31)],['moon','#ff6fc8',ext(s=>{s.absarc(0,0,.29,.75,2*Math.PI-.75,false);s.absarc(.16,0,.215,2*Math.PI-1.15,1.15,true);})],['can','#b6f02a',new THREE.CylinderGeometry(.2,.2,.46,24)]];
  const cellG=new THREE.BoxGeometry(C*.96,C*.96,C*.96),cellE=new THREE.EdgesGeometry(cellG);
  const items=KIND.map(([name,color,geo])=>{
    const heavy=name==='box',m=std(color,{roughness:.35,emissive:color,emissiveIntensity:.28,fog:false}),p=new THREE.Group();const b=add(geo,m,0,0,0,p);b.castShadow=true;
    if(heavy)[[1,X.PCOL[0]],[-1,X.PCOL[1]]].forEach(([s,c])=>{const h=add(new THREE.TorusGeometry(.12,.035,10,20,Math.PI),std(c,{emissive:c,emissiveIntensity:.4}),s*.23,0,0,p);h.rotation.z=-s*Math.PI/2;});
    const t=new THREE.Group(),fm=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.13,depthWrite:false,fog:false}),gm=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.3,depthWrite:false,fog:false}),em=new THREE.LineBasicMaterial({color,transparent:true,opacity:.55,fog:false});
    add(cellG,fm,0,0,0,t);const gh=add(geo,gm,0,0,0,t);t.add(new THREE.LineSegments(cellE,em));g.add(p,t);
    return {name,color,heavy,p,m,t,gh,fm,gm,em,cell:null,home:null,pos:V(0,0,0),by:[],done:false,hint:0};});
  // a colored box and its shadows on the walls show where each hand is
  const cur=hands.map(H=>{const c=X.PCOL[H.i],q=new THREE.Group(),lm=new THREE.LineBasicMaterial({color:c,fog:false}),b=new THREE.LineSegments(cellE,lm),pm=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false,fog:false}),pl=new THREE.PlaneGeometry(C*.94,C*.94),w=[0,1,2].map(()=>add(pl,pm,0,0,0,q));w[0].rotation.x=-Math.PI/2;w[2].rotation.y=Math.PI/2;q.add(b);g.add(q);return {q,b,w};});
  const free=(p,me)=>{let b=null,m=1e9;const used=new Set(items.filter(i=>i!==me&&!i.by.length).map(i=>key(i.cell)));for(let i=0;i<N;i++)for(let j=0;j<N;j++)for(let k=0;k<N;k++){if(used.has(i+','+j+','+k))continue;const d=ctr(i,j,k).distanceToSquared(p);if(d<m){m=d;b=[i,j,k];}}return b;};
  function put(it){
    const who=it.by;
    it.by.forEach(H=>{H.item=null;H.used=true;});it.by=[];it.cell=free(it.pos,it);
    if(key(it.cell)===key(it.home)){it.done=true;sparks(g.localToWorld(ctr(...it.cell)),34,it.color,3);[659,784,1047].forEach((f,i)=>beep(f,.12,i*.08));X.progress('cubeGood',who);if(items.every(q=>q.done))X.win();}
    else if(items.some(q=>q!==it&&!q.done&&key(q.home)===key(it.cell))){X.buzz(who);X.react('cubeWrong',.7);}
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
        it.p.rotation.y=it.done?0:Math.sin(now/900+it.home[0])*.5;it.gh.rotation.y=0;it.gh.visible=!it.done;const near=!held&&!it.done&&S.mode==='play'&&hands.some(H=>H.in&&!H.item&&it.pos.distanceTo(V(H.x,H.y,H.z))<GRAB),hin=it.hint>now?.5+.5*Math.sin(now/110):0;
        it.p.scale.setScalar(near||held?1.18:1);it.m.emissiveIntensity=it.done?.45+.15*Math.sin(now/300):held?.6:near?.55:.28+hin*.6;
        it.fm.opacity=it.done?.22:held?.24+.14*Math.sin(now/130):.11+hin*.3;it.em.opacity=it.done?.9:held?1:.45+hin*.5;it.gm.opacity=held?.5:.26;});
      cur.forEach((c,i)=>{const H=hands[i];c.q.visible=H.in&&S.mode==='play';if(!c.q.visible)return;const p=ctr(...cellOf(H));c.b.position.copy(p);c.w[0].position.set(p.x,-R+.01,p.z);c.w[1].position.set(p.x,p.y,-R+.01);c.w[2].position.set(-R+.01,p.y,p.z);});
    },
    lights(){return [1.5,1.7];},
    hint(inside,now){const left=items.filter(q=>!q.done);if(left.length===1&&left[0].heavy){left[0].hint=now+7000;return 'heavy';}const it=left.find(q=>q.by.length)||left.find(q=>!q.heavy)||left[0];it.hint=now+7000;return 'cubeHint';}
  };
  return G;
};
