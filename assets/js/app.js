
const $=id=>document.getElementById(id);
const MODELS={
 "agnes-video-2.5-flash":{maxSec:12,sizes:["720P"],maxImg:5,videoRef:false,modes:["text","keyframe","reference"],note:"🟢 MIỄN PHÍ (giới hạn thời gian) · 720P · 4-12 giây · không hỗ trợ video tham chiếu"},
 "agnes-video-2.5":{maxSec:12,sizes:["720P","1080P","1K","2K"],maxImg:8,videoRef:true,modes:["text","keyframe","reference"],note:"🟠 TRẢ PHÍ $0.025-$0.055/giây, sẽ trừ tiền/credit theo key của bạn · 4-12 giây · đủ chế độ input"},
 "agnes-video-3.0-preview":{maxSec:15,sizes:["1080P"],maxImg:0,videoRef:false,modes:["text"],note:"🟠 TRẢ PHÍ $0.08/giây, sẽ trừ tiền/credit theo key của bạn · Chỉ 1080P · 4-15 giây · chỉ text-to-video"}
};
let cancelled=false, firstImg="", lastImg="", refImgs=[], refAudios=[];

// key
$("key").value=localStorage.getItem("agnes_key")||"";
$("saveKey").onclick=()=>{localStorage.setItem("agnes_key",$("key").value.trim());$("keyNote").textContent="✓ Đã lưu key trong trình duyệt này."};
$("delKey").onclick=()=>{localStorage.removeItem("agnes_key");$("key").value="";$("keyNote").textContent="Đã xóa key khỏi trình duyệt."};
$("toggleKey").onclick=()=>$("key").type=$("key").type==="password"?"text":"password";

// model / mode / duration / size
function syncModel(){
 const m=MODELS[$("model").value];
 $("modelNote").textContent=m.note;
 [...$("mode").options].forEach(o=>o.disabled=!m.modes.includes(o.value));
 if(!m.modes.includes($("mode").value))$("mode").value="text";
 const s=$("seconds");s.max=m.maxSec;$("secMax").textContent=m.maxSec+" giây";
 if(+s.value>m.maxSec)s.value=m.maxSec;$("secVal").textContent=s.value;
 $("size").innerHTML=m.sizes.map(x=>`<option>${x}</option>`).join("");
 $("size").disabled=m.sizes.length===1;
 $("videoUrl").disabled=!m.videoRef;
 $("videoNote").textContent=m.videoRef?"Video tham chiếu cần link công khai, chưa tải file trực tiếp được.":"Model này không hỗ trợ video tham chiếu.";
 $("imgCount").textContent=`(tối đa ${m.maxImg})`;
 syncMode();
}
function syncMode(){
 $("keyframeBox").classList.toggle("hidden",$("mode").value!=="keyframe");
 $("refBox").classList.toggle("hidden",$("mode").value!=="reference");
}
$("model").onchange=syncModel;$("mode").onchange=syncMode;
$("seconds").oninput=e=>$("secVal").textContent=e.target.value;

// upload helpers
const readFile=f=>new Promise((res,rej)=>{if(f.size>15*1024*1024)return rej(new Error("File "+f.name+" trên 15MB"));const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)});
function dropSingle(id,set){
 const el=$(id),input=el.querySelector("input");
 el.onclick=e=>{if(e.target.tagName!=="BUTTON")input.click()};
 const handle=async f=>{if(!f)return;try{const d=await readFile(f);set(d);el.innerHTML=`<img src="${d}"><br><button type="button">Xóa ảnh</button>`;
  el.querySelector("button").onclick=ev=>{ev.stopPropagation();set("");el.innerHTML='Bấm hoặc kéo thả ảnh vào đây<input type="file" accept="image/*" hidden>';dropSingle(id,set)}}catch(err){showError(err.message)}};
 input.onchange=()=>handle(input.files[0]);
 el.ondragover=e=>e.preventDefault();el.ondrop=e=>{e.preventDefault();handle(e.dataTransfer.files[0])};
}
dropSingle("dropFirst",v=>firstImg=v);dropSingle("dropLast",v=>lastImg=v);

function renderThumbs(){
 $("imgThumbs").innerHTML=refImgs.map((d,i)=>`<figure><img src="${d}"><button data-i="${i}">×</button></figure>`).join("");
 $("imgThumbs").querySelectorAll("button").forEach(b=>b.onclick=()=>{refImgs.splice(+b.dataset.i,1);renderThumbs()});
 $("audioList").innerHTML=refAudios.map((a,i)=>`<p class="note">🎵 ${a.name} <button data-i="${i}">×</button></p>`).join("");
 $("audioList").querySelectorAll("button").forEach(b=>b.onclick=()=>{refAudios.splice(+b.dataset.i,1);renderThumbs()});
}
async function addFiles(files,isAudio){
 const m=MODELS[$("model").value];
 for(const f of files){
  if(isAudio){if(refAudios.length>=3)return showError("Audio tham chiếu tối đa 3 file");refAudios.push({name:f.name,data:await readFile(f)})}
  else{if(refImgs.length>=m.maxImg)return showError(`Model này tối đa ${m.maxImg} ảnh tham chiếu`);refImgs.push(await readFile(f))}
 }renderThumbs();
}
[["dropImgs",false],["dropAudios",true]].forEach(([id,isAudio])=>{
 const el=$(id),input=el.querySelector("input");
 el.onclick=()=>input.click();input.onchange=()=>addFiles([...input.files],isAudio).catch(e=>showError(e.message));
 el.ondragover=e=>e.preventDefault();el.ondrop=e=>{e.preventDefault();addFiles([...e.dataTransfer.files],isAudio).catch(err=>showError(err.message))};
});

// status / error
function showStatus(t){$("status").classList.remove("hidden");$("status").innerHTML=`<span class="spin">⏳</span> ${t}`}
function hideStatus(){$("status").classList.add("hidden")}
function showError(t){hideStatus();$("error").classList.remove("hidden");$("error").textContent="❌ "+t}
function clearError(){$("error").classList.add("hidden")}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const lines=id=>$(id).value.split("\n").map(s=>s.trim()).filter(Boolean);

async function api(method,url,key,body){
 const r=await fetch(url,{method,headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
 const data=await r.json().catch(()=>({}));
 return {status:r.status,data};
}

$("cancel").onclick=()=>{cancelled=true;showStatus("Đã hủy chờ. Task trên Agnes có thể vẫn chạy.")};

$("create").onclick=async()=>{
 clearError();cancelled=false;
 const key=$("key").value.trim(),prompt=$("prompt").value.trim(),model=$("model").value,mode=$("mode").value,m=MODELS[model];
 if(!key)return showError("Chưa nhập API Key Agnes AI.");
 if(!prompt)return showError("Chưa nhập prompt.");
 localStorage.setItem("agnes_key",key);
 const payload={model,prompt,mode,seconds:String($("seconds").value),size:$("size").value,aspect_ratio:$("aspect").value,n:1};
 if(mode==="keyframe"){
  const f=firstImg||$("firstUrl").value.trim(),l=lastImg||$("lastUrl").value.trim();
  if(!f&&!l)return showError("Chế độ ảnh đầu/cuối cần ít nhất một ảnh.");
  if(f)payload.first_frame=f;if(l)payload.last_frame=l;
 }
 if(mode==="reference"){
  const imgs=[...refImgs,...lines("imgUrls")],auds=[...refAudios.map(a=>a.data),...lines("audioUrls")];
  if(imgs.length>m.maxImg)return showError(`Model này tối đa ${m.maxImg} ảnh tham chiếu.`);
  if(auds.length>3)return showError("Audio tham chiếu tối đa 3.");
  if(imgs.length)payload.images=imgs;if(auds.length)payload.audios=auds;
  const v=$("videoUrl").value.trim();if(v&&m.videoRef)payload.videos=[{url:v}];
  if(!imgs.length&&!auds.length&&!payload.videos)return showError("Chế độ tham chiếu cần ít nhất một ảnh, audio hoặc video.");
 }
 $("create").disabled=true;$("cancel").classList.remove("hidden");
 const t0=Date.now();const waited=()=>Math.floor((Date.now()-t0)/1000)+"s";
 try{
  let videoId="";
  for(let attempt=1;attempt<=20&&!cancelled;attempt++){
   showStatus(`Đang gửi yêu cầu tạo video... (${waited()})`);
   let status=0,data={};
   try{({status,data}=await api("POST","https://apihub.agnes-ai.com/v1/videos",key,payload))}
   catch(e){data={error:e.message}}
   if(status===200&&data.video_id){videoId=data.video_id;break}
   const txt=JSON.stringify(data);
   if(status===0||status===503||status===429||/video_queue_full|queue/i.test(txt)){
    showStatus(`Server đang bận (HTTP ${status||"lỗi mạng"}), đang trong hàng chờ thử lại lần ${attempt}/20... (${waited()})`);await sleep(15000);continue;
   }
   if(status===403)throw new Error("403: hết quota / key không đủ quyền. Kiểm tra lại key và gói tài khoản. "+txt);
   if(status===400)throw new Error("400: sai tham số. Flash bắt buộc size='720P', seconds là chuỗi '4'-'12'. "+txt);
   throw new Error(`HTTP ${status}: ${txt}`);
  }
  if(cancelled)return;
  if(!videoId)throw new Error("Thử nhiều lần vẫn không tạo được task, server đang quá tải.");
  const pollStart=Date.now();
  while(!cancelled){
   if(Date.now()-pollStart>40*60*1000)throw new Error("Poll quá lâu (40 phút), kiểm tra lại video_id trên platform: "+videoId);
   const {status,data}=await api("GET",`https://apihub.agnes-ai.com/agnesapi?video_id=${encodeURIComponent(videoId)}&model_name=${encodeURIComponent(model)}`,key);
   if(status!==200)throw new Error(`HTTP ${status}: ${JSON.stringify(data)}`);
   if(data.status==="completed"){
    hideStatus();
    $("result").innerHTML=`<video src="${data.url}" controls autoplay muted loop playsinline></video>`;
    const d=$("download");d.href=data.url;d.classList.remove("hidden");break;
   }
   if(data.status==="failed")throw new Error("Task thất bại: "+JSON.stringify(data.error||data));
   showStatus(data.status==="queued"||data.status==="pending"
     ?`Đang trong hàng chờ... đã chờ ${waited()}`
     :`Đang tạo video... ${data.progress||0}% · đã chờ ${waited()}`);
   await sleep(5000);
  }
 }catch(e){showError(e.message)}
 $("create").disabled=false;$("cancel").classList.add("hidden");
};

// prompt library
(async()=>{
 try{
  const idx=await(await fetch("prompts/index.json")).json();let items=[];
  for(const c of idx)items=items.concat(await(await fetch("prompts/"+c.file)).json());
  $("library").innerHTML=items.map((p,i)=>`<div class="lib-card">
   <video src="${p.video}" muted loop playsinline controls preload="metadata"></video>
   <div class="body"><b>${p.title}</b><p>${p.prompt}</p>
   <button data-i="${i}">Dùng prompt này</button></div></div>`).join("");
  $("library").querySelectorAll("button").forEach(b=>b.onclick=()=>{
   const p=items[+b.dataset.i];$("prompt").value=p.prompt;
   if(p.aspect_ratio)$("aspect").value=p.aspect_ratio;
   if(p.seconds){$("seconds").value=Math.min(+p.seconds,MODELS[$("model").value].maxSec);$("secVal").textContent=$("seconds").value}
   window.scrollTo({top:0,behavior:"smooth"});
  });
 }catch(e){$("library").innerHTML='<p class="note">Không đọc được thư viện prompt. Nếu mở file trực tiếp, hãy chạy run_local.bat hoặc đẩy lên GitHub Pages.</p>'}
})();

// ads: chi nap khi da dien ma trong config.js
(function(){
 const c=window.ADS_CONFIG||{};if(!c.adsenseClient)return;
 const s=document.createElement("script");s.async=true;
 s.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="+c.adsenseClient;
 s.crossOrigin="anonymous";document.head.appendChild(s);
 document.querySelectorAll(".ad-slot").forEach(el=>{
  const slot=(c.slots||{})[el.dataset.ad];if(!slot)return;
  el.innerHTML=`<ins class="adsbygoogle" style="display:block" data-ad-client="${c.adsenseClient}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
  (window.adsbygoogle=window.adsbygoogle||[]).push({});
 });
})();

syncModel();
