'use strict';
// Only this official model-owner public endpoint is used. No third-party calls happen
// until the visitor grants consent and selects Generate (or selects a photo after consent).
const FASHN_ORIGIN='https://fashn-ai-fashn-vton-1-5.hf.space';
const FASHN_PAGE='https://huggingface.co/spaces/fashn-ai/fashn-vton-1.5';
let realState=null,realSeq=0;
const realKind=p=>p?.kind==='top'?'tops':p?.kind==='bottom'?'bottoms':p?.kind==='dress'?'one-pieces':null;
const realProducts=()=>[...VELORA_CAMPAIGN,...VELORA_EXPANSION].filter(p=>realKind(p));
function openTryOn(id){const p=get(id);if(p&&!realKind(p)){openStudio(id);return}openRealTryOn(p?.id||'E01')}
function clearRealTryOn(){realSeq++;if(realState){realState.controller?.abort();if(realState.personUrl)URL.revokeObjectURL(realState.personUrl);if(realState.resultUrl)URL.revokeObjectURL(realState.resultUrl);realState.person=null;realState=null}}
function realStatus(text,kind='info'){const e=$('#realStatus');if(e){e.textContent=text;e.dataset.kind=kind}}
function setRealButtons(){if(!realState)return;$('#realGenerate').disabled=!(realState.person&&$('#realConsent').checked)||realState.busy;$('#realCancel').hidden=!realState.busy;$('#realClear').disabled=!realState.person||realState.busy;$('#realSample').disabled=realState.busy;$('#realPhoto').disabled=realState.busy;$('#realProduct').disabled=realState.busy;$('#realVariants').disabled=realState.busy;$('#realManual').disabled=realState.busy;$('#realDownload').hidden=!(realState.resultUrl&&realState.resultLive)}
function realCategoryText(p){return realKind(p)==='one-pieces'?'Dress / one-piece':realKind(p)==='bottoms'?'Bottoms':'Top / jacket'}
function openRealTryOn(id){
 clearRealTryOn();const p=get(id);if(!p||!realKind(p)){openStudio(id);return}
 realState={id:p.id,person:null,personUrl:null,resultUrl:null,resultLive:false,busy:false,controller:null};
 const seen=new Set(),unique=realProducts().filter(x=>!seen.has(x.baseId)&&seen.add(x.baseId));
 showPanel('realtry','AI Virtual Try-on',`<div class="real-intro"><div><span class="overline">FASHN VTON 1.5</span><h3>See your outfit, reimagined.</h3><p>Real generative AI, not a pasted-on clothing overlay. Upload a full-body photo and generate a new image wearing the selected garment.</p></div><span class="ai-tag">OPEN-SOURCE AI</span></div><div class="real-step"><span>1. Outfit</span><span>2. Photo</span><span>3. AI generation</span></div><div class="real-grid"><div class="real-side"><label for="realProduct">Choose garment design</label><select id="realProduct">${unique.map(x=>`<option value="${x.baseId}">${x.name}</option>`).join('')}</select><label for="realVariants">Colorway</label><select id="realVariants"></select><div id="realGarment" class="real-garment"></div><div id="realGarmentText" class="real-garment-text"></div><button class="outline" id="realManual">2D fitting / accessories studio</button><p class="real-small">Generative mode supports tops, trousers and dresses. Accessories remain in the 2D studio.</p></div><div class="real-side"><div class="real-consent"><label class="option"><input type="checkbox" id="realConsent"> I agree to send this photo and garment to the official FASHN AI Hugging Face Space for AI generation.</label><p class="real-small">Your photo is local until you consent and generate. The external provider receives the resized image (without original filename or EXIF); its storage/retention is governed by the <a href="https://huggingface.co/privacy" target="_blank" rel="noopener noreferrer">Hugging Face privacy policy</a>. VELORA does not store the image. Use your own photo or one you have permission to use.</p><p class="real-small">Check consent first, then choose a photo to start AI generation automatically.</p></div><label for="realPhoto">Choose your photo</label><input type="file" id="realPhoto" accept="image/jpeg,image/png,image/webp"><div id="realPerson" class="real-person"><span>Full-body photo preview</span></div><div class="real-photo-actions"><button id="realSample" class="outline">Use demo photo</button><button id="realClear" class="outline" disabled>Clear photo</button></div></div></div><div class="real-actions"><button class="btn dark" id="realGenerate" disabled>Generate realistic try-on</button><button class="outline" id="realCancel" hidden>Cancel waiting</button></div><div id="realStatus" class="real-status" data-kind="info" role="status" aria-live="polite">Choose a photo or use the fictional sample.</div><div class="real-status-note">Shared free ZeroGPU demo: processing may take a minute or more, and queue limits or outages can prevent generation. No paid service is connected.</div><div class="real-result" id="realResult" hidden><div class="real-result-head"><h3 id="realResultTitle">AI-generated result</h3><span class="ai-tag">FASHN VTON</span></div><div class="compare-grid"><div><span id="realBeforeLabel">Before</span><img id="realBeforeImage" alt="Original person image"></div><div><span id="realAfterLabel">After · generated</span><img id="realAfterImage" alt="Generated outfit image"></div></div><p class="real-small">AI-generated styling illustration, not a fit or identity guarantee. Review the actual product and size details before purchasing.</p><button class="btn dark" id="realDownload" hidden>Download generated image</button><button class="btn" id="realShop">Shop selected garment</button></div><div class="real-fallback"><button class="outline" id="realExample">View a verified generated example</button><a class="outline" href="${FASHN_PAGE}" target="_blank" rel="noopener noreferrer">Open official FASHN demo</a></div>`);
 const bind=(id,type,fn)=>$('#'+id).addEventListener(type,fn);
 bind('realProduct','change',()=>{const first=realProducts().find(x=>x.baseId===$('#realProduct').value);if(first){realState.id=first.id;syncRealProduct();resetRealResult();}});
 bind('realVariants','change',()=>{realState.id=$('#realVariants').value;syncRealProduct();resetRealResult()});
 bind('realPhoto','change',async e=>{const f=e.target.files?.[0];if(!f)return;await selectRealPhoto(f,$('#realConsent').checked)});
 bind('realSample','click',async()=>{try{const im=await decodePhoto('assets/studio-model.jpg');if(!realState||realState.busy)return;setRealPerson(im,'Fictional sample photo');if($('#realConsent').checked)generateRealTryOn()}catch{realStatus('Sample photo unavailable. Choose your own image.','error')}});
 bind('realClear','click',()=>{clearPerson();realStatus('Photo cleared. Choose a photo or sample.');setRealButtons()});
 bind('realConsent','change',()=>{if(!$('#realConsent').checked&&realState?.busy)realState.controller?.abort();setRealButtons()});
 bind('realGenerate','click',generateRealTryOn);
 bind('realCancel','click',()=>{realState?.controller?.abort();realStatus('Stopped waiting. The provider may finish an already submitted job.','error')});
 bind('realManual','click',()=>{const id=realState.id;openStudio(id)});
 bind('realShop','click',()=>{const id=realState.id;showProduct(id)});
 bind('realDownload','click',()=>{if(!realState?.resultUrl||!realState.resultLive)return;const a=document.createElement('a');a.href=realState.resultUrl;a.download='velora-ai-tryon.'+(realState.resultType==='image/png'?'png':realState.resultType==='image/jpeg'?'jpg':'webp');a.click()});
 bind('realExample','click',()=>{if(realState.busy){realStatus('Wait for the live request, or cancel waiting.','error');return}resetRealResult();$('#realResult').hidden=false;$('#realResultTitle').textContent='Recorded AI example · emerald dress';$('#realBeforeLabel').textContent='Before · fictional sample';$('#realAfterLabel').textContent='After · verified FASHN generation';$('#realBeforeImage').src='assets/studio-model.jpg';$('#realAfterImage').src='assets/fashn-example.webp';$('#realDownload').hidden=true;realStatus('Recorded example from a completed FASHN model run, not a new generation.','success')});
 syncRealProduct();setRealButtons();
}
function syncRealProduct(){const p=get(realState.id);$('#realProduct').value=p.baseId;$('#realVariants').innerHTML=realProducts().filter(x=>x.baseId===p.baseId).map(x=>`<option value="${x.id}">${x.color}</option>`).join('');$('#realVariants').value=p.id;$('#realGarment').innerHTML=photo(p);$('#realGarmentText').innerHTML=`<strong>${p.name}</strong><span>${p.color} · ${realCategoryText(p)} · ${money(p.price)}</span>`;setRealButtons()}
function resetRealResult(){if(!realState)return;if(realState.resultUrl)URL.revokeObjectURL(realState.resultUrl);realState.resultUrl=null;realState.resultLive=false;$('#realResult').hidden=true;$('#realAfterImage').removeAttribute('src');$('#realBeforeImage').removeAttribute('src');setRealButtons()}
function clearPerson(){if(!realState)return;realSeq++;if(realState.personUrl)URL.revokeObjectURL(realState.personUrl);realState.person=null;realState.personUrl=null;$('#realPhoto').value='';$('#realConsent').checked=false;$('#realPerson').innerHTML='<span>Full-body photo preview</span>';resetRealResult()}
function setRealPerson(img,label){if(!realState)return;resetRealResult();if(realState.personUrl)URL.revokeObjectURL(realState.personUrl);realState.personUrl=null;realState.person=img;const node=document.createElement('img');node.src=img.src;node.alt=label;$('#realPerson').replaceChildren(node);realStatus(label+' ready. '+($('#realConsent').checked?'Preparing generation.':'Review consent and generate.'));setRealButtons()}
async function selectRealPhoto(file,auto){const state=realState;if(!state||state.busy)return;const token=++realSeq;if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024){$('#realPhoto').value='';realStatus('Choose a JPG, PNG or WebP under 12 MB.','error');return}const url=URL.createObjectURL(file);try{const img=await decodePhoto(url);if(realState!==state||token!==realSeq){URL.revokeObjectURL(url);return}if(img.naturalWidth*img.naturalHeight>28e6){URL.revokeObjectURL(url);realStatus('Image is too large. Choose a lower-resolution photo.','error');return}setRealPerson(img,'Your photo');state.personUrl=url;if(auto&&$('#realConsent').checked)generateRealTryOn()}catch{URL.revokeObjectURL(url);if(realState===state&&token===realSeq)realStatus('Unable to decode photo. Try a normal JPG or PNG.','error')}}
function canvasToBlob(c,type='image/jpeg',quality=.9){return new Promise((resolve,reject)=>c.toBlob(x=>x?resolve(x):reject(Error('Could not prepare image')),type,quality))}
async function preparePerson(img){const ratio=Math.min(1,768/img.naturalWidth,1024/img.naturalHeight),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*ratio));c.height=Math.max(1,Math.round(img.naturalHeight*ratio));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);return canvasToBlob(c,'image/jpeg',.91)}
async function prepareGarment(p){const tile=await colorTile(p),c=document.createElement('canvas');c.width=tile.width;c.height=tile.height;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(tile,0,0);return canvasToBlob(c,'image/png')}
async function fashnFetch(path,options,signal){
 const u=new URL(path,FASHN_ORIGIN);
 if(u.origin!==FASHN_ORIGIN||!u.pathname.startsWith('/gradio_api/'))throw Error('Unrecognized provider URL');
 return fetch(u.href,{...options,signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
}
async function uploadFashn(blob,filename,signal){const form=new FormData();form.append('files',blob,filename);const r=await fashnFetch('/gradio_api/upload',{method:'POST',body:form},signal);if(!r.ok)throw Error('Upload failed (HTTP '+r.status+').');const arr=await r.json();if(!Array.isArray(arr)||typeof arr[0]!=='string'||!arr[0].startsWith('/tmp/gradio/'))throw Error('Unexpected upload response.');return {path:arr[0],orig_name:filename,mime_type:blob.type,meta:{_type:'gradio.FileData'}}}
async function waitFashn(event,signal){
 if(!/^[a-fA-F0-9-]{16,64}$/.test(event))throw Error('Unexpected generation ID.');
 const r=await fashnFetch('/gradio_api/call/try_on/'+event,{method:'GET'},signal);if(!r.ok||!r.body)throw Error('Queue unavailable (HTTP '+r.status+').');
 const reader=r.body.getReader(),decoder=new TextDecoder();let pending='',eventName='',data=[];
 function handle(){
  const name=eventName,payload=data.join('\n');eventName='';data=[];
  if(name==='complete'){const out=JSON.parse(payload);if(!Array.isArray(out)||!out[0]?.url)throw Error('No generated image returned.');return out[0].url}
  if(name==='error'){const msg=payload.toLowerCase();throw Error(msg.includes('quota')||msg.includes('gpu')||msg.includes('limit')?'Free GPU quota or capacity is unavailable. Try later.':'The FASHN service could not generate this image.')}
  return null;
 }
 try{
  for(;;){const {value,done}=await reader.read();if(done)break;pending+=decoder.decode(value,{stream:true});let pos;while((pos=pending.indexOf('\n'))>=0){const line=pending.slice(0,pos).replace(/\r$/,'');pending=pending.slice(pos+1);if(!line){const result=handle();if(result)return result}else if(line.startsWith('event:'))eventName=line.slice(6).trim();else if(line.startsWith('data:'))data.push(line.slice(5).trimStart())}}
  const last=handle();if(last)return last;throw Error('The queue connection ended without an image.');
 }finally{try{await reader.cancel()}catch{}}
}
async function generateRealTryOn(){
 const state=realState;if(!state||state.busy||!state.person||!$('#realConsent').checked)return;
 const picture=state.person,product=get(state.id),category=realKind(product);if(!category)return;
 state.busy=true;state.controller=new AbortController();const signal=state.controller.signal;const token=++realSeq;const timeout=setTimeout(()=>state.controller?.abort(),180000);
 resetRealResult();setRealButtons();realStatus('Preparing your photo and garment…');
 const active=()=>realState===state&&token===realSeq&&!signal.aborted;
 try{
  const [personBlob,garmentBlob]=await Promise.all([preparePerson(picture),prepareGarment(product)]);
  if(!active())return;
  realStatus('Sending the authorized images to the official FASHN service…');
  const person=await uploadFashn(personBlob,'person.jpg',signal),garment=await uploadFashn(garmentBlob,'garment.png',signal);if(!active())return;
  realStatus('Submitting GPU generation…');
  const r=await fashnFetch('/gradio_api/call/try_on',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:[person,garment,category,'flat-lay',25,1.5,42,true]})},signal);
  if(!r.ok)throw Error('Generation request failed (HTTP '+r.status+').');
  const job=await r.json();realStatus('AI is creating the outfit. The shared free GPU queue can take a minute or longer…');
  const resultUrl=await waitFashn(job.event_id,signal);if(!active())return;
  const u=new URL(resultUrl);if(u.origin!==FASHN_ORIGIN||!u.pathname.startsWith('/gradio_api/file='))throw Error('Unexpected generated image address.');
  realStatus('Downloading the generated result…');
  const out=await fashnFetch(u.href,{method:'GET'},signal);if(!out.ok)throw Error('Could not download result (HTTP '+out.status+').');
  const blob=await out.blob();if(!['image/png','image/jpeg','image/webp'].includes(blob.type)||blob.size>15*1024*1024)throw Error('Provider did not return a usable image.');
  if(!active())return;
  state.resultUrl=URL.createObjectURL(blob);state.resultType=blob.type;state.resultLive=true;
  $('#realResult').hidden=false;$('#realResultTitle').textContent='Your generated outfit';$('#realBeforeLabel').textContent='Before · original';$('#realAfterLabel').textContent='After · AI-generated';$('#realBeforeImage').src=picture.src;$('#realAfterImage').src=state.resultUrl;
  realStatus('AI generation complete. Review your new look below.','success');$('#realResult').scrollIntoView({block:'nearest',behavior:'smooth'});
 }catch(e){if(realState===state&&token===realSeq){const msg=signal.aborted?'Generation wait cancelled or timed out. The provider may still finish an existing job.':e?.message==='Failed to fetch'?'The external service could not be reached. Check connectivity or open the official demo.':e?.message||'Generation failed.';realStatus(msg,'error')}}
 finally{clearTimeout(timeout);if(realState===state){state.busy=false;state.controller=null;setRealButtons()}}
}
