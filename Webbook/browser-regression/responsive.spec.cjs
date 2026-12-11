const {test,expect}=require('@playwright/test');

const name='QA World — Очень длинное название мира для тестирования верхней панели';
const fixture=`<worldbook version="1" name="${name}"><folder>QA Folder</folder><characters>
<character id="a"><name>Alpha</name><role>Hero</role><appearance>Long hair</appearance></character>
<character id="b"><name>Beta</name><role>Friend</role><dossier layout="standard" unified="1"><page name="Test"><panel name="Links" type="links"><link target="a" kind="friend" typeExplicit="1" direction="both">Friends</link></panel></page></dossier></character>
</characters></worldbook>`;

async function openProject(page,theme='dark'){
 await page.addInitScript(({fixture,name,theme})=>{
  localStorage.setItem('worldbook-theme',theme);
  let xml=fixture,rev=0;
  window.__TAURI__={core:{invoke:async(cmd,args)=>{
   if(cmd==='list_projects')return [{id:'fixture.worldbook',name,count:2}];
   if(cmd==='open_project')return {xml,revision:String(rev)};
   if(cmd==='save_project'){xml=args.xml;return String(++rev)}
   throw Error(cmd);
  }}};
 },{fixture,name,theme});
 await page.goto('/');
 await page.getByRole('button',{name:/QA World/}).click();
 await expect(page.getByRole('heading',{name:'Alpha',exact:true})).toBeVisible();
}

const projectNavigation=page=>page.getByRole('navigation',{name:'Проводник проекта'});
const screenshot=(page,info,label)=>page.screenshot({path:info.outputPath(label+'.png'),animations:'disabled'});
const canvasHeight=page=>page.locator('.flow-canvas .react-flow').evaluate(e=>e.clientHeight);
const cardCentersReachable=page=>page.locator('.flow-person').evaluateAll(cards=>cards.length===2&&cards.every(card=>{
 const r=card.getBoundingClientRect();return card.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
}));
const centerReachable=locator=>locator.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))});
const graphZoom=page=>page.locator('.react-flow__viewport').evaluate(e=>Math.round(new DOMMatrixReadOnly(getComputedStyle(e).transform).a*100));

for(const theme of ['dark','light']){
 test(`${theme}: toolbar and popup keyboard navigation at 860 × 560`,async({page},info)=>{
  await page.setViewportSize({width:860,height:560});await openProject(page,theme);
  await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
  const toolbar=await page.locator('.topbar').evaluate(e=>({overflow:e.scrollWidth>e.clientWidth,clipped:[...e.querySelectorAll('button')].filter(b=>b.scrollWidth>b.clientWidth+2).map(b=>b.textContent)}));
  expect(toolbar).toEqual({overflow:false,clipped:[]});
  const sort=page.getByRole('button',{name:'Сортировка',exact:true}),popup=page.locator('.option-popup'),search=popup.locator('input');
  await sort.click();await expect(search).toBeFocused();await expect(sort).toHaveAttribute('aria-haspopup','dialog');
  await screenshot(page,info,'sorting-popup');
  await page.keyboard.press('Tab');await expect(popup).toHaveCount(0);await expect(page.locator('button[title="Только избранные"]')).toBeFocused();
  await sort.click();await expect(search).toBeFocused();await page.keyboard.press('Shift+Tab');await expect(popup).toHaveCount(0);await expect(page.getByRole('button',{name:'+ Папка',exact:true})).toBeFocused();
  await sort.click();await page.keyboard.press('Escape');await expect(popup).toHaveCount(0);await expect(sort).toBeFocused();
  await sort.click();await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');await expect(sort).toContainText('Я—А');await expect(sort).toBeFocused();
  // Theme switching must preserve access to the same controls.
  await page.locator('button[title="Сменить тему"]').click();await expect(page.locator('html')).toHaveAttribute('data-theme',theme==='dark'?'light':'dark');
  await sort.click();await expect(search).toBeFocused();await page.keyboard.press('Escape');await expect(popup).toHaveCount(0);
  // The same popup is also used inside modal dialogs and editable dossier fields.
  await page.locator('.personrow').filter({hasText:'Alpha'}).locator('.personmore').click();
  await page.getByRole('button',{name:'Переместить в папку'}).click();
  const dialog=page.locator('[data-worldbook-dialog]'),dialogTrigger=dialog.locator('.choice-trigger');
  await dialogTrigger.click();await expect(search).toBeFocused();await page.keyboard.press('Escape');await expect(popup).toHaveCount(0);await expect(dialog).toBeVisible();await expect(dialogTrigger).toBeFocused();
  await dialogTrigger.click();await page.keyboard.press('Tab');await expect(popup).toHaveCount(0);await expect(dialog.getByRole('button',{name:'Отмена'})).toBeFocused();await dialog.getByRole('button',{name:'Отмена'}).click();
  await page.getByRole('button',{name:'Редактировать',exact:true}).click();await page.getByRole('button',{name:'Внешность',exact:true}).click();
  const appearance=page.getByRole('button',{name:'Готовые варианты: Телосложение'});await appearance.click();await expect(search).toBeFocused();await search.fill('Атлетическое');await page.keyboard.press('Enter');await expect(appearance.locator('..').locator('input')).toHaveValue('Атлетическое');await expect(appearance).toBeFocused();
 });

 test(`${theme}: graph canvas, overview and controls remain usable at both window sizes`,async({page},info)=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await openProject(page,theme);
  await projectNavigation(page).getByRole('button',{name:'Отношения',exact:true}).click();
  await expect(page.locator('.flow-person')).toHaveCount(2,{timeout:15000});await expect(page.locator('.graph-minimap-dock .react-flow__minimap')).toBeVisible();
  await expect.poll(()=>cardCentersReachable(page)).toBe(true);
  const dimensions=await page.locator('.flow-canvas').evaluate(canvas=>{
   const dock=document.querySelector('.graph-minimap-dock'),a=canvas.getBoundingClientRect(),b=dock.getBoundingClientRect();
   return {overlap:Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)),icons:[...dock.querySelectorAll('.react-flow__controls-button svg')].map(s=>{const r=s.getBoundingClientRect();return [r.width,r.height]})};
  });
  expect(dimensions.overlap).toBe(0);expect(dimensions.icons).toHaveLength(3);for(const [w,h] of dimensions.icons){expect(w).toBeGreaterThanOrEqual(12);expect(h).toBeGreaterThanOrEqual(12)}
  const zoomBefore=await graphZoom(page);
  await page.locator('.graph-minimap-dock .react-flow__minimap-svg').hover();await page.mouse.wheel(0,-120);
  await expect.poll(()=>graphZoom(page)).not.toBe(zoomBefore);
  await page.locator('.react-flow__controls-button[title="Fit View"]').click();await expect.poll(()=>cardCentersReachable(page)).toBe(true);
  await screenshot(page,info,'graph-wide');
  await page.setViewportSize({width:860,height:560});
  await expect.poll(()=>canvasHeight(page)).toBeGreaterThanOrEqual(195);
  await expect.poll(()=>cardCentersReachable(page)).toBe(true);
  await expect.poll(async()=>Number.parseInt(await page.locator('.graph-toolbar button').filter({hasText:/^\d+%$/}).innerText(),10)===await graphZoom(page)).toBe(true);
  await expect(page.locator('.react-flow__controls-button[title="Fit View"]')).toBeInViewport();
  await screenshot(page,info,'graph-minimum');
  const legend=page.locator('.graph-legend');await legend.scrollIntoViewIfNeeded();await expect(legend.getByText('Типы отношений')).toBeVisible();
  await page.getByRole('button',{name:'Легенда',exact:true}).click();await expect(legend).toHaveCount(0);expect(await canvasHeight(page)).toBeGreaterThanOrEqual(195);
  // Test opening the graph directly in the minimum-size window too.
  await page.reload();await page.getByRole('button',{name:/QA World/}).click();await projectNavigation(page).getByRole('button',{name:'Отношения',exact:true}).click();await expect(page.locator('.flow-person')).toHaveCount(2,{timeout:15000});await expect.poll(()=>canvasHeight(page)).toBeGreaterThanOrEqual(195);await expect.poll(()=>cardCentersReachable(page)).toBe(true);
  expect(errors).toEqual([]);
 });

 test(`${theme}: calendar days and conversion are reachable at minimum size`,async({page},info)=>{
  await page.setViewportSize({width:860,height:560});await openProject(page,theme);
  await projectNavigation(page).getByRole('button',{name:'Календари',exact:true}).click();
  const month=page.locator('.wm-calendar'),days=month.locator('.wm-day:not(.blank)');
  await expect(days).toHaveCount(31);
  await expect.poll(()=>month.evaluate(e=>e.clientHeight)).toBeGreaterThan(350);
  await expect.poll(()=>month.evaluate(e=>e.clientWidth)).toBeGreaterThanOrEqual(332);
  const rows=await page.locator('.wm-calendar-content').evaluate(e=>{const main=e.querySelector('.wm-main'),rules=e.querySelector('.wm-inspector'),convert=main.querySelector('.wm-card'),month=main.querySelector('.wm-calendar');return {monthBeforeConvert:month.getBoundingClientRect().bottom<=convert.getBoundingClientRect().top,convertBeforeRules:convert.getBoundingClientRect().bottom<=rules.getBoundingClientRect().top}});
  expect(rows).toEqual({monthBeforeConvert:true,convertBeforeRules:true});
  await expect(days.first()).toBeInViewport();expect(await centerReachable(days.first())).toBe(true);await screenshot(page,info,'calendar-minimum');
  await days.last().scrollIntoViewIfNeeded();await expect(days.last()).toBeInViewport();expect(await centerReachable(days.last())).toBe(true);
  const convert=page.locator('.wm-calendar-content .wm-main .wm-card');await convert.scrollIntoViewIfNeeded();
  await expect(convert.getByText('2026-01-01',{exact:true})).toBeInViewport();
  expect(await convert.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(2);
  await page.getByRole('button',{name:'Следующий месяц'}).click();await expect(page.getByLabel('Месяц календаря')).toHaveValue('2');await expect(days).toHaveCount(28);
  const rules=page.getByRole('heading',{name:'Правила календаря'});await rules.scrollIntoViewIfNeeded();await expect(rules).toBeInViewport();
  await page.setViewportSize({width:1280,height:850});await expect.poll(()=>month.evaluate(e=>e.clientHeight)).toBeGreaterThan(350);
  await month.scrollIntoViewIfNeeded();await screenshot(page,info,'calendar-wide');
 });
}

for(const theme of ['dark','light']){
 test(`${theme}: atlas card actions and contextual inspector`,async({page},info)=>{
  await openProject(page,theme);
  await projectNavigation(page).getByRole('button',{name:'Отношения',exact:true}).click();
  const alpha=page.locator('.atlas-card').filter({hasText:'Alpha'}),beta=page.locator('.atlas-card').filter({hasText:'Beta'});
  await expect(alpha).toBeVisible();await expect(beta).toBeVisible();
  await expect(alpha.locator('.atlas-seal')).toHaveText('1');
  await expect(alpha.locator('strong')).toHaveCSS('font-family',/Cormorant Garamond/);
  await alpha.locator('strong').click();
  const inspector=page.locator('.graph-card-inspector');
  await expect(inspector).toContainText('Alpha');
  await expect(inspector.getByRole('button',{name:'Досье',exact:true})).toBeVisible();
  await screenshot(page,info,'atlas-selected');
  await alpha.getByRole('button',{name:'Создать связь: Alpha'}).click();
  await expect(page.locator('.graph-inspector h3')).toHaveText('Новая связь');
  await beta.locator('strong').click();
  await expect(page.getByRole('button',{name:'Создать связь',exact:true})).toBeEnabled();
  await page.getByRole('button',{name:'Создать связь',exact:true}).click();
  await expect(page.locator('.graph-inspector h3')).toHaveText('Редактирование связи');
  await expect(alpha.locator('.atlas-seal')).toHaveText('2');
  await page.getByRole('button',{name:'Готово',exact:true}).click();
  await alpha.getByRole('button',{name:'Открыть досье: Alpha'}).click();
  await expect(page.getByRole('heading',{name:'Alpha',exact:true})).toBeVisible();
 });
}

for(const theme of ['dark','light']){
 test(`${theme}: signature dossier cards preserve content and styling`,async({page},info)=>{
  await openProject(page,theme);
  const card=page.locator('.read-panel').first(),trigger=card.locator('.panel-design-trigger');
  await expect(card).toBeVisible();
  for(const [label,shape,font] of [['Архивный индекс','index','Lora Variable'],['Реликварий','reliquary','Cormorant Garamond'],['Астролябия','astrolabe','Unbounded Variable']]){
   await trigger.click();const dialog=page.locator('.panel-design-editor');await expect(dialog).toBeVisible();
   await dialog.getByRole('combobox',{name:'Форма карточки'}).click();await dialog.getByRole('option',{name:label,exact:true}).click();
   await expect(dialog.locator('.panel-design-sample')).toHaveAttribute('data-panel-shape',shape);
   await dialog.getByRole('button',{name:'Применить',exact:true}).click();
   await expect(card).toHaveAttribute('data-panel-shape',shape);
   await expect(card.locator('h3')).toHaveCSS('font-family',new RegExp(font));
  }
  await screenshot(page,info,'signature-dossier');
  await page.getByRole('button',{name:'Редактировать',exact:true}).click();
  const edit=page.locator('.panel[data-panel-shape=astrolabe]');
  await expect(edit).toBeVisible();await expect(edit.locator('.panelhead h3')).toHaveCSS('font-family',/Unbounded Variable/);
  await screenshot(page,info,'signature-dossier-edit');
 });
}

for(const theme of ['dark','light']){
 test(`${theme}: project card collection applies globally and respects local overrides`,async({page},info)=>{
  await openProject(page,theme);
  const card=page.locator('.read-panel').first();
  for(const [label,shape,radius,font] of [['Архивный индекс','index','18px','Lora Variable'],['Реликварий','reliquary','40px','Cormorant Garamond'],['Астролябия','astrolabe','36px','Unbounded Variable']]){
   await page.locator('.project-theme-trigger').click();
   const dialog=page.locator('.theme-editor');await dialog.locator('.theme-settings-tabs button').filter({hasText:'Карточки'}).click();
   await expect(dialog.locator('.theme-card-options button')).toHaveCount(12);await expect(dialog.locator('.theme-card-options .theme-mini-card')).toHaveCount(12);await expect(dialog.getByText('Авторская коллекция',{exact:true})).toHaveCount(0);
   await dialog.getByRole('button',{name:label,exact:true}).click();
   await expect(dialog.locator('.theme-preview-card').first()).toHaveAttribute('data-panel-shape',shape);
   await expect(dialog.locator('.theme-preview-card').first()).toHaveCSS('border-top-right-radius',radius);
   if(shape==='astrolabe')await screenshot(page,info,'project-signatures-menu');
   await dialog.getByRole('button',{name:'Применить',exact:true}).click();
   await expect(page.locator('html')).toHaveAttribute('data-project-appearance',shape);
   await expect(card).toHaveAttribute('data-panel-shape',shape);
   await expect(card).toHaveCSS('border-top-right-radius',radius);
   await expect(card.locator('h3')).toHaveCSS('font-family',new RegExp(font));
   expect(await card.getAttribute('data-panel-design')).toBeNull();
  }
  await screenshot(page,info,'project-signatures-applied');
  // Local override keeps its own shape while other cards continue to inherit the project.
  await card.locator('.panel-design-trigger').click();
  await page.locator('.panel-design-editor').getByRole('combobox',{name:'Форма карточки'}).click();await page.locator('.panel-design-editor').getByRole('option',{name:'Архивный индекс',exact:true}).click();
  await page.locator('.panel-design-editor').getByRole('button',{name:'Применить',exact:true}).click();
  await expect(card).toHaveAttribute('data-panel-shape','index');
  await expect(card).toHaveAttribute('data-panel-design','true');
  await card.locator('.panel-design-trigger').click();
  await page.locator('.panel-design-editor').getByRole('button',{name:'Вернуть стиль темы',exact:true}).click();
  await expect(card).toHaveAttribute('data-panel-shape','astrolabe');
  expect(await card.getAttribute('data-panel-design')).toBeNull();
 });
}
