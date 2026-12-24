'use strict';
// Hugging Face Xenova/movenet-singlepose-lightning, pinned 1baf53634ad1a1b18749fd8ae205e6265c6077af.
// Apache-2.0 model. ONNX Runtime Web 1.22.0 (MIT) runs only in this browser.
let poseSessionPromise;
async function getPoseSession(){
 if(!poseSessionPromise){
  poseSessionPromise=(async()=>{
   const root=new URL('assets/ai/',document.baseURI);
   const ort=await import(new URL('ort.wasm.min.mjs',root).href);
   ort.env.wasm.numThreads=1;
   ort.env.wasm.wasmPaths=root.href;
   ort.env.logLevel='error';
   const result=await ort.InferenceSession.create(new URL('movenet.onnx',root).href,{executionProviders:['wasm']});
   return {ort,session:result};
  })().catch(e=>{poseSessionPromise=null;throw e});
 }
 return poseSessionPromise;
}
async function predictBodyPose(img){
 const {ort,session}=await getPoseSession();
 const size=192,c=document.createElement('canvas');c.width=c.height=size;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 const ratio=Math.min(size/img.naturalWidth,size/img.naturalHeight),w=img.naturalWidth*ratio,h=img.naturalHeight*ratio,x=(size-w)/2,y=(size-h)/2;
 ctx.fillStyle='#000';ctx.fillRect(0,0,size,size);ctx.drawImage(img,x,y,w,h);
 const rgba=ctx.getImageData(0,0,size,size).data,rgb=new Int32Array(size*size*3);
 for(let i=0,j=0;i<rgba.length;i+=4){rgb[j++]=rgba[i];rgb[j++]=rgba[i+1];rgb[j++]=rgba[i+2]}
 const tensor=new ort.Tensor('int32',rgb,[1,192,192,3]);
 const start=performance.now();let output;
 try {output=await session.run({[session.inputNames[0]]:tensor});const data=output[session.outputNames[0]].data;
 if(data.length!==51)throw Error('Unexpected MoveNet output');
 const fit=Math.min(480/img.naturalWidth,640/img.naturalHeight),vw=img.naturalWidth*fit,vh=img.naturalHeight*fit;
 const points=Array.from({length:17},(_,i)=>({
  x:(480-vw)/2+((data[i*3+1]*size-x)/w)*vw,
  y:(640-vh)/2+((data[i*3]*size-y)/h)*vh,
  score:data[i*3+2]
 }));
 return {points,timeMs:Math.round(performance.now()-start),confident:points.filter(k=>k.score>=.30).length};
 }finally{tensor.dispose?.();for(const t of Object.values(output||{}))t.dispose?.()}
}
function fitGarmentFromPose(pose,p,box){
 const points=pose.points,valid=i=>points[i]?.score>=.30,avg=(a,b)=>({x:(points[a].x+points[b].x)/2,y:(points[a].y+points[b].y)/2}),clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
 const shoulder=valid(5)&&valid(6)?avg(5,6):null,hip=valid(11)&&valid(12)?avg(11,12):null,knee=valid(13)&&valid(14)?avg(13,14):null,ankle=valid(15)&&valid(16)?avg(15,16):null;
 const sw=shoulder?Math.hypot(points[5].x-points[6].x,points[5].y-points[6].y):0;
 const torso=shoulder&&hip?Math.hypot(shoulder.x-hip.x,shoulder.y-hip.y):0;
 const hw=hip?Math.hypot(points[11].x-points[12].x,points[11].y-points[12].y):0;
 let x,y,scale,rotation=0;
 const bw=Math.max(.2,box.width),bh=Math.max(.2,box.height),sizeByW=v=>v/bw,sizeByH=v=>v/bh;
 if(p.kind==='top'&&shoulder&&hip&&sw>20){scale=Math.max(sizeByW(sw*1.23),sizeByH(torso*1.12));x=shoulder.x;y=shoulder.y+torso*.48;const sorted=[points[5],points[6]].sort((a,b)=>a.x-b.x);rotation=Math.atan2(sorted[1].y-sorted[0].y,sorted[1].x-sorted[0].x)*180/Math.PI}
 else if(p.kind==='dress'&&shoulder&&hip&&sw>20){const end=knee?knee.y+Math.max(12,(ankle?.y-knee.y||65)*.20):hip.y+torso*1.0;const len=Math.max(torso*1.35,end-shoulder.y);scale=Math.max(sizeByW(sw*1.08),sizeByH(len));x=(shoulder.x+hip.x)/2;y=shoulder.y+len*.5}
 else if(p.kind==='bottom'&&hip&&(knee||ankle)){const end=p.type==='Bottoms'&&/short/i.test(p.name)?(knee?.y||hip.y+100):ankle?.y||knee.y+50;const len=Math.max(50,end-hip.y);scale=Math.max(sizeByW(hw*1.8),sizeByH(len));x=hip.x;y=hip.y+len/2}
 else if(p.kind==='bag'&&shoulder&&hip){const wrist=valid(10)?points[10]:valid(9)?points[9]:null;scale=sizeByW(sw*.82);x=wrist?.x??hip.x+sw*.78;y=(wrist?.y??hip.y)+sw*.15}
 else if(p.kind==='shoe'&&ankle){scale=sizeByW(Math.max(60,Math.abs(points[15].x-points[16].x)*1.65));x=ankle.x;y=ankle.y+11}
 else if(p.kind==='face'&&valid(1)&&valid(2)){const eye=avg(1,2);scale=sizeByW(Math.max(35,Math.abs(points[1].x-points[2].x)*2.8));x=eye.x;y=eye.y}
 else if(p.kind==='head'&&valid(0)&&shoulder){scale=sizeByW(sw*.83);x=points[0].x;y=points[0].y-sw*.54}
 else if(p.kind==='scarf'&&shoulder&&hip){scale=sizeByW(sw*.8);x=shoulder.x;y=shoulder.y+torso*.05}
 else if(p.kind==='belt'&&hip){scale=sizeByW(Math.max(hw*1.7,70));x=hip.x;y=hip.y-8}
 else return null;
 if(![x,y,scale].every(Number.isFinite))return null;
 // Compensate for transparent padding in the atlas cell.
 x-=(box.cx-.5)*scale;y-=(box.cy-.5)*scale;
 return {x:Math.round(clamp(x,0,480)),y:Math.round(clamp(y,0,640)),scale:Math.round(clamp(scale,50,620)),rotation:Math.round(clamp(rotation,-30,30))};
}
function garmentBounds(canvas){const {width:w,height:h}=canvas,d=canvas.getContext('2d').getImageData(0,0,w,h).data;let x0=w,y0=h,x1=0,y1=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>=180){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 if(x1<x0||y1<y0)return {width:1,height:1,cx:.5,cy:.5};
 return {width:(x1-x0+1)/w,height:(y1-y0+1)/h,cx:(x0+x1+1)/(2*w),cy:(y0+y1+1)/(2*h)}
}
