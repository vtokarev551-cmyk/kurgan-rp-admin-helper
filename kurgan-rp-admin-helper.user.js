// ==UserScript==
// @name         Kurgan RP Admin Helper
// @namespace    https://forum.kurgan-rp.ru/
// @version      0.1.0
// @description  Локальный помощник администратора для форума Kurgan RP
// @match        https://forum.kurgan-rp.ru/*
// @grant        GM_getValue
// @grant        GM_setValue
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';
  if (window.__kurganAdminHelper) return;
  window.__kurganAdminHelper = true;

  const KEY = 'krp_admin_helper_data_v1';
  const DEFAULTS = [
    {id:'approved',title:'Одобрено',text:'Здравствуйте! Ваша жалоба одобрена. Спасибо за обращение.'},
    {id:'rejected',title:'Отказано',text:'Здравствуйте! Ваша жалоба отклонена. Причина: [укажите причину].'},
    {id:'review',title:'На рассмотрении',text:'Здравствуйте! Ваша жалоба находится на рассмотрении. Ожидайте ответа администрации.'},
    {id:'evidence',title:'Нужны доказательства',text:'Здравствуйте! Предоставьте дополнительные доказательства: [укажите, какие именно].'},
    {id:'closed',title:'Тема закрыта',text:'Здравствуйте! Рассмотрение темы завершено. Спасибо за обращение.'}
  ];
  const RULES = [
    ['DM','Deathmatch','Убийство игрока без достаточной RP-причины.','Jail 30 минут'],
    ['DB','Drive By','Нарушение правил взаимодействия с транспортом при нанесении урона/убийстве.','Jail 30 минут'],
    ['RK','Revenge Kill','Месть после смерти персонажа.','Jail 30 минут'],
    ['PG','Power Gaming','Нереалистичное поведение персонажа, игнорирующее ограничения RP.','Jail 30 минут; для участника организации предусмотрен WARN'],
    ['SK','Spawn Kill','Убийство игрока на месте появления.','Гражданские: Jail 30 минут; фракции: WARN'],
    ['NonRP Drive','NonRP Drive','Нереалистичное управление транспортом.','Jail 15 минут'],
    ['TK','Team Kill','Убийство участника своей команды/стороны.','WARN'],
    ['FF','Friendly Fire','Нанесение урона союзнику.','Jail 30 минут'],
    ['NonRP Gun','NonRP Gun','Нарушение правил реалистичного использования оружия.','Jail 15 минут'],
    ['DM in ZZ','DM in ZZ','DM на территории зелёной зоны.','Jail 60 минут'],
    ['DB in ZZ','DB in ZZ','DB на территории зелёной зоны.','Jail 60 минут']
  ];
  const REG = 'https://forum.kurgan-rp.ru/t/207';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let data;
  try {
    const saved = GM_getValue(KEY, null);
    data = saved && Array.isArray(saved.templates) ? saved : {templates: DEFAULTS.map(x => ({...x}))};
  } catch (_) { data = {templates: DEFAULTS.map(x => ({...x}))}; }
  let tab = 'answers';
  let query = '';

  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = host.attachShadow({mode:'open'});
  const css = document.createElement('style');
  css.textContent = ':host{all:initial;font-family:Arial,sans-serif;color-scheme:dark}*{box-sizing:border-box}#launcher{position:fixed;right:16px;bottom:16px;z-index:2147483000;width:58px;height:58px;border:0;border-radius:18px;background:#e87520;color:white;font-size:27px;cursor:pointer;box-shadow:0 4px 18px #0006}#panel{display:none;position:fixed;right:16px;bottom:84px;z-index:2147482999;width:390px;max-width:calc(100vw - 24px);max-height:calc(100dvh - 100px);overflow:auto;background:#20242b;color:#f7f7f7;border:1px solid #48515d;border-radius:16px;box-shadow:0 12px 40px #0009;font:14px Arial,sans-serif}#panel.open{display:block}header{padding:15px;background:#292f38;border-radius:16px 16px 0 0}header small{display:block;margin-top:5px;color:#c4cbd3}#close{float:right;background:transparent;color:white;border:0;font-size:22px}nav{display:flex;flex-wrap:wrap;gap:5px;padding:9px}button{font:inherit;cursor:pointer}nav button,.action{border:0;border-radius:8px;padding:9px 11px;background:#383f49;color:white}nav button.active,.primary{background:#e87520}main{padding:10px 13px 16px}input,textarea{width:100%;padding:10px;margin:5px 0 10px;border:1px solid #59616c;border-radius:8px;background:#15191f;color:white;font:inherit}textarea{min-height:100px}.item{padding:12px;margin:8px 0;border-radius:10px;background:#2c333d;overflow-wrap:anywhere}.item strong{display:block;margin-bottom:6px}.muted{color:#c2c8d0;font-size:12px;line-height:1.5}.buttons{display:flex;gap:7px;flex-wrap:wrap;margin-top:9px}.danger{background:#713b3b}a{color:#ffad68}@media(max-width:520px){#panel{left:8px;right:8px;bottom:78px;width:auto;max-height:calc(100dvh - 92px)}#launcher{right:12px;bottom:10px}nav button{flex:1 1 40%}}';
  root.appendChild(css);
  const launcher = document.createElement('button');
  launcher.id = 'launcher'; launcher.type = 'button'; launcher.textContent = '📖';
  launcher.title = 'Kurgan RP Admin Helper';
  const panel = document.createElement('section');
  panel.id = 'panel';
  panel.innerHTML = '<header><button id="close" type="button">×</button><strong>🟠 Kurgan RP Admin Helper</strong><small>Личный помощник администратора · v0.1.0</small></header><nav><button data-tab="answers">Ответы</button><button data-tab="rules">Правила</button><button data-tab="templates">Мои шаблоны</button><button data-tab="backup">Импорт / экспорт</button></nav><main id="content"></main>';
  root.append(launcher,panel);
  const content = panel.querySelector('#content');
  function save(){ GM_setValue(KEY,data); }
  function editor(){
    return document.querySelector('#reply-control textarea.d-editor-input') ||
      document.querySelector('textarea.d-editor-input') ||
      document.querySelector('#reply-control .ProseMirror[contenteditable="true"]') ||
      document.querySelector('.d-editor-input[contenteditable="true"]') ||
      document.querySelector('[contenteditable="true"].ProseMirror');
  }
  function insert(text){
    const el = editor();
    if(!el){alert('Не найден редактор ответа. Открой поле ответа на форуме и повтори.');return;}
    el.focus();
    if(el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement){
      const a=el.selectionStart ?? el.value.length,b=el.selectionEnd ?? el.value.length;
      const setter=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value')?.set;
      const v=el.value.slice(0,a)+text+el.value.slice(b);
      if(setter) setter.call(el,v); else el.value=v;
      el.setSelectionRange(a+text.length,a+text.length);
      el.dispatchEvent(new Event('input',{bubbles:true}));
      return;
    }
    const ok=document.execCommand('insertText',false,text);
    if(!ok){const sel=window.getSelection();if(sel&&sel.rangeCount&&el.contains(sel.anchorNode)){const r=sel.getRangeAt(0);r.deleteContents();r.insertNode(document.createTextNode(text));r.collapse(false);sel.removeAllRanges();sel.addRange(r);}else{el.appendChild(document.createTextNode(text));}el.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:text}));}
  }
  function renderAnswers(){
    content.innerHTML='<p class="muted">Вставка добавит текст в редактор. Сообщение не отправляется автоматически.</p>';
    data.templates.forEach(t=>{const box=document.createElement('div');box.className='item';box.innerHTML='<strong>'+esc(t.title)+'</strong><div class="muted">'+esc(t.text)+'</div><div class="buttons"><button class="action primary" type="button">Вставить в ответ</button></div>';box.querySelector('button').addEventListener('click',()=>insert(t.text));content.appendChild(box);});
  }
  function renderRules(){
    content.innerHTML='<p class="muted">Краткая справка. Всегда сверяй обстоятельства и актуальную редакцию регламента.</p><input id="search" placeholder="Поиск: DM, PG, DB..." value="'+esc(query)+'"><div id="results"></div>';
    const input=content.querySelector('#search'), results=content.querySelector('#results');
    function update(){query=input.value.toLowerCase();results.replaceChildren();const rows=RULES.filter(r=>r.join(' ').toLowerCase().includes(query));rows.forEach(r=>{const box=document.createElement('div');box.className='item';box.innerHTML='<strong>'+esc(r[0])+' — '+esc(r[1])+'</strong><div>'+esc(r[2])+'</div><p class="muted">Наказание по опубликованному регламенту: '+esc(r[3])+'</p><a href="'+REG+'" target="_blank" rel="noopener noreferrer">Открыть регламент ↗</a>';results.appendChild(box);});if(!rows.length)results.textContent='Совпадений нет. Открой полный регламент.';}
    input.addEventListener('input',update);update();
  }
  function renderTemplates(){
    content.innerHTML='<p class="muted">Шаблоны сохраняются локально в Tampermonkey на этом устройстве.</p><label>Название<input id="title" maxlength="80" placeholder="Название шаблона"></label><label>Текст<textarea id="body" maxlength="10000" placeholder="Текст шаблона"></textarea></label><button id="add" class="action primary" type="button">Добавить</button><div id="list"></div>';
    content.querySelector('#add').addEventListener('click',()=>{const title=content.querySelector('#title').value.trim(),text=content.querySelector('#body').value.trim();if(!title||!text)return alert('Заполни оба поля.');data.templates.push({id:String(Date.now()),title,text});save();renderTemplates();});
    const list=content.querySelector('#list');
    data.templates.forEach(t=>{const box=document.createElement('div');box.className='item';box.innerHTML='<strong>'+esc(t.title)+'</strong><div class="muted">'+esc(t.text)+'</div><div class="buttons"><button class="action edit" type="button">Изменить</button><button class="action danger delete" type="button">Удалить</button></div>';box.querySelector('.edit').addEventListener('click',()=>{const title=prompt('Название:',t.title);if(title===null)return;const text=prompt('Текст:',t.text);if(text===null)return;if(!title.trim()||!text.trim())return alert('Поля не должны быть пустыми.');t.title=title.trim();t.text=text.trim();save();renderTemplates();});box.querySelector('.delete').addEventListener('click',()=>{if(!confirm('Удалить шаблон?'))return;data.templates=data.templates.filter(x=>x.id!==t.id);save();renderTemplates();});list.appendChild(box);});
  }
  function renderBackup(){
    content.innerHTML='<p>Экспортируй шаблоны для переноса на другое устройство.</p><div class="buttons"><button id="export" class="action primary" type="button">Экспортировать JSON</button><button id="import" class="action" type="button">Импортировать JSON</button></div><input id="file" type="file" accept=".json,application/json" hidden><p class="muted">Импорт заменит текущий список. Сначала рекомендуется сделать экспорт.</p>';
    content.querySelector('#export').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({templates:data.templates},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='kurgan-rp-templates.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
    const file=content.querySelector('#file');content.querySelector('#import').addEventListener('click',()=>file.click());
    file.addEventListener('change',async()=>{const f=file.files?.[0];if(!f)return;try{const obj=JSON.parse(await f.text());if(!obj||!Array.isArray(obj.templates)||obj.templates.length>500||!obj.templates.every(t=>t&&typeof t.title==='string'&&typeof t.text==='string'&&t.title.length<=80&&t.text.length<=10000))throw new Error('Неверный формат шаблонов.');if(!confirm('Заменить текущие шаблоны импортированными?'))return;data.templates=obj.templates.map((t,i)=>({id:'imp-'+Date.now()+'-'+i,title:t.title,text:t.text}));save();alert('Импорт завершён.');renderBackup();}catch(e){alert('Ошибка импорта: '+e.message);}finally{file.value='';}});
  }
  function render(){panel.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));if(tab==='answers')renderAnswers();if(tab==='rules')renderRules();if(tab==='templates')renderTemplates();if(tab==='backup')renderBackup();}
  launcher.addEventListener('click',()=>{panel.classList.toggle('open');if(panel.classList.contains('open'))render();});
  panel.querySelector('#close').addEventListener('click',()=>panel.classList.remove('open'));
  panel.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>{tab=b.dataset.tab;render();}));
  console.info('[Kurgan RP Admin Helper] Загружен, v0.1.0');
})();
