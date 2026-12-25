// The fragment travels with the link. It is encoded, not a password.
export function wishURL(base, name, message){
  const url=new URL(base);
  url.search='';
  const bytes=new TextEncoder().encode(JSON.stringify([name,message]));
  const payload=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  url.hash='wish=v1.'+payload;
  return url.href;
}

export function readWish(hash){
  if(!hash.startsWith('#wish'))return null;
  const payload=/^#wish=v1\.([A-Za-z0-9_-]{1,1500})$/.exec(hash)?.[1];
  if(!payload)throw new Error('Invalid wish link');
  const raw=atob(payload.replaceAll('-','+').replaceAll('_','/'));
  const text=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0)));
  const data=JSON.parse(text);
  if(!Array.isArray(data)||data.length!==2||data.some(v=>typeof v!=='string'||!v.trim())||
    data[0].length>28 || data[1].length>120)throw new Error('Invalid wish content');
  return {name:data[0],message:data[1]};
}
