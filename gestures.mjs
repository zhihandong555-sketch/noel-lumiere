// Measure a bent index relative to the palm and closed fingers. In a
// crossed finger heart the tip can be nearer to the wrist than the PIP.
export function classify(points, world, aspect=1) {
  const xy = points.map(p => [p.x * aspect, p.y, 0]);
  const joints = world?.length === 21 ? world.map(p => [p.x,p.y,p.z]) : xy;
  function metric(hand) {
    const distance = (a,b) => Math.hypot(...hand[a].map((v,k)=>v-hand[b][k]));
    const unit=Math.max(distance(0,9),distance(5,17)*.8,.0001);
    return (a,b=0)=>distance(a,b)/unit;
  }
  const view=metric(xy), d=metric(joints);
  const extended = [8,12,16,20].map(i => d(i)>d(i-2)*1.12);
  const others = extended.slice(1).filter(Boolean).length;
  const gap=view(4,8);
  if (others>=2 && gap<.32 && d(4,8)<.47) return 'pinch';
  if (others + Number(extended[0]) >= 3) return 'open';

  // Proximity alone also occurs when the thumb lies across a fist.
  const near = (gap<.64 && d(4,8)<.68) || (gap<.8 && d(4,8)<.43);
  const thumbUp = d(4)>1.09 || view(4)>1.26;
  const raised = d(8)>d(12)+.16 || view(8)>view(12)+.23;
  const clearKnuckle = d(8,5)>.32 || view(8,5)>.48 || (d(8)>1.12 && d(8,12)>.37);
  if (others<=1 && near && thumbUp && raised && clearKnuckle) return 'heart';
  const closed = d(8)<d(6)*.87 && d(8,5)<.39 && d(8,12)<.36;
  if (!others && closed && d(4)<1.24 && !(near && thumbUp && raised)) return 'fist';
  return 'neutral';
}

// A short disagreement must not dismiss a wish while the fingers cross.
export function poseFilter() {
  let last='', since=0, previous=-Infinity, lastHeart=-Infinity, samples=0;
  return (pose,now) => {
    if (pose==='heart') lastHeart=now;
    if (!pose || pose!==last || now-previous>1000) {
      since=now;
      samples=0;
      last=pose;
    }
    previous=now;
    samples++;
    if (!pose || samples<2) return null;
    if (pose==='fist' && now-lastHeart<520) return null;
    const hold = pose==='fist' ? 260 : pose==='heart' ? 125 : 90;
    return now-since>=hold ? pose : null;
  };
}
