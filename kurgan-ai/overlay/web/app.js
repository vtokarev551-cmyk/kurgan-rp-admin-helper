const API_DEFAULT = "http://127.0.0.1:8000";
const $ = id => document.getElementById(id);
const chat = $("chat");
let apiBase = localStorage.getItem("kurgan-api") || API_DEFAULT;
function addMessage(text, who) {
  const node = document.createElement("div");
  node.className = "message " + who;
  node.textContent = text;
  chat.appendChild(node);
  chat.scrollTop = chat.scrollHeight;
  return node;
}
function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function renderAnswer(data) {
  const answer = data.answer || data.response || data.message || "Не удалось получить ответ.";
  let html = safeText(answer).replace(/\n/g, "<br>");
  const sources = data.sources || data.citations || [];
  if (Array.isArray(sources) && sources.length) html += "<hr><strong>Источники:</strong><ul>" + sources.map(s => {
    const title = safeText(s.title || s.name || s.url || "Источник");
    const url = s.url || s.link;
    return url ? '<li><a href="' + safeText(url) + '" target="_blank" rel="noopener noreferrer">' + title + '</a></li>' : "<li>" + title + "</li>";
  }).join("") + "</ul>";
  return html;
}
async function ask(question) {
  addMessage(question, "user");
  $("status").textContent = "Ищу в базе правил…";
  const loading = addMessage("Проверяю доступные правила и источники…", "assistant");
  try {
    const response = await fetch(apiBase.replace(/\/$/, "") + "/chat", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:question})});
    if (!response.ok) throw new Error("Сервер ответил: " + response.status);
    const data = await response.json();
    loading.innerHTML = renderAnswer(data);
    $("status").textContent = "Готово";
  } catch (error) {
    loading.textContent = "Не удалось связаться с базой правил. Проверь подключение к серверу в настройках. " + error.message;
    loading.classList.add("error");
    $("status").textContent = "Нет соединения";
  }
}
$("askForm").addEventListener("submit", e => {e.preventDefault();const q=$("question").value.trim();if(!q)return;$("question").value="";ask(q);});
document.querySelectorAll(".suggestion").forEach(b=>b.addEventListener("click",()=>ask(b.textContent)));
$("settingsBtn").addEventListener("click",()=>{$("apiUrl").value=apiBase;$("settings").showModal();});
$("saveSettings").addEventListener("click",()=>{const v=$("apiUrl").value.trim();if(v){apiBase=v;localStorage.setItem("kurgan-api",apiBase);}});
$("minimizeBtn").addEventListener("click",()=>document.querySelector(".shell").classList.toggle("minimized"));
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));