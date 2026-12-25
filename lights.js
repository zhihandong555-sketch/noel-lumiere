import * as THREE from 'three';

// Positions are generated from a branch anchor and a per-spark clock on
// the GPU. No frame-by-frame position arrays cross the CPU/GPU boundary.
export function winterLights(world){
  const uniforms={
    time:{value:0}, release:{value:0}, wish:{value:0}, pixels:{value:1}, pulse:{value:0}
  };
  const count=19600;
  const anchors=new Float32Array(count*3), seeds=new Float32Array(count*4);
  for(let i=0;i<count;i++){
    const h=1-Math.pow(Math.random(),.72);
    anchors.set([h, Math.random()*Math.PI*2, Math.random()],3*i);
    seeds.set([Math.random(),Math.random(),Math.random(),Math.random()],4*i);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(anchors,3));
  geo.setAttribute('seed',new THREE.BufferAttribute(seeds,4));
  const mat=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      uniform float time,release,wish,pixels,pulse;
      attribute vec4 seed;
      varying vec3 tint;
      varying float power,star;
      void main(){
        float h=position.x, a=position.y, k=position.z;
        float speed=.15+.22*seed.y;
        float age=fract(seed.x+time*speed);
        float vapor=step(.68,k);
        float trail=step(.9,k);
        float orbit=step(.44,k)-vapor;
        float peel=smoothstep(.0,.83,release*1.28-.42*seed.z);
        float loose=max(vapor,peel);
        float life=age*loose;
        float lift=life*(.7+seed.w*2.4+peel*2.6);
        float angle=a+life*(.65+seed.y*1.6)+time*.045;
        float radius=(.15+2.28*(1.-h))*(.77+.29*seed.y+.08*vapor);
        float y=-3.77+7.38*h+.12*sin(a*6.+h*37.);
        float drift=(.32+seed.z*1.94)*life+peel*(.35+3.2*seed.w)*(.42+age);
        radius+=drift+pulse*(.45+seed.z);
        float wind=sin(1.7*y+time*1.85+seed.x*2.)*.24*life;
        vec3 p=vec3(cos(angle)*radius+wind, y+lift, sin(angle)*radius*.79);
        p.x+=life*.55*sin(time*.88+h*4.);
        p.y+=peel*(seed.y-.55)*2.6;
        // Glints chase each other up the same tapering ribbon.
        float t=fract(seed.x+time*(.037+seed.w*.023));
        float phi=29.84513*t-time*.63;
        float r=.12+2.72*(1.-t);
        float spread=pow(seed.y,3.)*.17;
        vec3 ribbon=vec3(cos(phi)*r+spread*cos(a),-3.88+7.81*t+spread*sin(a),sin(phi)*r);
        p=mix(p,ribbon,orbit*(1.-peel));
        float wave=pow(.5+.5*cos(18.84956*t-time*3.6),9.);
        float sparkle=pow(.5+.5*sin(seed.x*79.+time*(1.8+3.8*seed.z)),5.);
        float shine=.3+.7*sparkle;
        float fade=smoothstep(.0,.13,age)*(1.-smoothstep(.52,1.,age));
        float alpha=mix(1.,fade,loose);
        float w=a+time*(.08+seed.y*.1);
        vec3 ring=vec3(cos(w)*(3.15+seed.z*.94),sin(w)*(2.13+seed.z*.98),sin(a*4.)*.62);
        p=mix(p,ring,wish);
        power=mix(alpha*(.48+.73*shine),.54+.23*shine+wave*.82,orbit*(1.-peel));
        power=mix(power,.17+.46*shine,wish);
        power*=1.+pulse*.45;
        star=step(.972,seed.w);
        float size=(3.4+7.4*pow(seed.z,4.)+star*13.)*(.8+.45*shine);
        size+=orbit*(1.9+wave*6.)+trail*2.;
        tint=mix(vec3(.23,.63,1.),vec3(.91,.98,1.),seed.y);
        tint=mix(tint,vec3(.78,.93,1.),orbit*.8);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(size*pixels*15.5/-mv.z*(1.-.38*wish),1.2,54.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying float power,star;
      void main(){
        vec2 q=abs(gl_PointCoord*2.-1.);
        float d=dot(q,q);
        if(d>1.)discard;
        float halo=.22*exp(-4.*d);
        float light=halo+exp(-30.*d);
        float flare=exp(-65.*min(q.x,q.y))*(1.-sqrt(d));
        light=mix(light,.5*light+1.8*flare,star);
        gl_FragColor=vec4(tint,light*power);
      }`
  });
  const points=new THREE.Points(geo,mat);
  points.frustumCulled=false;
  points.renderOrder=4;
  world.add(points);

  // Soft diffraction around the crown, fading to zero at the edges.
  const crown=new THREE.Mesh(new THREE.PlaneGeometry(3.3,3.3),new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;uniform float time,release,wish;
      void main(){
        float r=length(q), a=atan(q.y,q.x);
        float ray=pow(abs(cos(a*2.)),90.)*exp(-4.9*r)+pow(abs(sin(a*2.)),40.)*exp(-9.*r);
        vec3 c=vec3(.23,.62,1.)*.54*exp(-5.7*r)+vec3(.86,.97,1.)*(1.1*exp(-16.*r)+ray*1.7);
        gl_FragColor=vec4(c/(.001+max(c.b,c.r)),max(c.b,c.r)*(1.-smoothstep(.6,1.,r))*(1.+.16*sin(time*2.))*(1.-.65*release)*(1.-wish));
      }`
  }));
  crown.position.set(0,3.94,.1);
  crown.renderOrder=5;
  world.add(crown);
  // A continuous core between the sparks keeps the path readable in motion.
  const path=[];
  for(let i=0;i<=640;i++){
    const t=i/640,r=.12+2.72*(1-t),phi=29.84513*t;
    path.push(new THREE.Vector3(Math.cos(phi)*r,-3.88+7.81*t,Math.sin(phi)*r));
  }
  const strand=new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),640,.012,5,false),
    new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:0xc4efff})
  );
  strand.renderOrder=3;
  world.add(strand);
  let prev='tree',since=0;
  return (time,dt,mode,scale)=>{
    if(mode!==prev){prev=mode;since=time}
    uniforms.time.value=time;
    uniforms.pixels.value=scale;
    const age=time-since;
    uniforms.pulse.value=mode==='scatter'?age*4.3*Math.exp(-2.45*age):0;
    for(const [key,target] of [['release',mode==='scatter'],['wish',mode==='wish'||mode==='sent']]){
      const v=uniforms[key];
      v.value+=(Number(target)-v.value)*(1-Math.exp(-dt*(target?2.35:3.6)));
    }
    const dispersed=Math.max(uniforms.release.value,uniforms.wish.value);
    strand.rotation.y=.63*time;
    strand.material.opacity=.72*(1-dispersed)**3;
    return dispersed;
  };
}
