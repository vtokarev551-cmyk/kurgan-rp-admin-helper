const API_DEFAULT = "https://kurgan-ai-api.onrender.com";
const $ = id => document.getElementById(id);
const chat = $("chat");
let apiBase = localStorage.getItem("kurgan-api") || API_DEFAULT;
function addMessage(text, who) {
  const node=document.createElement("div");
  node.className="message "+who;
  node.textContent=text;
  chat.appendChild(node);
  chat.scrollTop=chat.scrollHeight;
  return node;
}
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function highlight(text, words) {
  let safe=esc(text);
  const terms=[...new Set((words||[]).filter(Boolean))].sort((a,b)=>b.length-a.length);
  for(const term of terms) {
    const escaped=term.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
    safe=safe.replace(new RegExp("("+escaped+")","giu"),"<mark>$1</mark>");
  }
  return safe;
}
function renderAnswer(data) {
  let html="<p>"+esc(data.answer||"Ответ не получен.").replace(/\n/g,"<br>")+"</p>";
  const sources=data.citations||data.sources||[];
  if(sources.length) {
    html+='<div class="results-heading">НАЙДЕННЫЕ СООБЩЕНИЯ</div>';
    html+=sources.map((s,i)=>{
      const title=esc(s.title||"Пункт правил");
      const body=highlight(s.text||"Текст сообщения недоступен.",s.matched_terms||[]);
      const href=esc(s.url||"#");
      const post=s.post_number?(" · сообщение №"+esc(s.post_number)):"";
      return '<article class="rule-hit"><div class="rule-meta">СОВПАДЕНИЕ '+(i+1)+post+'</div><strong>'+title+'</strong><p>'+body+'</p><a href="'+href+'" target="_blank" rel="noopener noreferrer">Открыть исходное сообщение на форуме ↗</a></article>';
    }).join("");
  } else {
    html+='<p class="no-match">Подтверждённый пункт не найден. Наказание не предполагаю.</p>';
  }
  if(data.synced_at) html+='<div class="sync-note">База обновлена: '+esc(data.synced_at)+'</div>';
  if(data.rules_count===0) html+='<div class="sync-note">База правил пока пустая: сначала нужно выполнить синхронизацию форума.</div>';
  return html;
}
async function ask(question) {
  document.querySelector(".welcome")?.remove();
  addMessage(question,"user");
  $("status").textContent="Ищу в базе правил…";
  const loading=addMessage("Проверяю сообщения форума…","assistant");
  try {
    const response=await fetch(apiBase.replace(/\/$/,"")+"/chat",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({message:question})
    });
    if(!response.ok) throw new Error("Сервер ответил: "+response.status);
    const data=await response.json();
    loading.innerHTML=renderAnswer(data);
    $("status").textContent=data.confidence==="insufficient"?"Нет подтверждения":"Найдено совпадение";
  } catch(error) {
    loading.textContent="Не удалось подключиться к серверу правил. Проверь адрес сервера в настройках. "+error.message;
    loading.classList.add("error");
    $("status").textContent="Нет соединения";
  }
}
$("askForm").addEventListener("submit",e=>{e.preventDefault();const q=$("question").value.trim();if(!q)return;$("question").value="";ask(q);});
document.querySelectorAll(".suggestion").forEach(b=>b.addEventListener("click",()=>ask(b.textContent)));
$("settingsBtn").addEventListener("click",()=>{$("apiUrl").value=apiBase;$("settings").showModal();});
$("saveSettings").addEventListener("click",()=>{const v=$("apiUrl").value.trim();if(v){apiBase=v;localStorage.setItem("kurgan-api",apiBase);}});
$("minimizeBtn").addEventListener("click",()=>document.querySelector(".shell").classList.toggle("minimized"));
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
