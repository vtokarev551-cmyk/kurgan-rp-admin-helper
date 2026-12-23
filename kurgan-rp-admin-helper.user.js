// ==UserScript==
// @name         Kurgan RP Admin Helper
// @namespace    https://forum.kurgan-rp.ru/
// @version      1.0.1
// @description  Универсальный помощник для ответов на жалобы и заявления Kurgan RP
// @match        https://forum.kurgan-rp.ru/*
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_setClipboard
// ==/UserScript==

(() => {
'use strict';
if (window.__KURGAN_HELPER_101__) return;
window.__KURGAN_HELPER_101__ = true;

const KEY='krh_data_101';
const DEFAULTS={
 format:'markdown', author:'', violator:'',
 templates:[
  {id:'approved',name:'Жалоба одобрена',favorite:true,text:'{приветствие}, {автор}!\n\nВаша жалоба на игрока {нарушитель} рассмотрена.\n\n**Вердикт:** Одобрено.\n**Пункт:** {пункт}\n**Наказание:** {наказание}\n\nБлагодарим за обращение!'},
  {id:'denied',name:'Жалоба отказана',favorite:false,text:'{приветствие}, {автор}!\n\nВаша жалоба рассмотрена.\n\n**Вердикт:** Отказано.\n**Причина:** [укажите причину].'},
  {id:'pending',name:'На рассмотрении',favorite:false,text:'{приветствие}, {автор}!\n\nВаше обращение принято и находится на рассмотрении. Пожалуйста, ожидайте ответа.'},
  {id:'evidence',name:'Нужны доказательства',favorite:false,text:'{приветствие}, {автор}!\n\nДля рассмотрения обращения необходимо предоставить дополнительные доказательства: [уточните какие].'},
  {id:'closed',name:'Тема закрыта',favorite:false,text:'{приветствие}, {автор}!\n\nРассмотрение обращения завершено. Тема закрыта.'}
 ],
 projects:[{name:'Курган РП',url:'https://kurgan-rp.ru'}]
};
const RULES=[
['Игровые наказания','DM','Регламент наказаний','Jail 30 минут'],
['Игровые наказания','Mass DM (от 3 убийств)','Регламент наказаний','Во фракции — Warn; без организации — Jail 60 минут'],
['Игровые наказания','RK','Регламент наказаний','Jail 30 минут'],
['Игровые наказания','DB','Регламент наказаний','Jail 30 минут'],
['Игровые наказания','DM in ZZ','Регламент наказаний','Jail 60 минут'],
['Игровые наказания','DB in ZZ','Регламент наказаний','Jail 60 минут'],
['Игровые наказания','SK','Регламент наказаний','Гражданские — Jail 30 минут; фракции — Warn'],
['Игровые наказания','PG','Регламент наказаний','Jail 30 минут; в организации — Warn'],
['Игровые наказания','TK','Регламент наказаний','Warn'],
['Игровые наказания','FF','Регламент наказаний','Jail 30 минут'],
['Игровые наказания','NonRP Gun','Регламент наказаний','Jail 15 минут'],
['Игровые наказания','NonRP Drive','Регламент наказаний','Jail 15 минут'],
['Игровые наказания','NonRP угон','Регламент наказаний','Jail 15 минут'],
['Игровые наказания','NonRP сотрудник','Регламент наказаний','Warn'],
['Игровые наказания','Уход от RP','Регламент наказаний','Во фракции — Warn; без организации — Jail 60 минут'],
['Игровые наказания','Уход в интерьер от смерти','Регламент наказаний','Во фракции — Warn; без организации — Jail 30 минут'],
['Игровые наказания','Off от смерти','Регламент наказаний','Во фракции — Warn; без организации — Jail 30 минут'],
['Игровые наказания','NonRP /uncar /cuff /tie /kickout','Регламент наказаний','Warn'],
['Игровые наказания','NonRP /usedrugs /healme /mask','Регламент наказаний','Jail 20 минут'],
['Игровые наказания','Встречная полоса','Регламент наказаний','Jail 10 минут'],
['Игровые наказания','Таран','Регламент наказаний','Jail 20 минут'],
['Игровые наказания','Помеха собеседованию','Регламент наказаний','Jail 30 минут'],
['Игровые наказания','Багоюз','Регламент наказаний','Jail от 60 минут до блокировки аккаунта'],
['Mute','Оскорбление или мат','Регламент наказаний','Mute 10–30 минут'],
['Mute','Флуд / спам','Регламент наказаний','Mute 15 минут'],
['Mute','MG','Регламент наказаний','Mute 10 минут'],
['Mute','Caps от 3 символов','Регламент наказаний','Mute 15 минут'],
['Mute','Провокация конфликта','Регламент наказаний','Mute 30 минут'],
['Mute','Конфликты','Регламент наказаний','Mute 40 минут'],
['Mute','Транслит в IC','Регламент наказаний','Предупреждение; повторно — Mute 10 минут'],
['Mute','Торговля в служебных чатах','Регламент наказаний','Mute 20 минут'],
['Mute','Оскорбление администрации','Регламент наказаний','Mute 20–40 минут'],
['Mute','Угрозы администратору','Регламент наказаний','Mute 30 минут'],
['Репорт','Оффтоп','Регламент наказаний','Блокировка репорта 10 минут'],
['Репорт','Мат','Регламент наказаний','Блокировка репорта 5 минут'],
['Репорт','Упоминание родных','Регламент наказаний','Блокировка репорта 60 минут'],
['Блокировки','Оскорбление проекта','Регламент наказаний','Блокировка 10 дней'],
['Блокировки','Оскорбление национальности','Регламент наказаний','Блокировка 10 дней'],
['Блокировки','Уход от наказания','Регламент наказаний','Блокировка 7 дней'],
['Блокировки','Попытка обмана игроков','Регламент наказаний','30 дней; повторно — навсегда'],
['Блокировки','Реклама сторонних ресурсов','Регламент наказаний','30 дней'],
['Блокировки','Использование софта с преимуществом','Регламент наказаний','30 дней'],
['Блокировки','Продажа / покупка / передача аккаунтов','Регламент наказаний','Навсегда'],
['Блокировки','Обман администрации','Регламент наказаний','15 дней'],
['Блокировки','Выдача себя за администратора','Регламент наказаний','3 дня'],
['Блокировки','Слив личной информации','Регламент наказаний','От 7 дней до ЧС'],
['Общие правила','Использование читов и стороннего ПО','2.2','Запрещено'],
['Общие правила','Использование багов','2.3','Запрещено'],
['Общие правила','AFK для ухода от погони / смерти','2.4','Запрещено'],
['Общие правила','Убийство на спавне','2.5','Jail 30 минут по регламенту'],
['Общие правила','DB','2.6','Jail 30 минут по регламенту'],
['Общие правила','Срок подачи наказания / обжалования','2.3.5','5 дней'],
['Лидеры','Минимальный срок лидерства','1.5','21 день'],
['Лидеры','Ежедневная активность','1.3','Не менее 2 часов'],
['Лидеры','Минимальный состав гос. организации','1.6','15 сотрудников'],
['Лидеры','Минимальный состав воинской части','1.6','30 сотрудников'],
['Лидеры','Минимальный состав криминальной организации','1.6','25 сотрудников'],
['Лидеры','Уход раньше срока','3.2','Warn'],
['Лидеры','Продажа рангов / должностей','3.23','Снятие + ЧСЛ 150 дней'],
['Лидеры','Кандидат в заместители','3.7','Уровень не ниже 5'],
['Лидеры','Приём в гос без RP-проверки','4.7','Выговор'],
['Лидеры','Рабочее время госорганизаций','4.6','09:00–21:00 МСК; обед 13:00–14:00'],
['Лидеры','Войны за территории ЧОП','5.3','08:00–22:00 МСК'],
['Лидеры','Отсутствие более 2 дней без уведомления','6.3','Выговор'],
['Лидеры','Неисполнение срока лидерства','6.5','Снятие + Warn'],
['Лидеры','ЧСЛ','7.1–7.2','30–180 дней; бессрочно — по решению Главной администрации'],
['Заместители','Минимальный срок на посту','1.4','7 календарных дней'],
['Заместители','Срок перед передачей лидерского поста','1.5','14 дней'],
['Заместители','Кандидат в заместители','2.6','Уровень не ниже 5'],
['Заместители','Действующий Warn','2.11','Нельзя назначить заместителем'],
['Заместители','Продажа рангов / должностей','2.13','Снятие + ЧС 150 дней'],
['Заместители','Приём в гос без RP-проверки','5.3','Выговор'],
['Заместители','Отсутствие более 3 дней без уведомления','5.2','Снятие'],
['Заместители','Злоупотребление полномочиями','5.1','Выговор или снятие'],
['Заместители','ЧСЗЛ','6.1–6.4','14–90 дней; бессрочно — по решению Главной администрации'],
['Гос. организации','Проверка кандидата в ОЧС','3.1','Необходимо проверить кандидата'],
['Гос. организации','Приём без RP-проверки','3.4','Запрещён'],
['Гос. организации','Блат / продажа рангов','3.3','Запрещено; снятие'],
['Гос. организации','Рабочее время','3.2','09:00–21:00 МСК; обед 13:00–14:00'],
['Гос. организации','Собеседования','3.5','Лидер и заместители; исключение — HR в рамках полномочий'],
['Гос. организации','AFK на собеседовании','3.5.1','До 5 минут при другом проверяющем, иначе до 1 минуты'],
['ЧОП','Похищения','4.1','Сотрудники рангом не ниже 5'],
['ЧОП','Войны за территории','4.2','08:00–22:00 МСК'],
['ЧОП','Наборы на спавнах','4.3','Запрещены; нужны малолюдные места и полноценный RP'],
['Форумные наказания','Оскорбление родных','Форум, п. 1','Месяц'],
['Форумные наказания','Политическая рознь','Форум, п. 2','Месяц'],
['Форумные наказания','Попытка слива администрации / лидера / хелпера','Форум, п. 3','Месяц'],
['Форумные наказания','Неадекватность / мат / оскорбления','Форум, п. 4','Неделя; далее месяц'],
['Форумные наказания','Оскорбление национальности','Форум, п. 5','14 дней'],
['Форумные наказания','Продажа / покупка валюты или аккаунтов','Форум, п. 6','Навсегда'],
['Форумные наказания','Оскорбительный ник','Форум, п. 7','Навсегда'],
['Форумные наказания','Выдача себя за администратора','Форум, п. 8','Месяц'],
['Форумные наказания','Дублированные жалобы','Форум, п. 9','Предупреждение или бан на 1 день'],
['Форумные наказания','Реклама','Форум, п. 11','Навсегда'],
['Форумные наказания','Обман администрации','Форум, п. 14','Месяц'],
['Форумные наказания','Подделка сообщений','Форум, п. 15','14 дней'],
['Форумные наказания','Контент 18+','Форум, п. 18','Месяц; повторно навсегда'],
['Форумные наказания','Оскорбление проекта','Форум, п. 20','Месяц'],
['Форумные наказания','Оскорбление администрации','Форум, п. 24','Неделя'],
['Форумные наказания','Оффтоп в разделах тем / жалоб / обращений','Форум, п. 26','1 день']
];

let data=load(),active='home',chosen=null,lastField=null;
function load(){try{const x=typeof GM_getValue==='function'?GM_getValue(KEY,null):JSON.parse(localStorage.getItem(KEY)||'null');return x?{...structuredClone(DEFAULTS),...x}:structuredClone(DEFAULTS)}catch{return structuredClone(DEFAULTS)}}
function save(){try{if(typeof GM_setValue==='function')GM_setValue(KEY,data);else localStorage.setItem(KEY,JSON.stringify(data))}catch(e){console.warn(e)}}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function greet(){const h=+new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',hour:'2-digit',hourCycle:'h23'}).format(new Date());return h>=5&&h<12?'Доброе утро':h>=12&&h<18?'Добрый день':h>=18&&h<23?'Добрый вечер':'Доброй ночи'}
function detect(){const t=document.body?.innerText||'';if(!data.author){const m=t.match(/(?:автор темы|автор|заявитель)\s*[:：]?\s*([\wА-Яа-яЁё-]{3,30})/i);if(m)data.author=m[1]}if(!data.violator){const m=t.match(/(?:нарушитель|ник игрока|игрок)\s*[:：]?\s*([\wА-Яа-яЁё-]{3,30})/i);if(m)data.violator=m[1]}}
function convert(s){return data.format==='bbcode'?s.replace(/\*\*(.*?)\*\*/gs,'[B]$1[/B]').replace(/\*(.*?)\*/gs,'[I]$1[/I]').replace(/^# (.+)$/gm,'[B]$1[/B]'):s}
function fill(s){const v={приветствие:greet(),автор:data.author||'[автор темы]',нарушитель:data.violator||'[ник нарушителя]',пункт:chosen?.[2]||'[пункт правил]',наказание:chosen?.[3]||'[наказание]'};return convert(s.replace(/\{(приветствие|автор|нарушитель|пункт|наказание)\}/g,(_,k)=>v[k]))}
function copy(s){try{if(typeof GM_setClipboard==='function'){GM_setClipboard(s,'text');return}}catch{}if(navigator.clipboard?.writeText){navigator.clipboard.writeText(s).catch(()=>fallback(s))}else fallback(s)}
function fallback(s){const x=document.createElement('textarea');x.value=s;x.style.cssText='position:fixed;opacity:0;left:-9999px';document.body.append(x);x.select();try{document.execCommand('copy')}catch{}x.remove()}
function editable(e){return e&&((e.tagName==='TEXTAREA')||(e.tagName==='INPUT'&&/^(text|search|)$/i.test(e.type))||e.isContentEditable||e.getAttribute('role')==='textbox')}
function insert(s){let e=lastField;if(!e||!document.contains(e))e=null;if(!e){copy(s);toast('Поле не найдено — текст скопирован');return}e.focus();try{if(e.isContentEditable||e.getAttribute('role')==='textbox'){const sel=getSelection();if(sel?.rangeCount&&e.contains(sel.anchorNode)){const r=sel.getRangeAt(0);r.deleteContents();const n=document.createTextNode(s);r.insertNode(n);r.setStartAfter(n);r.collapse(true);sel.removeAllRanges();sel.addRange(r)}else{e.append(document.createTextNode(s))}e.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:s}))}else{const a=e.selectionStart??e.value.length,b=e.selectionEnd??e.value.length;e.setRangeText(s,a,b,'end');e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}toast('Текст вставлен')}catch{copy(s);toast('Вставка не удалась — текст скопирован')}}
function toast(s){let x=document.querySelector('#krh-toast');if(!x){x=document.createElement('div');x.id='krh-toast';document.body.append(x)}x.textContent=s;x.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>x.classList.remove('show'),2100)}
const style=document.createElement('style');style.textContent=`
#krh-launch{position:fixed;z-index:2147483646;right:18px;bottom:18px;width:60px;height:60px;border:0;border-radius:19px;background:linear-gradient(145deg,#8b78ff,#5140c8);color:white;font-size:25px;box-shadow:0 10px 32px #0008;cursor:pointer}
#krh-panel{position:fixed;z-index:2147483645;right:16px;top:16px;bottom:16px;width:min(450px,calc(100vw - 32px));display:flex;flex-direction:column;overflow:hidden;background:#111522;color:#edf0ff;border:1px solid #ffffff24;border-radius:20px;box-shadow:0 24px 80px #000b;font:14px/1.45 system-ui;transform:translateX(110%);opacity:0;pointer-events:none;transition:transform .22s ease,opacity .18s ease}
#krh-panel.open{transform:translateX(0);opacity:1;pointer-events:auto}
#krh-head{padding:16px;background:linear-gradient(130deg,#29244b,#191f30);display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:16px}
#krh-close{border:0;border-radius:10px;background:#ffffff16;color:white;font-size:22px;width:38px;height:38px}
#krh-tabs{display:flex;gap:6px;overflow-x:auto;padding:9px;background:#171d2b}
.krh-tab,.krh-btn{border:0;border-radius:10px;padding:11px 13px;background:#303950;color:#edf0ff;font:700 12px system-ui;cursor:pointer;min-height:42px}
.krh-tab.active,.krh-btn.primary{background:#6858dc}
#krh-body{padding:13px;overflow:auto;flex:1}
.krh-card,.krh-item{padding:12px;margin:0 0 10px;border:1px solid #ffffff15;border-radius:13px;background:#1a2131}
.krh-card h3{margin:0 0 9px;font-size:13px}
.krh-muted{color:#aeb8d0;font-size:11px;line-height:1.5}
.krh-field{box-sizing:border-box;width:100%;margin:5px 0 9px;padding:12px;border:1px solid #ffffff25;border-radius:10px;background:#0f1420;color:white;font:13px system-ui}
.krh-field:focus{outline:1px solid #8274ff}
.krh-row{display:flex;gap:7px;flex-wrap:wrap;margin-top:8px}
.krh-row>*{flex:1}
.krh-preview{white-space:pre-wrap;overflow-wrap:anywhere;background:#0c1120;padding:12px;border-radius:10px;font-size:12px}
.krh-item strong{display:block;font-size:12px;margin-bottom:5px}
.krh-item p{margin:4px 0;color:#bdc6db;font-size:11px}
.krh-pill{display:inline-block;background:#39345f;color:#d4ccff;padding:3px 8px;border-radius:20px;font-size:10px;margin-bottom:5px}
#krh-toast{position:fixed;z-index:2147483647;left:50%;bottom:22px;transform:translate(-50%,15px);opacity:0;background:#252d40;color:white;border:1px solid #ffffff22;border-radius:12px;padding:11px 15px;font:12px system-ui;pointer-events:none;transition:.18s}
#krh-toast.show{opacity:1;transform:translate(-50%,0)}
@media(max-width:650px){#krh-panel{left:0;right:0;top:auto;bottom:0;width:100%;height:min(88dvh,780px);border-radius:20px 20px 0 0;transform:translateY(105%)}#krh-panel.open{transform:translateY(0)}#krh-launch{right:14px;bottom:14px}}
@media(prefers-reduced-motion:reduce){#krh-panel,#krh-toast{transition:none}}
`;document.head.append(style);
const launch=document.createElement('button');launch.id='krh-launch';launch.textContent='▤';launch.title='Kurgan RP Helper';
const panel=document.createElement('section');panel.id='krh-panel';panel.innerHTML='<header id="krh-head"><span>▤ Kurgan RP Helper <small style="display:block;font-size:10px;color:#aeb8d0;font-weight:400">Ничего не отправляет автоматически</small></span><button id="krh-close">×</button></header><nav id="krh-tabs"><button class="krh-tab" data-tab="home">Главная</button><button class="krh-tab" data-tab="rules">Правила</button><button class="krh-tab" data-tab="templates">Шаблоны</button><button class="krh-tab" data-tab="projects">Проекты</button><button class="krh-tab" data-tab="settings">Настройки</button></nav><main id="krh-body"></main>';
document.body.append(launch,panel);const body=panel.querySelector('#krh-body');
function render(){panel.querySelectorAll('.krh-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===active));if(active==='home')home();if(active==='rules')rules();if(active==='templates')templates();if(active==='projects')projects();if(active==='settings')settings()}
function home(){const preview=fill('{приветствие}, {автор}!\n\nВаша жалоба на {нарушитель} рассмотрена.\n\nВердикт: [укажите вердикт]\nПункт: {пункт}\nНаказание: {наказание}');body.innerHTML='<section class="krh-card"><h3>Данные обращения</h3><label>Автор темы</label><input class="krh-field" id="krh-author" placeholder="Ник автора" value="'+esc(data.author)+'"><label>Нарушитель</label><input class="krh-field" id="krh-violator" placeholder="Ник нарушителя" value="'+esc(data.violator)+'"><p class="krh-muted">Автопоиск по странице может ошибаться — проверь ники.</p></section><section class="krh-card"><h3>Вердикт</h3><div class="krh-row">'+['Одобрено','Отказано','На рассмотрении','Нужны доказательства','Закрыто'].map(v=>'<button class="krh-btn" data-verdict="'+v+'">'+v+'</button>').join('')+'</div></section><section class="krh-card"><h3>Формат</h3><div class="krh-row"><button class="krh-btn" data-format="markdown">Markdown</button><button class="krh-btn" data-format="bbcode">BB-коды</button></div><p class="krh-muted">Выбран: '+data.format+'</p></section><section class="krh-card"><h3>Предпросмотр</h3><div class="krh-preview" id="krh-preview">'+esc(preview)+'</div><div class="krh-row"><button class="krh-btn primary" id="krh-insert">Вставить в поле</button><button class="krh-btn" id="krh-copy">Копировать</button></div><p class="krh-muted">Текст вставляется в последнее поле ввода, на которое ты нажал. Если вставить не получится — копируется.</p></section><section class="krh-card"><h3>Избранное</h3>'+data.templates.filter(t=>t.favorite).map(t=>'<div class="krh-item"><strong>'+esc(t.name)+'</strong><button class="krh-btn" data-use="'+esc(t.id)+'">Применить</button></div>').join('')+'</section>';
body.querySelector('#krh-author').oninput=e=>{data.author=e.target.value;save();previewUpdate()};body.querySelector('#krh-violator').oninput=e=>{data.violator=e.target.value;save();previewUpdate()};
body.querySelectorAll('[data-verdict]').forEach(b=>b.onclick=()=>insert(fill('{приветствие}, {автор}!\n\nВаша жалоба рассмотрена.\n\n**Вердикт:** '+b.dataset.verdict+'.\n**Нарушитель:** {нарушитель}\n**Пункт:** {пункт}\n**Наказание:** {наказание}')));
body.querySelectorAll('[data-format]').forEach(b=>b.onclick=()=>{data.format=b.dataset.format;save();render()});
body.querySelector('#krh-insert').onclick=()=>insert(body.querySelector('#krh-preview').textContent);body.querySelector('#krh-copy').onclick=()=>{copy(body.querySelector('#krh-preview').textContent);toast('Скопировано')};body.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>{const t=data.templates.find(x=>x.id===b.dataset.use);if(t)insert(fill(t.text))})}
function previewUpdate(){const p=body.querySelector('#krh-preview');if(p)p.textContent=fill('{приветствие}, {автор}!\n\nВаша жалоба на {нарушитель} рассмотрена.\n\nВердикт: [укажите вердикт]\nПункт: {пункт}\nНаказание: {наказание}')}
function rules(){const cats=[...new Set(RULES.map(r=>r[0]))];body.innerHTML='<section class="krh-card"><h3>Поиск по правилам</h3><input class="krh-field" id="krh-search" placeholder="DM, блат, собеседование..."><select class="krh-field" id="krh-cat"><option value="">Все категории</option>'+cats.map(c=>'<option>'+esc(c)+'</option>').join('')+'</select><p class="krh-muted">Игровые и форумные наказания разделены. Сверяйся с действующим регламентом.</p></section><div id="krh-results"></div>';const q=body.querySelector('#krh-search'),c=body.querySelector('#krh-cat'),out=body.querySelector('#krh-results');function update(){const a=RULES.filter(r=>(!c.value||r[0]===c.value)&&r.join(' ').toLowerCase().includes(q.value.toLowerCase()));out.innerHTML=a.length?a.map((r)=>'<section class="krh-item"><span class="krh-pill">'+esc(r[0])+'</span><strong>'+esc(r[1])+'</strong><p>Пункт: '+esc(r[2])+'</p><p>Наказание / требование: '+esc(r[3])+'</p><button class="krh-btn" data-rule="'+RULES.indexOf(r)+'">Подставить</button></section>').join(''):'<p class="krh-muted">Ничего не найдено.</p>';out.querySelectorAll('[data-rule]').forEach(b=>b.onclick=()=>{chosen=RULES[+b.dataset.rule];active='home';render();toast('Правило выбрано')})}q.oninput=update;c.onchange=update;update()}
function templates(){body.innerHTML='<section class="krh-card"><h3>Создать шаблон</h3><input class="krh-field" id="new-name" placeholder="Название"><textarea class="krh-field" id="new-text" placeholder="Текст. Переменные: {приветствие}, {автор}, {нарушитель}, {пункт}, {наказание}"></textarea><button class="krh-btn primary" id="add-template">Добавить</button></section>'+data.templates.map(t=>'<section class="krh-item"><strong>'+esc(t.name)+(t.favorite?' ★':'')+'</strong><p>'+esc(t.text.slice(0,200))+'</p><div class="krh-row"><button class="krh-btn" data-use="'+esc(t.id)+'">Применить</button><button class="krh-btn" data-edit="'+esc(t.id)+'">Изменить</button><button class="krh-btn" data-fav="'+esc(t.id)+'">'+(t.favorite?'★':'☆')+'</button><button class="krh-btn" data-del="'+esc(t.id)+'">Удалить</button></div></section>').join('')+'<section class="krh-card"><h3>Экспорт / импорт</h3><div class="krh-row"><button class="krh-btn" id="export">Экспорт JSON</button><button class="krh-btn" id="import">Импорт JSON</button></div><input id="import-file" type="file" accept=".json,application/json" hidden></section>';
body.querySelector('#add-template').onclick=()=>{const name=body.querySelector('#new-name').value.trim(),text=body.querySelector('#new-text').value.trim();if(!name||!text)return toast('Заполни название и текст');data.templates.push({id:'u'+Date.now(),name,text,favorite:false});save();render()};
body.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>{const t=data.templates.find(x=>x.id===b.dataset.use);if(t)insert(fill(t.text))});
body.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const t=data.templates.find(x=>x.id===b.dataset.edit);if(!t)return;const n=prompt('Название',t.name);if(n===null)return;const s=prompt('Текст',t.text);if(s===null)return;t.name=n.trim()||t.name;t.text=s;save();render()});
body.querySelectorAll('[data-fav]').forEach(b=>b.onclick=()=>{const t=data.templates.find(x=>x.id===b.dataset.fav);if(t)t.favorite=!t.favorite;save();render()});
body.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(confirm('Удалить шаблон?')){data.templates=data.templates.filter(x=>x.id!==b.dataset.del);save();render()}});
body.querySelector('#export').onclick=()=>{const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify({templates:data.templates,projects:data.projects,format:data.format},null,2)],{type:'application/json'}));a.href=u;a.download='kurgan-helper-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
body.querySelector('#import').onclick=()=>body.querySelector('#import-file').click();body.querySelector('#import-file').onchange=async e=>{try{const x=JSON.parse(await e.target.files[0].text());if(!Array.isArray(x.templates))throw 0;data.templates=x.templates;if(Array.isArray(x.projects))data.projects=x.projects;if(['markdown','bbcode'].includes(x.format))data.format=x.format;save();render();toast('Импортирован')}catch{toast('Ошибка файла JSON')}}}
function projects(){body.innerHTML='<section class="krh-card"><h3>Проекты</h3>'+data.projects.map((p,i)=>'<div class="krh-item"><strong>'+esc(p.name)+'</strong><p>'+esc(p.url)+'</p><div class="krh-row"><button class="krh-btn" data-open="'+i+'">Открыть</button>'+(i?' <button class="krh-btn" data-remove="'+i+'">Удалить</button>':'')+'</div></div>').join('')+'</section><section class="krh-card"><h3>Добавить проект</h3><input class="krh-field" id="project-name" placeholder="Название"><input class="krh-field" id="project-url" placeholder="https://example.com"><button class="krh-btn primary" id="project-add">Добавить</button></section>';
body.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>window.open(data.projects[+b.dataset.open].url,'_blank','noopener'));body.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{data.projects.splice(+b.dataset.remove,1);save();render()});body.querySelector('#project-add').onclick=()=>{try{const name=body.querySelector('#project-name').value.trim(),url=new URL(body.querySelector('#project-url').value);if(!name||!['https:','http:'].includes(url.protocol))throw 0;data.projects.push({name,url:url.href});save();render()}catch{toast('Проверь название и URL')}}}
function settings(){body.innerHTML='<section class="krh-card"><h3>Формат ответа</h3><div class="krh-row"><button class="krh-btn" data-format="markdown">Markdown</button><button class="krh-btn" data-format="bbcode">BB-коды</button></div><p class="krh-muted">Выбран: '+data.format+'. Совместимость зависит от редактора форума.</p></section><section class="krh-card"><h3>Данные</h3><p class="krh-muted">Шаблоны и настройки сохраняются локально через Tampermonkey.</p><button class="krh-btn" id="reset">Сбросить настройки</button></section><section class="krh-card"><h3>Безопасность</h3><p class="krh-muted">Скрипт не нажимает кнопку отправки и не публикует ответы. Перед публикацией проверь текст, пункт правил и актуальность санкции.</p></section>';body.querySelectorAll('[data-format]').forEach(b=>b.onclick=()=>{data.format=b.dataset.format;save();render()});body.querySelector('#reset').onclick=()=>{if(confirm('Сбросить настройки и шаблоны?')){data=structuredClone(DEFAULTS);save();render()}}}
launch.onclick=()=>panel.classList.toggle('open');panel.querySelector('#krh-close').onclick=()=>panel.classList.remove('open');panel.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{active=b.dataset.tab;render()});
document.addEventListener('focusin',e=>{if(editable(e.target))lastField=e.target},true);document.addEventListener('pointerdown',e=>{const el=e.target.closest?.('textarea,input,[contenteditable="true"],[role="textbox"]');if(editable(el))lastField=el},true);
detect();save();render();
new MutationObserver(()=>{if(!document.querySelector('#krh-panel')){document.body.append(launch,panel);render()}if(!data.author||!data.violator)detect()}).observe(document.documentElement,{childList:true,subtree:true});
console.info('[Kurgan RP Helper] v1.0.1 loaded');
})();