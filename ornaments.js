import * as T from 'three';

// Batch each repeated part so the individual hooks, facets and knots only
// add a handful of draw calls while the camera is tracking a hand.
export function decorate(world) {
  const trim = new T.Group();
  world.add(trim);
  const time = {value:0}, fade = {value:1};
  const v = (x,y,z)=>new T.Vector3(x,y,z);
  const tau=Math.PI*2, silver=0xeaf6ff, frost=0x92ceff, blue=0x367bdd;
  const batches=new Map();
  const pearl = new T.ShaderMaterial({
    uniforms:{time,fade},transparent:true,
    vertexShader:`
      varying vec3 N,C,P;
      void main(){
        C=instanceColor;
        P=position;
        N=normalize(normalMatrix*mat3(instanceMatrix)*normal);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 N,C,P;
      uniform float time,fade;
      void main(){
        vec3 n=normalize(N);
        float rim=pow(1.-max(0.,n.z),2.);
        float top=smoothstep(-.2,.85,n.y);
        float snow=smoothstep(.05,.85,-n.y);
        float line=abs(P.y+.06*sin(9.*atan(P.z,P.x)));
        vec3 c=C*(.37+.59*top+.3*snow)+vec3(.02,.063,.12);
        c+=vec3(.12,.23,.34)*snow;
        if(C.r<.3) c=mix(c,vec3(.83,.95,1.),.9*(1.-smoothstep(.01,.079,abs(line-.14))));
        vec3 lamp=normalize(vec3(-.52+.11*sin(time*1.5),.66,.72));
        c+=vec3(.83,.94,1.)*(.85*rim+.8*pow(max(dot(n,lamp),0.),19.));
        c+=vec3(1.)*pow(max(dot(n,lamp),0.),145.);
        c+=vec3(.5,.82,1.)*pow(max(0.,dot(n,normalize(vec3(.85,.32,.5)))),36.);
        gl_FragColor=vec4(c,fade);
      }`
  });
  const satin = new T.MeshPhongMaterial({shininess:44,specular:0x96c6da,transparent:true});
  const glint = new T.MeshBasicMaterial({transparent:true,toneMapped:false});
  const ball=new T.SphereGeometry(1,28,20), bead=new T.SphereGeometry(1,8,6);
  const silk = new T.MeshPhongMaterial({shininess:60,specular:0xf6faff,transparent:true,toneMapped:false});
  const twill=new T.BoxGeometry();
  const cap=new T.CylinderGeometry(.8,1,1,12), wire=new T.CylinderGeometry(1,1,1,6);
  const eye=new T.TorusGeometry(1,.18,5,12);
  const box=new T.BoxGeometry(), loop=new T.TorusGeometry(1,.16,6,24);
  const drop=new T.OctahedronGeometry(1);
  function part(geo,mat,color,p,scale,q=new T.Quaternion()){
    if(!batches.has(geo)) batches.set(geo,{mat,items:[]});
    batches.get(geo).items.push({color,matrix:new T.Matrix4().compose(p,q,scale)});
  }
  function segment(a,b,r,color=silver){
    const d=b.clone().sub(a);
    part(wire,glint,color,a.clone().lerp(b,.5),v(r,d.length(),r),new T.Quaternion().setFromUnitVectors(v(0,1,0),d.normalize()));
  }
  const rot=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
  const bulbs=[];
  function bulb(p,r,warm=false){bulbs.push([p,r,warm])}
  function flake(p,r,angle){
    const point=(a,length)=>p.clone().add(v(Math.cos(a)*length*r,Math.sin(a)*length*r,0));
    for(let k=0;k<6;k++){
      const a=k*tau/6+angle;
      segment(p,point(a,1),r*.061);
      for(const side of [-1,1]){
        const fork=point(a,.54);
        segment(fork,fork.clone().add(v(Math.cos(a+side*.87),Math.sin(a+side*.87),0).multiplyScalar(r*.39)),r*.053,silver);
      }
      part(bead,glint,silver,point(a,1),v(1,1,1).multiplyScalar(r*.075));
    }
    bulb(p,r*1.2);
  }
  function bauble(p,r,color){
    part(ball,pearl,color,p,v(r,r,r));
    part(cap,satin,silver,p.clone().add(v(0,r,0)),v(.29*r,.26*r,.29*r));
    part(eye,glint,silver,p.clone().add(v(0,r*1.23,0)),v(.16*r,.19*r,.16*r));
    segment(p.clone().add(v(0,1.39*r,0)),p.clone().add(v(0,1.39*r+.105,-.085)),.005,frost);
  }
  function pendant(p,r){
    const tip=p.clone().add(v(0,r*1.45,0));
    segment(tip,tip.clone().add(v(0,.15,-.07)),.006);
    part(drop,satin,frost,p,v(.52*r,1.49*r,.52*r),rot(0,.55,0));
    part(bead,glint,silver,tip,v(.028,.028,.028));
    bulb(p.clone().add(v(0,0,.42*r)),.115);
  }
  // Place ornaments on the outer tips, alternating sizes across the boughs.
  const rows=[
    ['s'],['b','i'],['f','s'],['i','b','f'],['s','f','b'],
    ['b','i','s','f'],['f','s','b','i'],['i','b','f','s','b'],
    ['b','s','i','b','f'],['f','b','s','f','i','s'],
    ['s','i','b','f','s','b','i']
  ];
  rows.forEach((row,j)=>{
    const y=2.99-.598*j, radius=.16+2.2*(3.52-y)/7.28;
    const put=(item,i,back)=>{
      const k=i+10*j, x=((i+.5)/row.length*2-1)*1.11+.046*Math.sin(3.7*k);
      const a=Math.asin(T.MathUtils.clamp(x,-.96,.96));
      const r=radius+.135;
      const p=v(r*Math.sin(a),y+.128*Math.sin(k*2.4+.3),(.75*radius+.17)*Math.cos(a)*(back?-1:1));
      const size=(.121+.005*j)*(1+.18*Math.cos(k*1.7));
      if(item==='f') flake(p,size*1.49,k*.42);
      if(item==='b'||item==='s')bauble(p,size,item==='b'?blue:(k%3? silver:frost));
      if(item==='i')pendant(p,size);
    };
    row.forEach((item,i)=>{put(item,i,false);put(row[row.length-1-i],i,true)});
  });
  // Staggered strands of ivory and ice-blue pin lights.
  for(let i=0;i<190;i++){
    const t=i/190, a=i*2.39996, y=3.46-7.02*t;
    const r=.26+2.25*t;
    bulb(v(Math.cos(a)*r,y+.08*Math.sin(7*a),Math.sin(a)*(.75*r+.03)),.12+.10*Math.sin(13*i)**2,i%3!==0);
  }

  // A pool of cool light reaches the snow and the pile of presents.
  const bounce=new T.PointLight(0xc5eaff,4.8,3.35,1.65);
  bounce.position.set(0,-3.45,3.12);
  trim.add(bounce);
  // Rigid boxes with fitted lids, two crossed ribbons, and tilted bow loops.
  function present(x,z,w,h,angle,paper,tape){
    const q=rot(0,angle,0), depth=w*.82;
    const at=(dx,dy,dz)=>v(dx,dy,dz).applyQuaternion(q).add(v(x,-4.25,z));
    function panel(color,y,sx,sy,sz){
      part(color===tape?twill:box,color===tape?silk:satin,color,at(0,y,0),v(sx,sy,sz),q);
    }
    panel(paper,h*.45,w,h*.9,depth);
    panel(paper,h*.92,w*1.065,h*.16,depth*1.075);
    panel(tape,h*.503,w*.138,h*1.01,depth*1.09);
    panel(tape,h*.505,w*1.08,h*1.015,depth*.16);
    for(const side of [-1,1]){
      const rotation=q.clone().multiply(rot(.25,0,side*.51));
      part(loop,silk,tape,at(side*w*.135,h+.09*w,0),v(w*.164,w*.082,w*.22),rotation);
    }
    part(bead,glint,tape,at(0,h+.04*w,0),v(.057,.055,.06));
  }
  present(-1.44,1.24,.69,.6,.32,0x306ac1,silver);
  present(-.93,1.69,.53,.42,-.22,silver,blue);
  present(-1.87,1.4,.36,.32,-.31,frost,silver);
  present(.96,1.46,.57,.61,-.27,0x9ed8ff,0xf8faff);
  present(1.52,1.47,.67,.48,.25,0x214e96,silver);
  present(.56,1.78,.44,.34,.2,0xdeeefa,0x4786c8);

  // Small snowman nestled between the packages. All parts share the
  // same local frame so his hat and scarf turn with the tree.
  const snowBody=new T.SphereGeometry(1,20,14);
  const knit=new T.TorusGeometry(1,.22,8,24);
  const carrot=new T.ConeGeometry(1,1,10);
  const ink=0x0b213a;
  const snow=(color,x,y,z,sx,sy=sx,sz=sx)=>part(snowBody,satin,color,v(x,y,z),v(sx,sy,sz));
  const base=-4.25, cx=-.12, cz=1.68;
  snow(0xe5f6ff,cx,base+.23,cz,.254,.252,.239);
  snow(0xffffff,cx,base+.56,cz,.189,.18,.18);
  for(const sign of [-1,1])snow(ink,cx+sign*.066,base+.576,cz+.168,.022);
  for(let i=0;i<2;i++)snow(ink,cx,base+.17+i*.109,cz+.233,.022);
  part(carrot,satin,0xff984b,v(cx+.026,base+.53,cz+.213),v(.032,.135,.032),rot(1.55,.41,0));
  part(knit,satin,blue,v(cx,base+.426,cz),v(.193,.179,.226),rot(Math.PI/2,.09,0));
  part(box,satin,blue,v(cx-.115,base+.333,cz+.2),v(.083,.223,.054),rot(.35,0,-.17));
  snow(blue,cx-.017,base+.69,cz,.175,.141,.18);
  part(knit,satin,0xc5e5ff,v(cx,base+.665,cz),v(.172,.17,.146),rot(Math.PI/2,-.15,0));
  snow(silver,cx-.056,base+.837,cz,.066);
  for(let i=0;i<72;i++){
    const a=i*2.4,r=1.42+1.16*Math.sin(i*25.31)**2;
    bulb(v(Math.cos(a)*r,-4.216,Math.sin(a)*r),.12+.18*Math.sin(7*i)**2,i%5===0);
  }

  for(const [geo,{mat,items}] of batches){
    const mesh=new T.InstancedMesh(geo,mat,items.length);
    items.forEach(({matrix,color},i)=>{
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,new T.Color(color));
    });
    mesh.renderOrder=2;
    trim.add(mesh);
  }

  const lampGeo=new T.BufferGeometry();
  lampGeo.setAttribute('position',new T.Float32BufferAttribute(bulbs.flatMap(([p])=>p.toArray()),3));
  lampGeo.setAttribute('bulb',new T.Float32BufferAttribute(bulbs.flatMap(([,r,w],i)=>[r,+w,i*37.7]),3));
  const pixels={value:1};
  const lampMat=new T.ShaderMaterial({
    uniforms:{time,fade,pixels},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float time,pixels;
      attribute vec3 bulb;
      varying float warm,brightness;
      void main(){
        vec4 pos=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*pos;
        brightness=.73+.27*sin(time*2.1+bulb.z);
        warm=bulb.y;
        gl_PointSize=bulb.x*1780.*pixels/-pos.z;
      }`,
    fragmentShader:`
      uniform float fade;
      varying float warm,brightness;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        vec3 tint=mix(vec3(.36,.79,1.),vec3(1.,.74,.4),warm);
        gl_FragColor=vec4(tint,fade*brightness*(.52*exp(-4.7*r)+2.3*exp(-56.*r)));
      }`
  });
  const lamps=new T.Points(lampGeo,lampMat);
  lamps.renderOrder=3;
  trim.add(lamps);
  return (seconds,dispersed,density)=>{
    trim.visible=dispersed<.79;
    fade.value=1-T.MathUtils.smoothstep(dispersed,0,.79);
    satin.opacity=glint.opacity=silk.opacity=fade.value;
    bounce.intensity=4.8*fade.value;
    time.value=seconds;
    pixels.value=density*world.scale.x;
  };
}
