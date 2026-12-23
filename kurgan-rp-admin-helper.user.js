// ==UserScript==
// @name         Kurgan RP Admin Helper
// @namespace    https://forum.kurgan-rp.ru/
// @version      0.2.0
// @description  Панель быстрых ответов и справочник правил форума Kurgan RP
// @match        https://forum.kurgan-rp.ru/*
// @grant        GM_getValue
// @grant        GM_setValue
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';
  if (window.__kurganAdminHelperV2) return;
  window.__kurganAdminHelperV2 = true;

  const STORE = 'krp_admin_helper_data_v1';
  const URLS = {
    rules: 'https://forum.kurgan-rp.ru/c/72',
    admin: 'https://forum.kurgan-rp.ru/c/75',
    project: 'https://forum.kurgan-rp.ru/t/208',
    penalties: 'https://forum.kurgan-rp.ru/t/207',
    categories: 'https://forum.kurgan-rp.ru/c/3'
  };
  const DEFAULTS = [
    {id:'a1',title:'Жалоба одобрена',text:'Здравствуйте! Ваша жалоба одобрена. Спасибо за обращение.'},
    {id:'a2',title:'Жалоба отклонена',text:'Здравствуйте! Ваша жалоба отклонена. Причина: [укажите причину со ссылкой на пункт правил].'},
    {id:'a3',title:'На рассмотрении',text:'Здравствуйте! Ваша жалоба принята и находится на рассмотрении. Пожалуйста, ожидайте ответа администрации.'},
    {id:'a4',title:'Запрос доказательств',text:'Здравствуйте! Для рассмотрения обращения предоставьте, пожалуйста, дополнительные доказательства: [укажите, что именно необходимо].'},
    {id:'a5',title:'Недостаточно доказательств',text:'Здравствуйте! Представленных материалов недостаточно для объективного рассмотрения обращения. Вы можете дополнить тему доказательствами, соответствующими правилам подачи жалоб.'},
    {id:'a6',title:'Нарушений не обнаружено',text:'Здравствуйте! По представленным материалам нарушения правил проекта не установлено.'},
    {id:'a7',title:'Дублирующая жалоба',text:'Здравствуйте! Данное обращение дублирует ранее созданную тему. Просим продолжить обсуждение в первоначальном обращении.'},
    {id:'a8',title:'Тема закрыта',text:'Здравствуйте! Рассмотрение обращения завершено. Тема закрыта.'},
    {id:'a9',title:'Нужна ссылка на доказательство',text:'Здравствуйте! Пожалуйста, приложите рабочую ссылку на доказательство и убедитесь, что материал доступен для просмотра.'},
    {id:'a10',title:'Обращение не по форме',text:'Здравствуйте! Пожалуйста, оформите обращение по установленной форме и заполните все обязательные пункты.'},
    {id:'a11',title:'Передано следящей администрации',text:'Здравствуйте! Обращение передано ответственному представителю следящей администрации. Ожидайте дальнейшего ответа.'},
    {id:'a12',title:'Уточнение от автора',text:'Здравствуйте! Уточните, пожалуйста, следующие обстоятельства: [перечислите вопросы].'}
  ];
  // Краткие выдержки из опубликованного регламента наказаний Kurgan RP.
  const RULES = [
    ['DM','Deathmatch','Убийство игрока без достаточной RP-причины.','Jail 30 минут'],
    ['Mass DM','Массовый DM','Три и более убийств.','WARN участнику фракции; иначе Jail 60 минут'],
    ['DB','Drive By','Нарушение правил взаимодействия с транспортом при нанесении урона/убийстве.','Jail 30 минут'],
    ['RK','Revenge Kill','Месть после смерти персонажа.','Jail 30 минут'],
    ['PG','Power Gaming','Нереалистичное поведение персонажа, игнорирующее ограничения RP.','Jail 30 минут; участнику организации — WARN'],
    ['SK','Spawn Kill','Убийство игрока на месте появления.','Гражданские: Jail 30 минут; фракции: WARN'],
    ['TK','Team Kill','Убийство участника своей команды/стороны.','WARN'],
    ['FF','Friendly Fire','Нанесение урона союзнику.','Jail 30 минут'],
    ['NonRP Gun','NonRP Gun','Нарушение правил реалистичного использования оружия.','Jail 15 минут'],
    ['NonRP Drive','NonRP Drive','Нереалистичное управление транспортом.','Jail 15 минут'],
    ['DM in ZZ','DM in ZZ','DM на территории зелёной зоны.','Jail 60 минут'],
    ['DB in ZZ','DB in ZZ','DB на территории зелёной зоны.','Jail 60 минут'],
    ['NonRP /edit','NonRP /edit','Нарушение правил использования команды /edit.','Предупреждение; при продолжении — WARN'],
    ['MG','Meta Gaming','Использование OOC-информации в IC-процессе.','Mute 10 минут'],
    ['Flood','Флуд / спам','Повторяющиеся или чрезмерные сообщения.','Mute 15 минут'],
    ['Caps','Caps','Сообщение заглавными буквами от трёх символов.','Mute 15 минут'],
    ['NonRP /me/do/try','NonRP команды','Бредовое использование /me, /do или /try.','Mute 15 минут'],
    ['NonRP /usedrugs','NonRP команды','Нереалистичное использование /usedrugs, /healme или /mask.','Jail 20 минут'],
    ['NonRP /uncar','NonRP команды','Нереалистичное использование /uncar, /cuff, /tie или /kickout.','WARN'],
    ['Уход от RP','Уход от RP процесса','Уход от ролевого процесса.','Во фракции — WARN; иначе Jail 60 минут'],
    ['NonRP сотрудник','Нарушение RP сотрудником','Нарушение RP со стороны сотрудника гос. организации или ОПГ.','WARN'],
    ['Читы / софт','Запрещённое ПО','Использование софта, дающего преимущество.','Блокировка аккаунта; распространение софта — более строгие санкции'],
    ['Оскорбление родных','Оскорбление родных','Оскорбления родных в зависимости от места и обстоятельств.','Санкции зависят от канала и тяжести; см. регламент']
  ];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let saved = null;
  try { saved = GM_getValue(STORE, null); } catch (_) {}
  const data = saved && Array.isArray(saved.templates) ? saved : {templates: DEFAULTS.map(x => ({...x}))};
  let active = 'home';
  let search = '';
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = host.attachShadow({mode:'open'});
  const css = document.createElement('style');
  css.textContent = `
    :host{all:initial;font-family:Inter,Arial,sans-serif;color-scheme:dark}
    *{box-sizing:border-box}
    #launcher{position:fixed;right:18px;bottom:18px;z-index:2147483000;width:62px;height:62px;border:1px solid #ffbd82;border-radius:20px;background:linear-gradient(145deg,#ff9a42,#b94e12);color:#fff;font-size:28px;cursor:pointer;box-shadow:0 8px 26px #0008}
    #launcher:after{content:'K';position:absolute;right:7px;top:5px;font:bold 10px Arial;color:#fff}
    #panel{display:none;position:fixed;right:18px;bottom:92px;z-index:2147482999;width:430px;max-width:calc(100vw - 24px);max-height:min(760px,calc(100dvh - 108px));overflow:auto;background:#171b22;color:#f5f6f8;border:1px solid #3c4653;border-radius:18px;box-shadow:0 18px 55px #000b;font:14px/1.45 Inter,Arial,sans-serif}
    #panel.open{display:block}
    header{padding:17px 18px;background:linear-gradient(120deg,#303944,#202630);border-bottom:1px solid #46515e}
    .brand{display:flex;align-items:center;gap:12px}
    .mark{display:grid;place-items:center;width:42px;height:42px;border-radius:13px;background:#e87520;font-size:23px}
    header strong{font-size:16px;letter-spacing:.2px}
    header small{display:block;color:#b9c3cf;margin-top:3px}
    #close{margin-left:auto;background:#ffffff12;border:0;border-radius:9px;color:white;font-size:22px;width:34px;height:34px}
    nav{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:10px;background:#1d232c;position:sticky;top:0;z-index:2}
    button{font:inherit;cursor:pointer}
    nav button,.action{border:1px solid #414b58;border-radius:10px;padding:9px 10px;background:#2a323d;color:#eef2f6}
    nav button.active,.primary{background:#d9661d;border-color:#ef8c4b;color:#fff}
    main{padding:13px 15px 18px}
    .intro{padding:12px 13px;border:1px solid #394655;background:#222b36;border-radius:12px;margin:0 0 12px}
    .intro b{display:block;margin-bottom:3px}
    .muted{color:#b4bfcb;font-size:12px;line-height:1.55}
    .section-title{font-size:15px;font-weight:700;margin:14px 0 8px}
    .item{padding:12px 13px;margin:8px 0;border:1px solid #36414e;border-radius:12px;background:#222a34;overflow-wrap:anywhere}
    .item strong{display:block;margin-bottom:5px}
    .item p{margin:6px 0}
    input,textarea{width:100%;padding:11px 12px;margin:6px 0 10px;border:1px solid #465362;border-radius:10px;background:#11161d;color:#fff;font:inherit}
    textarea{min-height:110px;resize:vertical}
    label{display:block;color:#d9e0e8;font-size:13px}
    .buttons{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px}
    .danger{background:#6b3434;border-color:#8b4b4b}
    a{color:#ffb47c;text-decoration:none}a:hover{text-decoration:underline}
    .pill{display:inline-block;padding:3px 8px;border-radius:30px;background:#3a4653;color:#dce5ee;font-size:11px;margin:0 4px 5px 0}
    .gridlinks{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    .linkcard{display:block;padding:12px;border:1px solid #3b4653;border-radius:12px;background:#232c37}
    .linkcard b{display:block;margin-bottom:4px;color:#fff}
    @media(max-width:520px){#panel{left:8px;right:8px;bottom:82px;width:auto;max-height:calc(100dvh - 94px)}#launcher{right:13px;bottom:12px}nav{grid-template-columns:repeat(2,1fr)}main{padding:10px}}
  `;
  root.appendChild(css);
  const launcher = document.createElement('button');
  launcher.id='launcher';launcher.type='button';launcher.textContent='📖';launcher.title='Открыть Kurgan RP Admin Helper';
  const panel=document.createElement('section');panel.id='panel';
  panel.innerHTML='<header><div class="brand"><div class="mark">📖</div><div><strong>Kurgan RP Admin Helper</strong><small>Панель администратора · версия 0.2.0</small></div><button id="close" type="button" aria-label="Закрыть">×</button></div></header><nav><button data-tab="home">Главная</button><button data-tab="answers">Быстрые ответы</button><button data-tab="rules">Наказания</button><button data-tab="leaders">Лидеры и замы</button><button data-tab="templates">Мои шаблоны</button><button data-tab="backup">Перенос</button></nav><main id="content"></main>';
  root.append(launcher,panel);
  const main=panel.querySelector('#content');
  function persist(){try{GM_setValue(STORE,data);}catch(e){alert('Не удалось сохранить данные Tampermonkey.');}}
  function openEditor(){
    return document.querySelector('#reply-control textarea.d-editor-input') ||
      document.querySelector('textarea.d-editor-input') ||
      document.querySelector('#reply-control .ProseMirror[contenteditable="true"]') ||
      document.querySelector('#reply-control [contenteditable="true"]') ||
      document.querySelector('.d-editor-input[contenteditable="true"]') ||
      document.querySelector('[contenteditable="true"].ProseMirror');
  }
  function insertText(text){
    const el=openEditor();
    if(!el){alert('Редактор ответа не найден. Сначала открой поле ответа в теме форума.');return;}
    el.focus();
    if(el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement){
      const start=el.selectionStart ?? el.value.length,end=el.selectionEnd ?? el.value.length;
      const next=el.value.slice(0,start)+text+el.value.slice(end);
      const setter=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value')?.set;
      if(setter)setter.call(el,next);else el.value=next;
      el.setSelectionRange(start+text.length,start+text.length);
      el.dispatchEvent(new Event('input',{bubbles:true}));
      return;
    }
    const selection=window.getSelection();
    if(selection && selection.rangeCount && el.contains(selection.anchorNode)){
      const range=selection.getRangeAt(0);range.deleteContents();
      const node=document.createTextNode(text);range.insertNode(node);range.setStartAfter(node);range.collapse(true);
      selection.removeAllRanges();selection.addRange(range);
      el.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:text}));
    }else{
      alert('Поставь курсор в поле ответа и нажми «Вставить» ещё раз.');return;
    }
  }
  function card(title,body,extra=''){return '<article class="item"><strong>'+esc(title)+'</strong><div>'+body+'</div>'+extra+'</article>';}
  function home(){
    main.innerHTML='<div class="intro"><b>Добро пожаловать!</b><span class="muted">Быстрые ответы, справочник наказаний и отдельный раздел для руководителей организаций. Скрипт ничего не отправляет сам.</span></div><div class="gridlinks"><a class="linkcard" href="'+URLS.penalties+'" target="_blank" rel="noopener"><b>Регламент наказаний ↗</b><span class="muted">Официальная тема форума</span></a><a class="linkcard" href="'+URLS.admin+'" target="_blank" rel="noopener"><b>Правила администрации ↗</b><span class="muted">Официальный раздел</span></a><a class="linkcard" href="'+URLS.rules+'" target="_blank" rel="noopener"><b>Общие правила ↗</b><span class="muted">Правила проекта</span></a><a class="linkcard" href="'+URLS.project+'" target="_blank" rel="noopener"><b>Основные правила ↗</b><span class="muted">Базовые положения</span></a></div><p class="muted" style="margin-top:13px">Важно: краткие подсказки не заменяют актуальные темы форума. Если формулировка или санкция отличается, руководствуйся официальным текстом.</p>';
  }
  function answers(){
    main.innerHTML='<div class="intro"><b>Готовые формулировки</b><span class="muted">Нажатие вставляет текст в редактор ответа, но не публикует его.</span></div>';
    data.templates.forEach(t=>{const el=document.createElement('article');el.className='item';el.innerHTML='<strong>'+esc(t.title)+'</strong><p class="muted">'+esc(t.text)+'</p><button class="action primary" type="button">Вставить в ответ</button>';el.querySelector('button').addEventListener('click',()=>insertText(t.text));main.appendChild(el);});
  }
  function rules(){
    main.innerHTML='<div class="intro"><b>Справочник наказаний</b><span class="muted">Поиск по термину, описанию или санкции. Данные приведены кратко по опубликованному регламенту.</span></div><input id="rule-search" placeholder="Поиск: DM, PG, NonRP Drive..." value="'+esc(search)+'"><div id="rule-list"></div><p class="muted">Для окончательного решения открой <a href="'+URLS.penalties+'" target="_blank" rel="noopener">полный регламент наказаний ↗</a>.</p>';
    const input=main.querySelector('#rule-search'),list=main.querySelector('#rule-list');
    function update(){search=input.value.toLowerCase().trim();list.replaceChildren();const found=RULES.filter(r=>r.join(' ').toLowerCase().includes(search));found.forEach(r=>{const el=document.createElement('article');el.className='item';el.innerHTML='<strong><span class="pill">'+esc(r[0])+'</span>'+esc(r[1])+'</strong><p>'+esc(r[2])+'</p><p class="muted">Санкция в регламенте: '+esc(r[3])+'</p>';list.appendChild(el);});if(!found.length)list.textContent='Ничего не найдено. Проверь термин или открой официальный регламент.';}
    input.addEventListener('input',update);update();
  }
  function leaders(){
    main.innerHTML='<div class="intro"><b>Лидеры и заместители организаций</b><span class="muted">Собрал быстрые переходы к официальным разделам Kurgan RP. Не подменяю отсутствующий текст догадками: точные обязанности, сроки, лимиты заместителей и санкции нужно сверять в соответствующих темах.</span></div>'+
      card('Правила и обязанности лидеров организаций','Открой официальную категорию общих правил и найди тему «Правила и обязанности лидеров организаций».','<div class="buttons"><a class="action primary" href="'+URLS.rules+'" target="_blank" rel="noopener">Открыть общие правила ↗</a></div>')+
      card('Правила и обязанности заместителей организации','Официальная тема находится в том же разделе. Проверь полномочия, обязанности, ограничения и ответственность заместителей.','<div class="buttons"><a class="action primary" href="'+URLS.rules+'" target="_blank" rel="noopener">Открыть раздел ↗</a></div>')+
      card('Правила администрации','Отдельный раздел с правилами для администрации и хелперов.','<div class="buttons"><a class="action" href="'+URLS.admin+'" target="_blank" rel="noopener">Открыть раздел администрации ↗</a></div>')+
      card('Основные правила проекта','Общие требования, обязанности администрации и базовые положения проекта.','<div class="buttons"><a class="action" href="'+URLS.project+'" target="_blank" rel="noopener">Открыть основные правила ↗</a></div>')+
      '<p class="muted">Подсказка: в официальной теме смотри дату последнего обновления и примечания администрации. Не применяй правила других RP-проектов к Kurgan RP.</p>';
  }
  function templates(){
    main.innerHTML='<div class="intro"><b>Личная библиотека</b><span class="muted">Шаблоны сохраняются только в Tampermonkey на этом устройстве.</span></div><label>Название<input id="t-title" maxlength="80" placeholder="Название шаблона"></label><label>Текст<textarea id="t-text" maxlength="10000" placeholder="Текст ответа..."></textarea></label><button id="add" class="action primary" type="button">＋ Добавить шаблон</button><div id="list"></div>';
    main.querySelector('#add').addEventListener('click',()=>{const title=main.querySelector('#t-title').value.trim(),text=main.querySelector('#t-text').value.trim();if(!title||!text)return alert('Заполни название и текст.');data.templates.push({id:'u-'+Date.now(),title,text});persist();templates();});
    const list=main.querySelector('#list');
    data.templates.forEach(t=>{const el=document.createElement('article');el.className='item';el.innerHTML='<strong>'+esc(t.title)+'</strong><p class="muted">'+esc(t.text)+'</p><div class="buttons"><button class="action edit" type="button">Изменить</button><button class="action danger delete" type="button">Удалить</button></div>';el.querySelector('.edit').addEventListener('click',()=>{const title=prompt('Название:',t.title);if(title===null)return;const text=prompt('Текст:',t.text);if(text===null)return;if(!title.trim()||!text.trim())return alert('Поля не должны быть пустыми.');t.title=title.trim();t.text=text.trim();persist();templates();});el.querySelector('.delete').addEventListener('click',()=>{if(!confirm('Удалить шаблон?'))return;data.templates=data.templates.filter(x=>x.id!==t.id);persist();templates();});list.appendChild(el);});
  }
  function backup(){
    main.innerHTML='<div class="intro"><b>Перенос шаблонов</b><span class="muted">Экспортируй свои ответы в файл, чтобы перенести их на другое устройство.</span></div><div class="buttons"><button id="export" class="action primary" type="button">Экспорт JSON</button><button id="import" class="action" type="button">Импорт JSON</button></div><input id="file" type="file" accept=".json,application/json" hidden><p class="muted">Импорт заменит текущий список. Сначала сохрани резервную копию экспортом.</p>';
    main.querySelector('#export').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({templates:data.templates},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='kurgan-rp-templates.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);});
    const file=main.querySelector('#file');main.querySelector('#import').addEventListener('click',()=>file.click());
    file.addEventListener('change',async()=>{const f=file.files&&file.files[0];if(!f)return;try{const obj=JSON.parse(await f.text());if(!obj||!Array.isArray(obj.templates)||obj.templates.length>500||!obj.templates.every(t=>t&&typeof t.title==='string'&&typeof t.text==='string'&&t.title.length<=80&&t.text.length<=10000))throw new Error('Неверный формат файла.');if(!confirm('Заменить текущие шаблоны импортированными?'))return;data.templates=obj.templates.map((t,i)=>({id:'import-'+Date.now()+'-'+i,title:t.title,text:t.text}));persist();alert('Импорт завершён.');backup();}catch(e){alert('Ошибка импорта: '+e.message);}finally{file.value='';}});
  }
  function render(){panel.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===active));({home,answers,rules,leaders,templates,backup}[active]||home)();}
  launcher.addEventListener('click',()=>{panel.classList.toggle('open');if(panel.classList.contains('open'))render();});
  panel.querySelector('#close').addEventListener('click',()=>panel.classList.remove('open'));
  panel.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>{active=b.dataset.tab;render();}));
  console.info('[Kurgan RP Admin Helper] v0.2.0 loaded');
})();
