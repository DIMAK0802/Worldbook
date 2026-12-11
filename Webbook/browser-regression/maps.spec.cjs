const {test,expect}=require('@playwright/test');
const path=require('node:path');
test.use({actionTimeout:12000});
const fixture='<worldbook version="1" name="QA Atlas"><characters><character id="alpha"><name>Alpha</name><role>Explorer</role></character></characters></worldbook>';
const fixtureImage=path.resolve(__dirname,'../stories/fixtures/atlas-map.png');
async function open(page,theme){
 await page.addInitScript(({fixture,theme})=>{localStorage.setItem('worldbook-theme',theme);let xml=localStorage.getItem('qa-atlas-saved')||fixture;let rev=0;window.__TAURI__={core:{invoke:async(cmd,args)=>{if(cmd==='list_projects')return [{id:'fixture.worldbook',name:'QA Atlas',count:1}];if(cmd==='open_project')return {xml,revision:String(rev)};if(cmd==='save_project'){xml=args.xml;localStorage.setItem('qa-atlas-saved',xml);return String(++rev)}throw Error(cmd)}}}},{fixture,theme});
 await page.goto('/');await page.getByRole('button',{name:/QA Atlas/}).click();await expect(page.getByRole('heading',{name:'Alpha',exact:true})).toBeVisible();
 await page.getByRole('navigation',{name:'Проводник проекта'}).getByRole('button',{name:'Карты',exact:true}).click();
}
const tool=(page,name)=>page.locator('.wb-map-tools').getByRole('button',{name,exact:true});
async function clickPoint(page,x,y){const box=await page.locator('.wb-map-image').boundingBox();if(!box)throw Error('No map image');await page.mouse.click(box.x+box.width*x,box.y+box.height*y)}
async function choose(page,label,name){const button=page.getByRole('button',{name:label,exact:true}).and(page.locator('.choice-trigger'));await button.scrollIntoViewIfNeeded();await button.click();await page.getByRole('option',{name}).click()}
async function dragShape(page,a,b){const box=await page.locator(".wb-map-image").boundingBox();await page.mouse.move(box.x+box.width*a[0],box.y+box.height*a[1]);await page.mouse.down();await page.mouse.move(box.x+box.width*b[0],box.y+box.height*b[1],{steps:8});await expect(page.locator("path.wb-map-live-draft")).toBeVisible();await page.mouse.up();await expect(page.locator("path.wb-map-live-draft")).toHaveCount(0)}
const shot=(page,info,label)=>page.screenshot({path:info.outputPath(label+'.png'),animations:'disabled'});
for(const theme of ['dark','light']){
 test(`${theme}: atlas imports, draws, links, measures, layers and saves`,async({page},info)=>{
  test.setTimeout(90000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await open(page,theme);
  await expect(page.locator('.wb-map-empty')).toBeVisible({timeout:15000});await page.getByRole('button',{name:'Создать первую карту'}).click();
  await expect(page.locator('.wb-map-canvas')).toBeVisible();
  await page.getByLabel('Название карты').fill('Архипелаг');
  await page.getByLabel('Загрузить изображение карты').setInputFiles(fixtureImage);
  await expect(page.locator('.wb-map-image')).toBeVisible({timeout:15000});
  await expect.poll(()=>page.locator('.wb-map-image').evaluate(e=>e.complete&&e.naturalWidth===1200)).toBe(true);
  await page.getByRole('button',{name:'Показать карту целиком'}).click();
  await tool(page,'Метка').click();await clickPoint(page,.22,.24);
  await expect(page.locator('.wb-map-marker.pin')).toHaveCount(1);
  await page.getByLabel('Название элемента').fill('Северный порт');
  await page.getByLabel('Заметка',{exact:true}).fill('Дом исследователя');
  await choose(page,'Связанная запись',/Alpha/);
  await expect(page.getByRole('button',{name:'Открыть связанную запись'})).toBeVisible();
  await page.getByLabel('Загрузить значок').setInputFiles(fixtureImage);await expect(page.locator('.wb-map-marker.pin img')).toBeVisible();
  await page.getByLabel('Название в легенде').fill('Порты мира');await expect(page.locator('.wb-map-legend')).toContainText('Порты мира');
  await page.getByRole('checkbox',{name:'Показывать подпись'}).uncheck();await expect(page.locator('.wb-map-marker.pin .wb-map-label')).toHaveCount(0);
  await page.getByRole('checkbox',{name:'Показывать подпись'}).check();await expect(page.locator('.wb-map-marker.pin .wb-map-label')).toHaveText('Северный порт');
  const size=page.getByRole('slider',{name:/Размер значка/});await size.focus();await size.press('End');await expect(page.locator('.wb-map-marker.pin')).toHaveCSS('width','64px');
  const marker=page.locator('.leaflet-marker-icon').filter({has:page.locator('.wb-map-marker.pin')}).first(),before=await marker.boundingBox();
  await page.mouse.move(before.x+before.width/2,before.y+before.height/2);await page.mouse.down();await page.mouse.move(before.x+before.width/2+28,before.y+before.height/2+24,{steps:5});await page.mouse.up();
  await expect.poll(async()=>{const b=await marker.boundingBox();return Math.abs(b.x-before.x)>15}).toBe(true);

  await tool(page,'Заметка').click();await clickPoint(page,.43,.32);await expect(page.locator('.wb-map-marker.note')).toHaveCount(1);
  await tool(page,'Подпись').click();await clickPoint(page,.55,.22);await expect(page.locator('.wb-map-marker.label')).toHaveCount(1);
  await tool(page,'Прямоугольник').click();await dragShape(page,[.68,.18],[.87,.35]);
  await expect(page.locator('path.wb-map-vector')).toHaveCount(1);
  await tool(page,'Эллипс').click();await dragShape(page,[.12,.55],[.32,.74]);await expect(page.locator('path.wb-map-vector')).toHaveCount(2);
  await tool(page,'Многоугольник').click();await clickPoint(page,.55,.55);await clickPoint(page,.68,.52);await clickPoint(page,.72,.67);await page.getByRole('button',{name:/Завершить/}).click();await expect(page.locator('path.wb-map-vector')).toHaveCount(3);
  await tool(page,'Маршрут').click();await clickPoint(page,.22,.24);await clickPoint(page,.48,.44);await clickPoint(page,.76,.49);await page.getByRole('button',{name:/Завершить/}).click();await expect(page.locator('path.wb-map-vector')).toHaveCount(4);
  await expect(page.locator('.wb-map-distance')).toBeVisible();
  await page.getByRole('button',{name:'Слой',exact:true}).click();await page.getByLabel('Название слоя').fill('Черновик');await page.getByRole('button',{name:'Слой выше'}).click();await expect(page.locator('.wb-map-layer-name').first()).toContainText('Черновик');await page.getByRole('button',{name:'Слой ниже'}).click();
  await tool(page,'Метка').click();await clickPoint(page,.44,.62);await expect(page.locator('.wb-map-marker.pin')).toHaveCount(2);
  await page.getByRole('button',{name:'Скрыть слой: Черновик'}).click();await expect(page.locator('.wb-map-marker.pin')).toHaveCount(1);
  await page.getByRole('button',{name:'Показать слой: Черновик'}).click();await expect(page.locator('.wb-map-marker.pin')).toHaveCount(2);
  await page.getByRole('button',{name:'Заблокировать слой: Черновик'}).click();await tool(page,'Метка').click();await expect(page.locator('.wb-map-status')).toContainText('незаблокированный');
  await page.getByRole('button',{name:'Разблокировать слой: Черновик'}).click();await page.getByRole('button',{name:'Снять выбор элемента'}).click();
  await page.getByLabel('Расстояние на 100 пикселей').fill('50');await page.getByLabel('Единица масштаба').fill('км');
  await page.getByRole('button',{name:'Сетка',exact:true}).click();await expect.poll(()=>page.locator('[class*="wbMapGrid"] path').count()).toBeGreaterThan(0);
  await tool(page,'Линейка').click();await clickPoint(page,.2,.15);await clickPoint(page,.7,.15);
  const measure=page.getByLabel('Измеренное расстояние');await expect(measure).toBeVisible();const distance=Number((await measure.textContent()).replace(/[^\d,.-]/g,'').replace(',','.'));expect(distance).toBeGreaterThan(295);expect(distance).toBeLessThan(305);
  await shot(page,info,'atlas-measure');await page.getByRole('button',{name:'Очистить',exact:true}).click();
  await page.locator('.wb-map-top-actions button.primary').click();await page.getByLabel('Название карты').fill('Детальная карта');
  await choose(page,'Карта',/Архипелаг/);await expect(page.locator('.wb-map-image')).toBeVisible();await expect(page.locator('.wb-map-marker.pin')).toHaveCount(2);
  await shot(page,info,'atlas-full');
  await page.locator('.wb-map-feature-list button').filter({hasText:'Метка'}).last().click();
  await page.getByLabel('Название элемента').fill('Переход');await choose(page,'Связанная запись',/Детальная карта/);
  await page.getByRole('button',{name:'Открыть связанную запись'}).click();await expect(page.getByLabel('Название карты')).toHaveValue('Детальная карта');
  await choose(page,'Карта',/Архипелаг/);await expect(page.locator('.wb-map-image')).toBeVisible();

  // The saved project is a mock of native IPC, not a user project.
  await expect.poll(()=>page.evaluate(()=>{const xml=localStorage.getItem('qa-atlas-saved')||'';return xml.includes('Архипелаг')&&xml.includes('Детальная карта')&&xml.includes('Северный порт')&&xml.includes('worldModules')}),{timeout:15000}).toBe(true);
  await page.reload();await page.getByRole('button',{name:/QA Atlas/}).click();await page.getByRole('navigation',{name:'Проводник проекта'}).getByRole('button',{name:'Карты',exact:true}).click();
  await expect(page.locator('.wb-map-image')).toBeVisible({timeout:15000});await expect(page.locator('.wb-map-marker.pin')).toHaveCount(2);
  await page.locator('.wb-map-feature-list button').filter({hasText:'Северный порт'}).click();await page.getByRole('button',{name:'Открыть связанную запись'}).click();await expect(page.getByRole('heading',{name:'Alpha',exact:true})).toBeVisible();
  expect(errors).toEqual([]);
 });
}

test('atlas remains usable at minimum window size',async({page},info)=>{
 await page.setViewportSize({width:860,height:560});await open(page,'dark');await page.getByRole('button',{name:'Создать первую карту'}).click();
 await page.getByLabel('Загрузить изображение карты').setInputFiles(fixtureImage);await expect(page.locator('.wb-map-image')).toBeVisible({timeout:15000});
 await page.getByRole('button',{name:'Показать карту целиком'}).click();
 await expect.poll(()=>page.locator('.wb-map-canvas').evaluate(e=>e.clientHeight)).toBeGreaterThanOrEqual(240);
 await expect(page.locator('.wb-map-top')).toBeInViewport();
 await shot(page,info,'atlas-minimum');
 await page.getByRole('button',{name:'Показать настройки карты'}).click();await expect(page.locator('.wb-map-inspector')).toHaveCount(0);
 await page.getByRole('button',{name:'Показать настройки карты'}).click();await expect(page.locator('.wb-map-inspector')).toHaveCount(1);
 await page.getByLabel('Название карты').fill('Малая карта');await expect(page.getByLabel('Название карты')).toHaveValue('Малая карта');
});

for(const theme of ['dark','light']) test(`${theme}: atlas precision tools, undo, search, icons and invisible links`,async({page},info)=>{
 test.setTimeout(90000);await open(page,theme);await page.getByRole('button',{name:'Создать первую карту'}).click();
 await page.getByLabel('Загрузить изображение карты').setInputFiles(fixtureImage);await expect(page.locator('.wb-map-image')).toBeVisible({timeout:15000});
 await page.getByRole('button',{name:'Показать карту целиком'}).click();
 // Calibrate using a known segment of 600 image pixels = 120 km.
 await page.getByRole('button',{name:'Калибровать на карте'}).click();await clickPoint(page,.2,.2);await clickPoint(page,.7,.2);
 await expect(page.getByLabel('Калибровочный отрезок')).toBeVisible();
 await page.getByLabel('Известное расстояние').fill('120');await page.getByLabel('Единица калибровки').fill('км');await page.getByRole('button',{name:'Применить масштаб'}).click();
 await expect.poll(async()=>Number(await page.getByLabel('Расстояние на 100 пикселей').inputValue())).toBeGreaterThan(19.7);
 expect(Number(await page.getByLabel('Расстояние на 100 пикселей').inputValue())).toBeLessThan(20.3);
 await tool(page,'Прямоугольник').click();await dragShape(page,[.25,.35],[.42,.55]);
 const rect=page.locator('path.wb-map-vector').first();await expect(rect).toBeVisible();await page.getByLabel('Название элемента').fill('Заповедник');
 await expect(page.locator('.wb-map-distance')).toContainText('км²');
 const before=await rect.getAttribute('d');await page.getByRole('button',{name:'Вершины',exact:true}).click();
 await expect(page.locator('.wb-map-vertex')).toHaveCount(2);const vertex=page.locator('[data-vertex-index="1"]'),v=await vertex.boundingBox();
 await page.mouse.move(v.x+v.width/2,v.y+v.height/2);await page.mouse.down();await page.mouse.move(v.x+v.width/2+45,v.y+v.height/2+25,{steps:6});await page.mouse.up();
 await expect.poll(()=>rect.getAttribute('d')).not.toBe(before);const after=await rect.getAttribute('d');
 await shot(page,info,'atlas-vertex-edit');
 await page.getByRole('button',{name:'Отменить изменение'}).click();await expect.poll(()=>rect.getAttribute('d')).toBe(before);
 await page.getByRole('button',{name:'Повторить изменение'}).click();await expect.poll(()=>rect.getAttribute('d')).toBe(after);
 await tool(page,'Многоугольник').click();await clickPoint(page,.58,.22);await clickPoint(page,.82,.26);await clickPoint(page,.7,.45);await page.getByRole('button',{name:/Завершить/}).click();
 await page.getByRole('button',{name:'Вершины',exact:true}).click();await expect(page.locator('.wb-map-vertex')).toHaveCount(3);await page.locator('.wb-map-midpoint').first().click();await expect(page.locator('.wb-map-vertex')).toHaveCount(4);
 await page.locator('[data-vertex-index="1"]').click({button:'right'});await expect(page.locator('.wb-map-vertex')).toHaveCount(3);
 await page.getByRole('button',{name:'Готово',exact:true}).click();
 await page.getByLabel('Название элемента').fill('Скрытый проход');
 await choose(page,'Связанная запись',/Alpha/);await page.getByRole('checkbox',{name:'Невидимая интерактивная область'}).check();
 await page.getByRole('button',{name:'Снять выбор элемента'}).click();const hot=page.locator('path.wb-map-vector').filter({hasNot:page.locator('.unused')}).last();
 await expect(hot).toHaveAttribute('stroke-opacity','0');await clickPoint(page,.70,.32);await expect(page.getByLabel('Название элемента')).toHaveValue('Скрытый проход');await expect(hot).toHaveAttribute('stroke-opacity','1');
 await tool(page,'Метка').click();await clickPoint(page,.17,.60);await page.getByLabel('Название элемента').fill('Реликвия');
 await page.locator('.wb-map-icon-picker summary').click();await page.getByLabel('Поиск значка').fill('Кристалл');await page.getByRole('button',{name:'Значок: Кристалл'}).click();await expect(page.locator('.wb-map-marker.pin .wb-map-symbol')).toHaveText('◇');
 await page.getByRole('checkbox',{name:'Текст без плашки'}).check();await expect(page.locator('.wb-map-marker.pin')).toHaveClass(/plain-label/);
 await page.locator('.wb-map-feature-search input').fill('Реликвия');await expect(page.locator('.wb-map-feature-list button')).toHaveCount(1);await page.locator('.wb-map-feature-list button').first().click();await expect(page.getByLabel('Название элемента')).toHaveValue('Реликвия');
 await page.getByRole('button',{name:'Копия',exact:true}).click();await expect(page.locator('.wb-map-marker.pin')).toHaveCount(2);await page.getByRole('button',{name:'Отменить изменение'}).click();await expect(page.locator('.wb-map-marker.pin')).toHaveCount(1);
 await page.getByRole('button',{name:'Показать карту целиком'}).click();await shot(page,info,'atlas-precision-tools');
 await clickPoint(page,.70,.32);await clickPoint(page,.70,.32);await expect(page.getByRole('heading',{name:'Alpha',exact:true})).toBeVisible();
});

for(const theme of ['dark','light']) test(`${theme}: Paint style shape creation`,async({page},info)=>{
 test.setTimeout(90000);await open(page,theme);await page.getByRole('button',{name:'Создать первую карту'}).click();await page.getByLabel('Загрузить изображение карты').setInputFiles(fixtureImage);await expect(page.locator('.wb-map-image')).toBeVisible();await page.getByRole('button',{name:'Показать карту целиком'}).click();
 const pending=page.locator('path.wb-map-live-draft'),saved=page.locator('path.wb-map-vector');const box=await page.locator('.wb-map-image').boundingBox();const move=(x,y)=>page.mouse.move(box.x+box.width*x,box.y+box.height*y,{steps:5});
 await tool(page,'Прямоугольник').click();await move(.35,.4);await page.mouse.down();await move(.65,.6);await expect(pending).toBeVisible();const first=await pending.getAttribute('d');await expect(saved).toHaveCount(0);await move(.2,.2);await expect.poll(()=>pending.getAttribute('d')).not.toBe(first);await page.keyboard.down('Shift');await expect.poll(async()=>{const r=await pending.boundingBox();return Math.abs(r.width-r.height)}).toBeLessThan(2);await shot(page,info,'paint-live-square');await page.mouse.up();await page.keyboard.up('Shift');await expect(saved).toHaveCount(1);await expect(pending).toHaveCount(0);await expect(page.getByLabel('Название элемента')).toBeVisible();
 await tool(page,'Эллипс').click();await move(.65,.4);await page.mouse.down();await move(.8,.65);await expect(pending).toBeVisible();await page.keyboard.down('Shift');await expect.poll(async()=>{const r=await pending.boundingBox();return Math.abs(r.width-r.height)}).toBeLessThan(2);await shot(page,info,'paint-live-circle');await page.mouse.up();await page.keyboard.up('Shift');await expect(saved).toHaveCount(2);
 await tool(page,'Прямоугольник').click();await move(.2,.6);await page.mouse.down();await move(.4,.8);await expect(pending).toBeVisible();await page.keyboard.press('Escape');await page.mouse.up();await expect(pending).toHaveCount(0);await expect(saved).toHaveCount(2);
 await tool(page,'Эллипс').click();await clickPoint(page,.5,.6);await expect(saved).toHaveCount(2);await tool(page,'Многоугольник').click();await clickPoint(page,.55,.7);await move(.75,.8);await expect(page.locator('path.wb-map-segment-preview')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('path.wb-map-segment-preview')).toHaveCount(0);await expect(saved).toHaveCount(2);
});