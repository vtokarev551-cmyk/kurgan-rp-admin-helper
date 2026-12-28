const API = localStorage.getItem("kurgan-api") || "http://127.0.0.1:8000";
const $ = (id) => document.getElementById(id);
const tabs = ["chat", "search", "evidence"];
function showTab(tab) {
  tabs.forEach(name => $(name + "-panel").classList.toggle("hidden", name !== tab));
  document.querySelectorAll(".nav").forEach(button => button.classList.toggle("active", button.dataset.tab === tab));
  const titles = {chat:["Чем могу помочь?","Задай вопрос по правилам проекта. Ответы сопровождаются ссылками на первоисточники."],search:["Поиск по правилам","Найди нужный пункт по ключевым словам или описанию ситуации."],evidence:["Анализ материалов","Сопоставь описание эпизода с правилами и проверь, каких данных не хватает."]};
  $("page-title").textContent = titles[tab][0];
  $("page-subtitle").textContent = titles[tab][1];
}
document.querySelectorAll(".nav").forEach(button => button.addEventListener("click", () => showTab(button.dataset.tab)));
document.querySelectorAll("[data-prompt]").forEach(button => button.addEventListener("click", () => {
  showTab("chat"); $("chat-input").value = button.dataset.prompt; $("chat-input").focus();
}));
function addMessage(text, kind, citations=[]) {
  const node = document.createElement("div"); node.className = "message " + kind; node.textContent = text;
  citations.forEach(c => {
    const link = document.createElement("a"); link.className = "citation"; link.href = c.url; link.target = "_blank"; link.rel = "noreferrer";
    link.textContent = "↗ " + (c.title || "Открыть источник") + (c.post_number ? " · сообщение " + c.post_number : "");
    node.appendChild(link);
  });
  $("chat-log").appendChild(node); $("chat-log").scrollTop = $("chat-log").scrollHeight;
}
async function post(path, body) {
  const response = await fetch(API + path, {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  if (!response.ok) throw new Error("API вернул ошибку " + response.status);
  return response.json();
}
$("chat-form").addEventListener("submit", async event => {
  event.preventDefault(); const message = $("chat-input").value.trim(); if (!message) return;
  $("chat-input").value = ""; addMessage(message,"user");
  try { const data = await post("/chat",{message}); addMessage(data.answer,"ai",data.citations || []); }
  catch (error) { addMessage("Не удалось связаться с API. Запусти backend по инструкции в README. Подробности: " + error.message,"ai"); }
});
async function runSearch() {
  const query = $("search-input").value.trim(); if (!query) return;
  $("search-results").textContent = "Ищу совпадения…";
  try {
    const data = await post("/search",{query});
    $("search-results").replaceChildren();
    if (!data.matches.length) { $("search-results").textContent = "Совпадений нет. Попробуй другие слова или проверь официальный форум."; return; }
    data.matches.forEach(rule => $("search-results").appendChild(card(rule)));
  } catch(error) { $("search-results").textContent = "Поиск недоступен: " + error.message; }
}
function card(rule) {
  const article = document.createElement("article"); article.className = "result-card";
  const title = document.createElement("b"); title.textContent = rule.title || "Пункт правил";
  const p = document.createElement("p"); p.textContent = rule.text || "";
  const a = document.createElement("a"); a.href = rule.url; a.target = "_blank"; a.rel = "noreferrer"; a.textContent = "Открыть первоисточник ↗";
  article.append(title,p,a); return article;
}
$("search-button").addEventListener("click",runSearch);
$("search-input").addEventListener("keydown",event=>{if(event.key==="Enter")runSearch();});
$("evidence-button").addEventListener("click",async()=>{
  const description=$("evidence-input").value.trim(); if(description.length<5){$("evidence-results").textContent="Добавь описание ситуации.";return;}
  $("evidence-results").textContent="Сопоставляю с индексом…";
  try { const data=await post("/evidence/analyze",{description}); $("evidence-results").replaceChildren();
    const note=document.createElement("p");note.textContent=data.summary+" "+data.source_warning;$("evidence-results").appendChild(note);
    data.possible_rules.forEach(rule=>$("evidence-results").appendChild(card(rule)));
    const missing=document.createElement("article");missing.className="result-card";const heading=document.createElement("b");heading.textContent="Что ещё важно проверить";missing.appendChild(heading);
    data.missing_context.forEach(item=>{const p=document.createElement("p");p.textContent="• "+item;missing.appendChild(p);});$("evidence-results").appendChild(missing);
  } catch(error){$("evidence-results").textContent="Анализ недоступен: "+error.message;}
});
fetch(API+"/health").then(r=>r.json()).then(data=>{$("sync-status").textContent=data.synced_at?"Индекс обновлён: "+new Date(data.synced_at).toLocaleString("ru-RU"):"Локальный индекс пуст";}).catch(()=>{$("sync-status").textContent="API не подключён";});
