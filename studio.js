'use strict';
// All photo compositing is local. No fetch, remote inference, storage or upload of customer images.
let studioState=null, studioToken=0;
const atlasCache=new Map();
function loadAtlas(index){if(!atlasCache.has(index)){atlasCache.set(index,new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>{atlasCache.delete(index);reject(new Error('Could not load the garment image'))};im.src='assets/garments-'+index+'.png'}))}return atlasCache.get(index)}
// Derive a true palette preview from the cutout's luminance. Colorization preserves alpha and texture.
const tileCache=new Map();
function colorTile(p){
 if(tileCache.has(p.id))return tileCache.get(p.id);
 const promise=loadAtlas(p.atlas).then(im=>{
  const sw=im.naturalWidth/4,sh=im.naturalHeight/3;
  const c=document.createElement('canvas');c.width=Math.round(sw);c.height=Math.round(sh);
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(im,sw*p.col,sh*p.row,sw,sh,0,0,c.width,c.height);
  const pixels=ctx.getImageData(0,0,c.width,c.height),d=pixels.data;
  const target=[1,3,5].map(i=>parseInt(p.hex.slice(i,i+2),16));
  for(let i=0;i<d.length;i+=4){
   if(d[i+3]<12){d[i+3]=0;continue}
   if(d[i+3]>242)d[i+3]=255;
   const lum=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];
   const shade=(lum-208)*.76;
   if(!p.nativeColor)for(let k=0;k<3;k++)d[i+k]=Math.max(0,Math.min(255,Math.round(target[k]+shade)));
  }
  ctx.putImageData(pixels,0,0);
  return c;
 });
 tileCache.set(p.id,promise);
 if(tileCache.size>64)tileCache.delete(tileCache.keys().next().value);
 return promise;
}
function hydratePhotos(){
 document.querySelectorAll('.garment[data-variant-id]:not([data-hydrated])').forEach(el=>{
  const p=get(el.dataset.variantId);if(!p)return;el.dataset.hydrated='pending';
  colorTile(p).then(c=>{if(!el.isConnected)return;el.style.backgroundImage='url('+c.toDataURL('image/png')+')';el.style.backgroundSize='contain';el.style.backgroundPosition='center';el.style.filter='none';el.dataset.hydrated='ready'}).catch(()=>{el.dataset.hydrated='fallback'});
 });
}
function placement(p){return ({top:{x:240,y:232,scale:235},dress:{x:240,y:302,scale:340},bottom:{x:240,y:425,scale:300},bag:{x:330,y:355,scale:155},shoe:{x:240,y:572,scale:150},face:{x:240,y:103,scale:106},head:{x:240,y:66,scale:130},scarf:{x:240,y:200,scale:140},belt:{x:240,y:328,scale:180}})[p.kind]||{x:240,y:300,scale:220}}
function makeLayer(p){return {id:p.id,...placement(p),rotation:0,opacity:100}}
function clearStudio(){studioToken++;if(studioState){studioState.photo=null;studioState.layers=[];studioState=null}const c=document.getElementById('outfitCanvas');if(c)c.getContext('2d').clearRect(0,0,c.width,c.height)}
function currentLayer(){return studioState?.layers[studioState.active]}
function openStudio(id){const chosen=get(id);const p=chosen&&(chosen.variant||chosen.tryon)?chosen:VELORA_CAMPAIGN[0];clearStudio();studioState={photo:null,pose:null,layers:[makeLayer(p)],active:0,drag:null,label:'No photo selected'};showPanel('studio','Virtual styling studio',`<div class="studio-intro"><p class="overline">PRIVATE PHOTO PREVIEW</p><p>Choose a photo and arrange garment cutouts to compare colors and outfits. MoveNet AI can detect body landmarks and automatically align garment layers on-device. This remains a 2D styling preview, not photorealistic fabric simulation or size guidance.</p></div><div class="studio-grid"><div class="stage"><canvas id="outfitCanvas" width="480" height="640" aria-label="Outfit photo preview, drag the selected garment to reposition"></canvas><div class="stage-label" id="studioStatus" aria-live="polite">No photo selected</div><div class="canvas-tools"><button id="samplePhoto" class="outline">Use sample model</button><button id="clearPhoto" class="outline">Clear photo</button></div></div><div class="studio-controls"><label for="photoInput">Your photo (JPG, PNG, WebP, up to 12 MB)</label><input type="file" id="photoInput" accept="image/jpeg,image/png,image/webp"><p class="studio-note">Use a full-body, front-facing photo. It stays in this tab and is never sent to a server or saved.</p><div class="ai-pose-card"><button type="button" class="outline" id="aiAlign" disabled>AI Auto-align · MoveNet</button><p id="aiStatus" aria-live="polite">Select a photo to enable AI alignment.</p><p class="caption">Free open-source MoveNet Lightning. First run downloads approximately 20 MB to your browser. Inference runs locally.</p></div><div id="layerTabs" class="layer-tabs"></div><div class="field-row"><label>Garment<select id="studioDesign">${[...VELORA_CAMPAIGN,...VELORA_DESIGNS].map(d=>`<option value="${d.baseId}">${d.name}</option>`).join('')}</select></label><label>Color<select id="studioColor">${VELORA_COLORS.map(c=>`<option>${c[0]}</option>`).join('')}</select></label></div><div class="studio-slider"><label for="studioScale">Size <output id="scaleOut"></output></label><input type="range" id="studioScale" min="50" max="620" step="5"></div><div class="studio-slider"><label for="studioX">Horizontal position</label><input type="range" id="studioX" min="0" max="480" step="2"></div><div class="studio-slider"><label for="studioY">Vertical position</label><input type="range" id="studioY" min="0" max="640" step="2"></div><div class="studio-slider"><label for="studioRotation">Rotation <output id="rotationOut"></output></label><input type="range" id="studioRotation" min="-45" max="45" step="1"></div><div class="studio-slider"><label for="studioOpacity">Opacity <output id="opacityOut"></output></label><input type="range" id="studioOpacity" min="20" max="100" step="5"></div><div class="studio-buttons"><button class="outline" id="addLayer">Add garment layer</button><button class="outline" id="removeLayer">Remove layer</button><button class="outline" id="resetLayer">Reset alignment</button></div><button class="btn dark" id="saveLook" disabled>Download preview PNG</button><button class="btn" id="shopLook">Shop selected garment</button></div></div>`);
 syncControls();drawStudio();
 const event=(id,type,fn)=>document.getElementById(id).addEventListener(type,fn);
 event('photoInput','change',async(e)=>{const f=e.target.files?.[0];if(!f)return;if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>12*1024*1024){e.target.value='';setStatus('Choose a JPG, PNG or WebP under 12 MB.');return}const token=++studioToken;const url=URL.createObjectURL(f);try{const img=await decodePhoto(url);if(!studioState||token!==studioToken)return;if(img.naturalWidth*img.naturalHeight>28e6){setStatus('Photo too large. Choose a smaller image.');return}studioState.photo=img;studioState.pose=null;$('#aiStatus').textContent='Photo ready. Run AI Auto-align.';studioState.label='Your photo · local preview';setStatus(studioState.label);drawStudio()}catch{if(studioState&&token===studioToken)setStatus('Could not open this image. Try JPG or PNG.')}finally{URL.revokeObjectURL(url)}});
 event('samplePhoto','click',async()=>{const token=++studioToken;try{const img=await decodePhoto('assets/studio-model.jpg');if(!studioState||token!==studioToken)return;studioState.photo=img;studioState.pose=null;$('#aiStatus').textContent='Sample ready. Run AI Auto-align.';studioState.label='Sample model · local preview';setStatus(studioState.label);drawStudio()}catch{if(studioState&&token===studioToken)setStatus('Sample unavailable. Upload your own photo instead.')}});
 event('clearPhoto','click',()=>{studioToken++;studioState.photo=null;studioState.pose=null;$('#aiStatus').textContent='Select a photo to enable AI alignment.';studioState.label='No photo selected';$('#photoInput').value='';setStatus(studioState.label);drawStudio()});
 event('aiAlign','click',autoAlignStudio);
 event('studioDesign','change',()=>{const p=variant($('#studioDesign').value,$('#studioColor').value);const l=currentLayer();Object.assign(l,makeLayer(p));syncControls();drawStudio()});
 event('studioColor','change',()=>{currentLayer().id=variant($('#studioDesign').value,$('#studioColor').value).id;syncControls();drawStudio()});
 for(const [input,key] of [['studioScale','scale'],['studioX','x'],['studioY','y'],['studioRotation','rotation'],['studioOpacity','opacity']])event(input,'input',e=>{currentLayer()[key]=Number(e.target.value);syncReadouts();drawStudio()});
 event('layerTabs','click',e=>{const btn=e.target.closest('[data-layer]');if(!btn)return;studioState.active=Number(btn.dataset.layer);syncControls();drawStudio()});
 event('addLayer','click',()=>{if(studioState.layers.length>=3)return;const base=studioState.layers.some(l=>get(l.id).kind==='bottom')?'A01':'W07',p=variant(base,'Ivory');studioState.layers.push(makeLayer(p));studioState.active=studioState.layers.length-1;syncControls();drawStudio()});
 event('removeLayer','click',()=>{if(studioState.layers.length<=1)return;studioState.layers.splice(studioState.active,1);studioState.active=Math.max(0,studioState.active-1);syncControls();drawStudio()});
 event('resetLayer','click',()=>{const l=currentLayer();Object.assign(l,makeLayer(get(l.id)));syncControls();drawStudio()});
 event('saveLook','click',()=>{if(!studioState?.photo)return;const c=$('#outfitCanvas');c.toBlob(blob=>{if(!blob)return;const link=document.createElement('a'),url=URL.createObjectURL(blob);link.href=url;link.download='velora-styling-preview.png';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)},'image/png')});
 event('shopLook','click',()=>{const id=currentLayer().id;showProduct(id)});
 const canvas=$('#outfitCanvas');const pos=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*480/r.width,y:(e.clientY-r.top)*640/r.height}};
 canvas.addEventListener('pointerdown',e=>{if(!studioState)return;const k=pos(e),l=currentLayer();studioState.drag={dx:k.x-l.x,dy:k.y-l.y};canvas.setPointerCapture(e.pointerId);e.preventDefault()});
 canvas.addEventListener('pointermove',e=>{if(!studioState?.drag)return;const k=pos(e),l=currentLayer();l.x=Math.max(0,Math.min(480,Math.round(k.x-studioState.drag.dx)));l.y=Math.max(0,Math.min(640,Math.round(k.y-studioState.drag.dy)));syncControls();drawStudio()});
 for(const n of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,()=>{if(studioState)studioState.drag=null});
}
function studioVariants(base){return [...VELORA_CAMPAIGN,...VELORA_EXPANSION].filter(x=>x.baseId===base)}
function variant(base,color){const options=studioVariants(base);return options.find(p=>p.color===color)||options[0]||VELORA_EXPANSION[0]}
function decodePhoto(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src})}
function setStatus(s){if($('#studioStatus'))$('#studioStatus').textContent=s}
function syncReadouts(){let l=currentLayer();if(!l)return;$('#scaleOut').textContent=l.scale+' px';$('#rotationOut').textContent=l.rotation+'°';$('#opacityOut').textContent=l.opacity+'%'}
function syncControls(){const l=currentLayer(),p=get(l.id);$('#layerTabs').innerHTML=studioState.layers.map((layer,i)=>`<button class="chip ${i===studioState.active?'chosen':''}" data-layer="${i}" aria-pressed="${i===studioState.active}">Layer ${i+1}: ${get(layer.id).name}</button>`).join('');$('#studioDesign').value=p.baseId;$('#studioColor').innerHTML=studioVariants(p.baseId).map(x=>`<option>${x.color}</option>`).join('');$('#studioColor').value=p.color;for(const [id,k] of [['studioScale','scale'],['studioX','x'],['studioY','y'],['studioRotation','rotation'],['studioOpacity','opacity']])$('#'+id).value=l[k];$('#addLayer').disabled=studioState.layers.length>=3;$('#removeLayer').disabled=studioState.layers.length<=1;syncReadouts()}
let frameId=0;
async function drawStudio(){const f=++frameId,state=studioState,c=$('#outfitCanvas');if(!state||!c)return;const ctx=c.getContext('2d'),layers=state.layers.map(l=>({...l,p:get(l.id)}));let atlases;try{atlases=await Promise.all(layers.map(l=>colorTile(l.p)))}catch{if(studioState===state)setStatus('Garment image unavailable. Try another garment.');return}if(f!==frameId||studioState!==state)return;ctx.clearRect(0,0,480,640);ctx.fillStyle='#e5e3db';ctx.fillRect(0,0,480,640);if(state.photo){const i=state.photo,r=Math.min(480/i.naturalWidth,640/i.naturalHeight),w=i.naturalWidth*r,h=i.naturalHeight*r;ctx.drawImage(i,(480-w)/2,(640-h)/2,w,h)}else{ctx.fillStyle='#777b6f';ctx.font='16px Arial';ctx.textAlign='center';ctx.fillText('Add a photo or choose the sample model',240,608);ctx.strokeStyle='#afb2a5';ctx.setLineDash([5,6]);ctx.beginPath();ctx.moveTo(240,30);ctx.lineTo(240,580);ctx.stroke();ctx.setLineDash([])}
 layers.forEach((l,i)=>{const im=atlases[i];ctx.save();ctx.translate(l.x,l.y);ctx.rotate(l.rotation*Math.PI/180);ctx.globalAlpha=l.opacity/100;ctx.filter='none';ctx.drawImage(im,-l.scale/2,-l.scale/2,l.scale,l.scale);ctx.restore()});ctx.filter='none';ctx.font='12px Arial';ctx.textAlign='left';ctx.fillStyle='#20241dda';ctx.fillRect(0,0,480,26);ctx.fillStyle='#fff';ctx.fillText('VELORA • approximate 2D styling preview',12,17);$('#saveLook').disabled=!state.photo;$('#aiAlign').disabled=!state.photo||!!state.aiBusy;setStatus(state.label+' · '+state.layers.length+' layer'+(state.layers.length===1?'':'s'))}
function showRecommendations(){showPanel('recommend','Find your edit',`<p>Choose an occasion and your preferred collection. We’ll suggest coordinated concept pieces using clear styling rules, not personal tracking.</p><label for="occasion">Occasion</label><select id="occasion"><option>Workweek</option><option>Weekend</option><option>Evening</option><option>Travel</option></select><label for="recCategory">Collection</label><select id="recCategory"><option>Women</option><option>Men</option><option>Accessories</option></select><label for="recBudget">Budget per item</label><select id="recBudget"><option value="10000">Any budget</option><option value="3000">Under ₹3,000</option><option value="2000">Under ₹2,000</option></select><button id="generateEdit" class="btn dark">Create my edit</button><div id="recResults" aria-live="polite"></div>`);$('#generateEdit').addEventListener('click',()=>{const types={Workweek:['Tailoring','Shirts','Bottoms','Bags','Footwear'],Weekend:['Streetwear','Tops','Knitwear','Headwear','Bags','Footwear'],Evening:['Dresses','Ethnic wear','Tailoring','Bags','Eyewear','Footwear'],Travel:['Outerwear','Knitwear','Bottoms','Bags','Footwear']}[$('#occasion').value];const budget=Number($('#recBudget').value),cat=$('#recCategory').value;const seen=new Set(),pool=[...VELORA_CAMPAIGN,...VELORA_EXPANSION].filter(p=>p.category===cat&&p.price<=budget).sort((a,b)=>{let x=types.includes(a.type)?types.indexOf(a.type):20,y=types.includes(b.type)?types.indexOf(b.type):20;return x-y});let choices=pool.filter(p=>{if(seen.has(p.baseId))return false;seen.add(p.baseId);return true}).slice(0,4);$('#recResults').innerHTML=choices.length?`<h3>Your curated picks</h3>${choices.map(p=>`<div class="line-item">${photo(p)}<div><strong>${p.name}</strong><p>${p.color} · ${money(p.price)}</p><button class="outline" data-product="${p.id}">View product</button> <button class="outline" data-try="${p.id}">Try on</button></div></div>`).join('')}`:'<p>No picks at this budget. Try a different collection or budget.</p>'})}

hydratePhotos();new MutationObserver(()=>hydratePhotos()).observe(document.body,{childList:true,subtree:true});

async function autoAlignStudio(){
 const state=studioState;
 if(!state?.photo||state.aiBusy)return;
 const img=state.photo,token=studioToken,status=$('#aiStatus');
 state.aiBusy=true;$('#aiAlign').disabled=true;
 status.textContent='Loading MoveNet and detecting body landmarks locally…';
 try{
  const pose=state.pose||await predictBodyPose(img);
  if(studioState!==state||studioToken!==token||state.photo!==img)return;
  state.pose=pose;let count=0;
  for(const l of state.layers){const p=get(l.id),tile=await colorTile(p),fit=fitGarmentFromPose(pose,p,garmentBounds(tile));if(fit){Object.assign(l,fit);count++}}
  if(studioState!==state||studioToken!==token||state.photo!==img)return;
  if(count){syncControls();drawStudio();status.textContent='AI alignment applied to '+count+' of '+state.layers.length+' layers · '+pose.confident+'/17 landmarks detected · '+pose.timeMs+' ms inference. Refine manually if needed.'}
  else status.textContent='Not enough confident landmarks. Use a full-body front-facing photo or adjust manually.';
 }catch(e){if(studioState===state&&studioToken===token){status.textContent='AI unavailable on this device. Manual styling remains available.';console.warn('MoveNet local inference:',e.message)}}
 finally{if(studioState===state){state.aiBusy=false;$('#aiAlign').disabled=!state.photo}}
}
