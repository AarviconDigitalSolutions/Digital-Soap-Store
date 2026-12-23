const QRCode = require('../lib/qr-vendor');
const headers={'content-type':'application/json','cache-control':'no-store'};
const send=(statusCode,x)=>({statusCode,headers,body:JSON.stringify(x)});
exports.handler=async(event)=>{
 try{
  if(event.httpMethod!=='POST')return send(405,{ok:false,error:'POST required'});
  if((event.body||'').length>950000)return send(413,{ok:false,error:'Request too large'});
  const x=JSON.parse(event.body||'{}');
  if(x.action==='qr'){
   const u=new URL(x.url);
   // Explicit production URL for the installed Handmade Soap store.
   // Optional STORE_URL runtime variable permits a future domain change.
   // Do not depend on Netlify's reserved URL variable for QR validation.
   const store=new URL(process.env.STORE_URL||'https://homemadedigitalsoapstore.netlify.app/');
   if(store.protocol!=='https:'||store.username||store.password||u.protocol!=='https:'||u.origin!==store.origin||u.username||u.password||u.href.length>400)return send(400,{ok:false,error:'Open the production store at '+store.origin+' and try again.'});
   const q=new QRCode(-1,1); q.addData(u.href);q.make();
   const n=q.getModuleCount();let path='';
   for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))path+='M'+(c+4)+' '+(r+4)+'h1v1h-1z';
   return send(200,{ok:true,data:{svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(n+8)+' '+(n+8)+'" width="600" height="600" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path fill="black" d="'+path+'"/></svg>'}});
  }
  const url=process.env.GAS_URL,secret=process.env.PROXY_SECRET;
  if(!url||!secret)return send(503,{ok:false,error:'Store is not configured. Please contact the business.'});
  const target=new URL(url);
  if(target.protocol!=='https:'||target.hostname!=='script.google.com'||!target.pathname.endsWith('/exec'))throw Error('Invalid backend URL');
  const response=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...x,proxySecret:secret}),redirect:'follow',signal:AbortSignal.timeout(25000)});
  const result=await response.json();return send(200,result);
 }catch(e){return send(502,{ok:false,error:'Service temporarily unavailable. Please retry using the same order form.'});}
};
