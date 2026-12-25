import * as THREE from 'three';
import {readWish, wishURL} from './wish-link.mjs';

const canvas=document.querySelector('#scene');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(40,innerWidth/innerHeight,.1,100);camera.position.set(0,.8,15.5);
const world=new THREE.Group();world.position.x=1.25;scene.add(world);
scene.add(new THREE.AmbientLight('#b9d5ef',1.2));
const key=new THREE.PointLight('#b7e0ff',52,28,1.7);key.position.set(-1,6,5);scene.add(key);
const fill=new THREE.PointLight('#7abaff',32,20,1.8);fill.position.set(5,-2,2);scene.add(fill);
const rim=new THREE.PointLight('#e2f3ff',28,22,1.8);rim.position.set(-5,0,-5);scene.add(rim);
const rand=(a,b)=>a+Math.random()*(b-a);

// A deep evergreen core and many short, irregular bough tips create a fuller conifer silhouette.
const core=new THREE.Mesh(new THREE.ConeGeometry(2.02,7.45,32,12),new THREE.MeshStandardMaterial({color:'#102437',emissive:'#0b1e30',emissiveIntensity:.34,metalness:.18,roughness:.56,transparent:true,depthWrite:false,opacity:.18}));core.position.y=-.12;world.add(core);
const foliageGeometry=new THREE.ConeGeometry(.027,.24,5,1);
const foliageMaterial=new THREE.MeshStandardMaterial({color:'#5793ba',emissive:'#15334b',emissiveIntensity:.62,metalness:.34,roughness:.38,transparent:true,opacity:.9});
const leafCount=14000;
const foliage=new THREE.InstancedMesh(foliageGeometry,foliageMaterial,leafCount);foliage.instanceMatrix.setUsage(THREE.StaticDrawUsage);
const dummy=new THREE.Object3D();const leafColor=new THREE.Color();
for(let i=0;i<leafCount;i++){
  const t=rand(.025,.985),y=-3.76+t*7.28,outer=.14+(1-t)*2.18,angle=rand(0,Math.PI*2),rad=outer*rand(.76,1.02);
  dummy.position.set(Math.cos(angle)*rad,y+rand(-.16,.16),Math.sin(angle)*rad*.73);
  const direction=new THREE.Vector3(Math.cos(angle)*rand(.65,.9),rand(-.6,-.25),Math.sin(angle)*rand(.5,.75)).normalize();
  dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);
  const scale=rand(.72,1.34);dummy.scale.set(scale,scale,scale);dummy.updateMatrix();foliage.setMatrixAt(i,dummy.matrix);
  const tint=Math.random();leafColor.set(tint<.2?'#d6efff':tint<.62?'#8cb7d4':tint<.9?'#456c8b':'#afcde1');foliage.setColorAt(i,leafColor);
}
foliage.instanceMatrix.needsUpdate=true;if(foliage.instanceColor)foliage.instanceColor.needsUpdate=true;world.add(foliage);
import {winterLights} from './lights.js';
const updateLights=winterLights(world);

import {decorate} from './ornaments.js';
const updateOrnaments=decorate(world);

const starShape=new THREE.Shape();
for(let i=0;i<16;i++){
  const a=i*Math.PI/8, r=i%2?.054:i%4?.145:.34;
  starShape[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);
}
starShape.closePath();
const treeStar=new THREE.Mesh(new THREE.ShapeGeometry(starShape),new THREE.MeshBasicMaterial({
  color:0xffffff,side:THREE.DoubleSide,transparent:true,depthWrite:false
}));
treeStar.position.set(0,3.94,.03);
world.add(treeStar);

const floorCount=7800,floorPositions=new Float32Array(floorCount*3),floorColors=new Float32Array(floorCount*3);for(let i=0;i<floorCount;i++){const a=rand(0,Math.PI*2),r=i<4300?rand(.2,2.8):Math.sqrt(rand(1,7.6*7.6)),j=i*3;floorPositions[j]=Math.cos(a)*r;floorPositions[j+1]=-4.27+rand(-.025,.025);floorPositions[j+2]=Math.sin(a)*r;const c=new THREE.Color(Math.random()<.78?'#88c7ee':'#d8f1ff');floorColors[j]=c.r;floorColors[j+1]=c.g;floorColors[j+2]=c.b}
const floorGeometry=new THREE.BufferGeometry();floorGeometry.setAttribute('position',new THREE.BufferAttribute(floorPositions,3));floorGeometry.setAttribute('color',new THREE.BufferAttribute(floorColors,3));const floorGlitter=new THREE.Points(floorGeometry,new THREE.PointsMaterial({size:.047,transparent:true,opacity:.88,depthWrite:false,vertexColors:true,blending:THREE.AdditiveBlending}));
world.add(floorGlitter);
const snowCount=3200,snowPositions=new Float32Array(snowCount*3);for(let i=0;i<snowCount;i++){const j=i*3;snowPositions[j]=rand(-9,9);snowPositions[j+1]=rand(-5,6);snowPositions[j+2]=rand(-5,-1.6)}
const snowGeometry=new THREE.BufferGeometry();snowGeometry.setAttribute('position',new THREE.BufferAttribute(snowPositions,3));const snow=new THREE.Points(snowGeometry,new THREE.PointsMaterial({color:'#b9dcf5',size:.026,transparent:true,opacity:.48,depthWrite:false}));scene.add(snow);

let mode='tree',handX=.5,handSeen=false,uiHidden=false,faceDetector=null,handDetector=null,wishArmed=false,sending=false;
const textState={tree:['A SMALL RITUAL OF LIGHT','A wish made<br>of <em>winter light.</em>','Gather the stars. Let them drift.<br>Send one wish where it belongs.','A tree, waiting to glow'],scatter:['LET THE NIGHT OPEN','Let the stars<br><em>find you.</em>','Open your hand and let the winter light go.','Winter light, set free'],wish:['A WISH FOR SOMEONE DEAR','Hold this<br><em>little wish.</em>','Open your hand, then pinch to send your wish.','A wish, held in a moment'],sent:['SENT WITH LOVE','It found<br><em>its way.</em>','A little light, sent just for you.','The wish found its person']};
const kicker=document.querySelector('#mode-kicker'),headline=document.querySelector('#hero-title'),heroCopy=document.querySelector('#hero-copy'),caption=document.querySelector('#scene-caption-text'),wishStage=document.querySelector('#wish-stage'),messageEl=document.querySelector('#wish-message');
let recipient='Someone dear',customWish='May the light you give find its way back to you.';
let gift=null, brokenLink=false;
try {gift=readWish(location.hash)} catch {brokenLink=true}
const initialHash=location.hash;
addEventListener('hashchange',()=>{if(location.hash!==initialHash)location.reload()});
if(gift){
  recipient=gift.name;
  customWish=gift.message;
  document.body.classList.add('gift');
  textState.tree=['A CHRISTMAS WISH','A little light<br><em>for you.</em>','Start the camera and make a finger heart<br>to open your Christmas wish.','Your wish is waiting'];
  textState.scatter[2]='Make a finger heart to open your wish.';
  kicker.textContent=textState.tree[0];
  headline.innerHTML=textState.tree[1];
  heroCopy.innerHTML=textState.tree[2];
  caption.textContent=textState.tree[3];
  document.querySelector('.edition').textContent='A GIFT FOR '+recipient;
  document.querySelector('[data-action="wish"] small').textContent='Open your gift';
  document.querySelector('.privacy-note').textContent='Your camera stays on this device. You can also tap Finger heart.';
}
if(brokenLink){
  document.body.classList.add('gift','broken-link');
  headline.innerHTML='One piece<br><em>is missing.</em>';
  heroCopy.textContent='This gift link is incomplete. Ask for the full link again, including everything after #wish.';
  document.querySelector('.hero-actions').hidden=true;
  document.querySelector('.gesture-guide').hidden=true;
  document.querySelector('.privacy-note').hidden=true;
}
function putLines(el,text){el.replaceChildren();text.split('\n').forEach((line,i)=>{if(i)el.append(document.createElement('br'));el.append(document.createTextNode(line))})}
function renderWish(){document.querySelector('#recipient-display').textContent=recipient;putLines(messageEl,customWish)}
function revealWish(show){
  wishStage.setAttribute('aria-hidden',String(!show));
  if(show)renderWish();
  wishStage.classList.toggle('visible',show);
}
function setMode(next,manual=false){if(sending||!['tree','scatter','wish'].includes(next))return;if(mode===next)return;mode=next;const d=textState[next];kicker.textContent=d[0];headline.innerHTML=d[1];heroCopy.innerHTML=d[2];caption.textContent=d[3];revealWish(mode==='wish');document.querySelectorAll('.gesture-item').forEach(el=>el.classList.toggle('active',el.dataset.action===mode));if(next==='wish'){wishArmed=false;if(mediaStream)promptWish()}if(manual)toast(next==='wish'?'Open your hand, then pinch to send.':next==='tree'?'The tree is gathering.':'Let the winter light go.')}
let toastTimer;function toast(text){const el=document.querySelector('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2100)}

import {classify,poseFilter} from './gestures.mjs?v=3';

const webcam=document.querySelector('#webcam');
const handStatus=document.querySelector('#hand-status');
const cameraButton=document.querySelector('#camera-start');
const cameraLabel=document.querySelector('#camera-label');
const visionPath=new URL('./assets/vision/',import.meta.url).href;
let mediaStream=null,cameraBusy=false,vision,trackingFrame,filterPose=poseFilter();

const poses=document.querySelector('#poses');
const hint=document.querySelector('#hand-hint');
const nextIcon=document.querySelector('#next-icon');
const guideFoot=document.querySelector('.guide-foot');
document.querySelector('#show-poses').addEventListener('click',()=>poses.showModal());
poses.addEventListener('click',e=>{if(e.target===poses)poses.close()});
poses.addEventListener('close',()=>{filterPose=poseFilter()});

function reportHand(label,instruction='',next='') {
  if(handStatus.textContent!==label)handStatus.textContent=label;
  if(hint.textContent!==instruction)hint.textContent=instruction;
  if(nextIcon.dataset.action!==next){
    nextIcon.dataset.action=next;
    nextIcon.hidden=!next;
    if(next)nextIcon.src='./assets/hands/'+next+'.png';
  }
}
function guideStart(){
  if(gift && mode!=='wish')reportHand('Make a finger heart','Cross thumb and index. Curl the other three in.','wish');
  else reportHand('Show your hand','Hold your palm up to the camera.','scatter');
}
function promptWish(){
  if(wishArmed) reportHand('Ready to send','Pinch thumb and index. Keep three fingers up.','send');
  else reportHand('Wish revealed','Open your hand before pinching.','scatter');
}
// Load the large files together. A temporarily stalled connection can
// recover without asking for camera access a second time.
const visionAssets=new Map();
async function getVisionAsset(name,progress){
  if(visionAssets.has(name))return visionAssets.get(name);
  const request=(async()=>{
    for(let attempt=0;attempt<2;attempt++){
      const controller=new AbortController();
      let timer;
      const arm=()=>{
        clearTimeout(timer);
        timer=setTimeout(()=>controller.abort(),22000);
      };
      try{
        arm();
        const response=await fetch(visionPath+name,{signal:controller.signal});
        if(!response.ok)throw new Error('Asset unavailable: '+response.status);
        const reader=response.body.getReader();
        const chunks=[];
        let length=0;
        for(;;){
          const {done,value}=await reader.read();
          if(done)break;
          chunks.push(value);
          length+=value.length;
          progress(name,length);
          arm();
        }
        if(length!==assetSizes[name])throw new Error('Incomplete motion model');
        return new Blob(chunks,{type:name.endsWith('.wasm')?'application/wasm':'application/octet-stream'});
      }catch(error){
        if(attempt)throw error;
        reportHand('Reconnecting…','You can also tap Finger heart.','wish');
      }finally{clearTimeout(timer)}
    }
  })();
  visionAssets.set(name,request);
  try{return await request}
  catch(error){visionAssets.delete(name);throw error}
}
const assetSizes={'vision_wasm_internal.wasm':13793926,'hand_landmarker.task':7819105};
async function startHandDetector(){
  if(handDetector)return;
  const loaded={};
  const total=Object.values(assetSizes).reduce((a,b)=>a+b);
  function update(name,size){
    loaded[name]=size;
    if(!mediaStream||!cameraBusy)return;
    const percent=Math.min(100,Math.floor(100*Object.values(loaded).reduce((a,b)=>a+b,0)/total));
    reportHand(percent===100?'Starting gestures…':'Loading gestures · '+percent+'%','You can also tap Finger heart.','wish');
  }
  const [{FilesetResolver,HandLandmarker},wasm,model]=await Promise.all([
    import('./assets/vision/vision_bundle.mjs'),
    getVisionAsset('vision_wasm_internal.wasm',update),
    getVisionAsset('hand_landmarker.task',update)
  ]);
  if(!vision){
    vision=await FilesetResolver.forVisionTasks(visionPath.slice(0,-1));
    vision.wasmBinaryPath=URL.createObjectURL(wasm);
  }
  handDetector=await HandLandmarker.createFromOptions(vision,{
    baseOptions:{modelAssetBuffer:new Uint8Array(await model.arrayBuffer()),delegate:'CPU'},
    runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.36,
    minHandPresenceConfidence:.4,minTrackingConfidence:.4
  });
}
// A single local face detection at delivery, independent of the hand loop.
async function deliveryTarget(){
  try {
    const {FaceDetector}=await import('./assets/vision/vision_bundle.mjs');
    faceDetector??=await FaceDetector.createFromOptions(vision,{
      baseOptions:{modelAssetPath:visionPath+'face.tflite'},runningMode:'IMAGE',minDetectionConfidence:.55
    });
    if (!mediaStream || webcam.readyState<2) return null;
    const box=faceDetector.detect(webcam).detections[0]?.boundingBox;
    if(!box)return null;
    return {
      x:THREE.MathUtils.clamp(1-(box.originX+box.width/2)/webcam.videoWidth,.08,.92),
      y:THREE.MathUtils.clamp((box.originY+box.height*.48)/webcam.videoHeight,.1,.84)
    };
  } catch(error) {
    console.warn('Using the center of the camera preview for delivery',error);
    return null;
  }
}
const handOverlay=document.querySelector('#hand-overlay');const handCtx=handOverlay.getContext('2d');let lastHandCheck=0;
const handLinks=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
function clearHandOverlay(){if(handOverlay.width&&handOverlay.height)handCtx.clearRect(0,0,handOverlay.width,handOverlay.height)}
function drawHandOverlay(lm){const rect=handOverlay.getBoundingClientRect();if(!rect.width||!rect.height)return;const dpr=Math.min(devicePixelRatio||1,2),w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);if(handOverlay.width!==w||handOverlay.height!==h){handOverlay.width=w;handOverlay.height=h}handCtx.setTransform(dpr,0,0,dpr,0,0);handCtx.clearRect(0,0,rect.width,rect.height);const px=p=>({x:(1-p.x)*rect.width,y:p.y*rect.height});handCtx.lineWidth=1.5;handCtx.lineCap='round';handCtx.strokeStyle='rgba(189,231,255,.9)';handCtx.shadowColor='rgba(124,205,255,.72)';handCtx.shadowBlur=6;for(const[a,b]of handLinks){const p=px(lm[a]),q=px(lm[b]);handCtx.beginPath();handCtx.moveTo(p.x,p.y);handCtx.lineTo(q.x,q.y);handCtx.stroke()}handCtx.shadowBlur=0;for(let i=0;i<lm.length;i++){const p=px(lm[i]);handCtx.beginPath();handCtx.arc(p.x,p.y,i===0?2.2:2.7,0,Math.PI*2);handCtx.fillStyle=[4,8,12,16,20].includes(i)?'#f0fbff':'#9bd9ff';handCtx.fill()}}
const poseLabels={open:'Open palm',fist:'Fist',heart:'Finger heart',pinch:'Pinch',neutral:'Hand found'};
function handleHand(lm,worldLm,now){
  if(sending || dialog.open || poses.open)return;
  if(!lm?.length){
    handSeen=false;
    clearHandOverlay();
    filterPose('',now);
    guideStart();
    return;
  }
  handSeen=true;
  drawHandOverlay(lm);
  handX=THREE.MathUtils.lerp(handX,1-lm[9].x,.16);
  const pose=classify(lm,worldLm,webcam.videoWidth/webcam.videoHeight);
  const confirmed=filterPose(pose,now);
  if(mode==='wish'){
    if(confirmed==='fist'){
      setMode('tree');
    }else{
      if(confirmed==='open')wishArmed=true;
      if(wishArmed && confirmed==='pinch'){
        wishArmed=false;
        sendWish();
        return;
      }
      promptWish();
      return;
    }
  }else if(confirmed==='fist')setMode('tree');
  else if(confirmed==='open')setMode('scatter');
  else if(confirmed==='heart'){setMode('wish');return}
  if(!confirmed){
    reportHand('Hand found','Hold your pose for a moment.');
    return;
  }
  const feedback={
    open:['Close your fist to gather the stars.','tree'],
    fist:['Open your hand to scatter the stars.','scatter'],
    neutral:['Cross thumb and index to reveal a wish.','wish'],
    pinch:['Make a finger heart first. Curl the other three fingers.','wish']
  };
  if(gift && !['heart','pinch'].includes(pose))reportHand(poseLabels[pose],'Make a finger heart to open your gift.','wish');
  else reportHand(poseLabels[pose],...feedback[pose]);
}

let previousVideoTime=-1,failedFrames=0;
function nextCameraFrame(){
  trackingFrame=webcam.requestVideoFrameCallback
    ? webcam.requestVideoFrameCallback(trackFrame)
    : requestAnimationFrame(trackFrame);
}
function trackFrame(now){
  if(!mediaStream)return;
  nextCameraFrame();
  if(webcam.readyState<2 || webcam.currentTime===previousVideoTime || now-lastHandCheck<45 || sending)return;
  lastHandCheck=now;
  previousVideoTime=webcam.currentTime;
  try {
    const result=handDetector.detectForVideo(webcam,now);
    handleHand(result.landmarks[0],result.worldLandmarks?.[0],now);
    failedFrames=0;
  }catch(error){
    if(!failedFrames)console.error('Hand tracking failed',error);
    if(++failedFrames>=3){
      stopCamera('Tracking failed · Try again');
      handDetector.close();
      handDetector=null;
    }
  }
}
async function sendWish(){
  if(sending)return;if(gift && mode!=='wish'){toast('Make a finger heart to open your wish first.');return}if(!mediaStream||!handDetector||cameraBusy){toast('Start the camera before sending your wish.');return}
  sending=true;
  reportHand('Sending your wish…');
  clearHandOverlay();
  const facePoint=await deliveryTarget();
  if(!mediaStream){sending=false;return}
  mode='sent';wishStage.classList.add('visible');kicker.textContent=textState.sent[0];headline.innerHTML=textState.sent[1];heroCopy.innerHTML=textState.sent[2];caption.textContent=textState.sent[3];document.querySelectorAll('.gesture-item').forEach(el=>el.classList.toggle('active',el.dataset.action==='send'));
  const starEl=document.querySelector('#delivery-star'),videoRect=webcam.getBoundingClientRect(),messageRect=messageEl.getBoundingClientRect();const startX=messageRect.left+messageRect.width*.5,startY=messageRect.top+messageRect.height*.45;const target=facePoint||{x:.5,y:.46};const endX=videoRect.left+target.x*videoRect.width,endY=videoRect.top+target.y*videoRect.height;
  starEl.style.left=`${startX}px`;starEl.style.top=`${startY}px`;starEl.style.opacity='1';messageEl.style.transition='opacity .25s,filter .25s,transform .25s';messageEl.style.opacity='0';messageEl.style.filter='blur(8px)';messageEl.style.transform='scale(.82)';wishStage.style.opacity='0';
  starEl.animate([{left:`${startX}px`,top:`${startY}px`,transform:'translate(-50%,-50%) scale(.35) rotate(-30deg)',opacity:0},{offset:.18,left:`${startX}px`,top:`${startY}px`,transform:'translate(-50%,-50%) scale(1.45) rotate(25deg)',opacity:1},{left:`${endX}px`,top:`${endY}px`,transform:'translate(-50%,-50%) scale(.62) rotate(185deg)',opacity:1}],{duration:1900,easing:'cubic-bezier(.16,.8,.2,1)',fill:'none'}).onfinish=()=>{starEl.style.opacity='0';const glow=document.querySelector('#arrival-glow');glow.style.left=`${endX}px`;glow.style.top=`${endY}px`;glow.classList.remove('show');void glow.offsetWidth;glow.classList.add('show');if(mediaStream)reportHand('Wish delivered');toast('Your wish found its way.');setTimeout(()=>{sending=false;filterPose=poseFilter();mode='tree';revealWish(false);wishStage.style.opacity='';messageEl.style.opacity='';messageEl.style.filter='';messageEl.style.transform='';const d=textState.tree;kicker.textContent=d[0];headline.innerHTML=d[1];heroCopy.innerHTML=d[2];caption.textContent=d[3];document.querySelectorAll('.gesture-item').forEach(el=>el.classList.toggle('active',el.dataset.action==='tree'))},2600)};
}
function stopCamera(reason='Camera off'){
  guideFoot.classList.toggle('has-error',reason!=='Camera off');
  if(webcam.cancelVideoFrameCallback)webcam.cancelVideoFrameCallback(trackingFrame);
  else cancelAnimationFrame(trackingFrame);
  mediaStream?.getTracks().forEach(track=>track.stop());
  mediaStream=null;
  webcam.srcObject=null;
  handSeen=false;
  if(slowFrames>=6||foliage.count<leafCount){
    slowFrames=0;
    renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));
    foliage.count=leafCount;
  }
  wishArmed=false;
  clearHandOverlay();
  document.querySelector('#camera-card').classList.remove('visible');
  document.querySelector('.camera-led').classList.remove('on');
  document.querySelector('#camera-state').textContent=reason;
  cameraLabel.textContent='Start camera';
  cameraButton.disabled=false;
  reportHand(reason);
}
async function startCamera(){
  if(cameraBusy)return;
  if(mediaStream){stopCamera();return}
  cameraBusy=cameraButton.disabled=true;
  guideFoot.classList.remove('has-error');
  cameraLabel.textContent='Connecting camera…';
  try{
    if(!navigator.mediaDevices?.getUserMedia)throw new Error('Open this page on localhost or HTTPS to use the camera.');
    mediaStream=await navigator.mediaDevices.getUserMedia({
      video:{facingMode:'user',width:{ideal:960},height:{ideal:720},aspectRatio:{ideal:4/3}},audio:false
    });
    webcam.srcObject=mediaStream;
    await webcam.play();
    const track=mediaStream.getVideoTracks()[0];
    track.onended=()=>{if(mediaStream?.getVideoTracks()[0]===track)stopCamera('Camera disconnected')};
    document.querySelector('#camera-card').classList.add('visible');
    document.querySelector('#camera-state').textContent='Starting hand tracking…';
    reportHand('Loading hand tracker…');
    cameraLabel.textContent='Loading gestures…';
    await startHandDetector();
    if(!mediaStream)return;
    previousVideoTime=-1;
    failedFrames=0;
    filterPose=poseFilter();
    document.querySelector('.camera-led').classList.add('on');
    document.querySelector('#camera-state').textContent='Hand tracking on';
    cameraLabel.textContent='Stop camera';
    guideStart();
    nextCameraFrame();
  }catch(error){
    console.error('Camera startup failed',error);
    const reason=mediaStream?'Hand tracker failed · Try again':error.name==='NotAllowedError'?'Allow camera access':'Camera unavailable';
    stopCamera(reason);
    toast(reason);
  }finally{
    cameraBusy=cameraButton.disabled=false;
  }
}
// The hand overlay and the delivery target share the actual video bounds,
 // even when a wide or portrait camera feed needs letterboxing.
const frame=webcam.closest('.camera-frame');
function fitVideo(){
  const scale=Math.min(frame.clientWidth/webcam.videoWidth,frame.clientHeight/webcam.videoHeight);
  if(!webcam.videoWidth || !webcam.videoHeight || !scale)return;
  webcam.parentElement.style.width=webcam.videoWidth*scale+'px';
  webcam.parentElement.style.height=webcam.videoHeight*scale+'px';
}
webcam.addEventListener('resize',fitVideo);
new ResizeObserver(fitVideo).observe(frame);
addEventListener('pagehide',()=>stopCamera());
document.querySelector('#camera-start').addEventListener('click',startCamera);
document.querySelectorAll('.gesture-item').forEach(el=>el.addEventListener('click',()=>{const action=el.dataset.action;if(action==='tree')setMode('tree',true);if(action==='scatter')setMode('scatter',true);if(action==='wish')setMode('wish',true);if(action==='send')sendWish()}));
const dialog=document.querySelector('#wish-editor');
const edit=document.querySelector('#edit-wish');
if(gift||brokenLink){
  dialog.remove();
  edit.remove();
}else{
  const nameInput=document.querySelector('#recipient-input');
  const messageInput=document.querySelector('#message-input');
  const form=document.querySelector('#wish-form');
  const preview=document.querySelector('#preview-wish');
  const urlField=document.querySelector('#wish-url');
  const status=document.querySelector('#share-status');
  const local=location.protocol!=='https:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  document.querySelector('#local-warning').hidden=!local;
  if(local)document.querySelector('#copy-wish').textContent='Copy preview link';
  let revision=0;
  function updateDraft(){
    revision++;
    urlField.hidden=true;
    urlField.value='';
    status.textContent='';
    recipient=nameInput.value.trim()||'Someone dear';
    customWish=messageInput.value.trim();
    messageInput.setCustomValidity(customWish?'':'Write a wish first.');
    if(!customWish){preview.removeAttribute('href');return}
    preview.href=wishURL(location.href,recipient,customWish);
    if(mode==='wish')renderWish();
  }
  edit.addEventListener('click',()=>{
    updateDraft();
    dialog.showModal();
  });
  form.addEventListener('input',updateDraft);
  document.querySelector('#close-editor').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{
    if(!customWish){
      customWish='May the light you give find its way back to you.';
      messageInput.value=customWish;
      if(mode==='wish')renderWish();
    }
  });
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    const link=preview.href, version=revision;
    try{
      await navigator.clipboard.writeText(link);
      if(version===revision)status.textContent=local?'Preview link copied for this device.':'Wish link copied. Send it to your recipient.';
    }catch{
      if(version!==revision)return;
      status.textContent='Copy the full link below.';
      urlField.hidden=false;
      urlField.value=link;
      urlField.focus();
      urlField.select();
    }
  });
}
addEventListener('keydown',e=>{if(brokenLink||dialog.open||poses.open)return;if(e.key==='1')setMode('tree',true);if(e.key==='2')setMode('scatter',true);if(e.key==='3')setMode('wish',true);if(e.key==='4')sendWish();if(e.key.toLowerCase()==='h'){uiHidden=!uiHidden;document.querySelector('.experience').classList.toggle('ui-hidden',uiHidden)}});

const clock=new THREE.Clock();
let elapsed=0,slowFrames=0;
function adaptForTracking(dt){
  if(!mediaStream || document.hidden)return;
  slowFrames=dt>.08 ? slowFrames+1 : 0;
  if(slowFrames===6 && foliage.count===leafCount){
    renderer.setPixelRatio(Math.min(1,devicePixelRatio));
    foliage.count=7000;
  }
}
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.3);
  elapsed+=dt;
  adaptForTracking(dt);
  const density=renderer.getPixelRatio()*Math.min(1.25,Math.max(.68,innerHeight/900));
  const dispersed=updateLights(elapsed,dt,mode,density*Math.sqrt(world.scale.x));
  const solid=(1-dispersed)**2;
  foliageMaterial.opacity=.76*solid;
  core.material.opacity=.15*solid;
  foliage.visible=core.visible=solid>.012;
  updateOrnaments(elapsed,dispersed,density);
  treeStar.rotation.z=Math.sin(elapsed*.75)*.06;
  treeStar.material.opacity=solid;
  world.rotation.y=THREE.MathUtils.lerp(world.rotation.y,handSeen?(handX-.5)*1.45:Math.sin(elapsed*.17)*.095,Math.min(1,dt*1.9));
  snow.rotation.y=elapsed*.008;
  renderer.render(scene,camera);
}
animate();
function layoutScene(){const mobile=innerWidth<=760;floorGlitter.material.size=mobile?.025:.047;world.scale.setScalar(mobile?Math.min(.51,innerWidth/innerHeight*1.13,Math.max(.32,(innerHeight-390)/innerHeight*1.12)):1);world.position.set(mobile?0:1.25,mobile?-.20:.8,0);camera.position.set(0,mobile?.55:.8,15.5);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}layoutScene();addEventListener('resize',()=>{layoutScene();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))});
