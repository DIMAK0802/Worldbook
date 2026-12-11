const { test, expect } = require('@playwright/test');

const stories = {
  'worldbook-maps--atlas': '.wb-map-canvas',
  'worldbook-maps--empty': '.wb-map-empty',
  'worldbook-paneldesign--collection': '.panel-signature-gallery',
  'worldbook-paneldesign--editor': '.panel-design-editor',
  'worldbook-relationatlas--atlas': '.atlas-card',
  'worldbook-choicefield--sorting': '.choice-trigger',
  'worldbook-choicefield--long-options': '.choice-trigger',
  'worldbook-choicefield--empty': '.choice-trigger',
  'worldbook-referencefield--suggestions': '.reference-field input',
  'worldbook-referencefield--linked': '.reference-field .project-inline-link',
  'worldbook-pagetabs--open-pages': '.work-tab',
  'worldbook-pagetabs--crowded': '.work-tab',
  'worldbook-projectnavigation--expanded': '.project-navigation',
  'worldbook-projectnavigation--compact': '.project-navigation.compact',
  'worldbook-richeditor--editable': '.tiptap',
  'worldbook-richeditor--read-only': '.tiptap',
  'worldbook-themeeditor--project-appearance': '.theme-editor',
};

async function openStory(page, id) {
  await page.goto(`/iframe.html?id=${id}&viewMode=story`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator(stories[id]).first()).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('.sb-errordisplay')).toBeHidden();
}
const shot = (page, info, label) => page.screenshot({ path: info.outputPath(label + '.png'), animations: 'disabled' });
const observeErrors = page => { const errors = []; page.on('pageerror', error => errors.push(error.message)); return errors; };

test('catalog: index, all real components, and artwork', async ({ browser, request }, info) => {
  const response = await request.get('/index.json');
  expect(response.ok()).toBe(true);
  const index = await response.json();
  expect(Object.keys(index.entries).filter(id => index.entries[id].type === 'story').sort()).toEqual(Object.keys(stories).sort());
  expect(Object.values(index.entries).filter(entry => entry.type === 'docs')).toHaveLength(9);
  const art = await request.get('/theme-art/forest.webp'); expect(art.ok()).toBe(true); expect(art.headers()['content-type']).toContain('image/webp');
  for (const id of Object.keys(stories)) {
    await test.step(id, async () => {
      const context = await browser.newContext({ baseURL: 'http://127.0.0.1:6006', viewport: { width: 1280, height: 850 }, reducedMotion: 'reduce' });
      try {
        const page = await context.newPage();
        const errors = observeErrors(page);
    await openStory(page, id);
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(23, 25, 30)');
    if (id.endsWith('--long-options')) {
      await page.getByRole('button', { name: 'Роль персонажа' }).click();
      await expect(page.locator('.option-popup')).toBeVisible();
      expect(await page.locator('.option-scroll').evaluate(e => e.scrollHeight > e.clientHeight)).toBe(true);
      await shot(page, info, 'long-options'); await page.keyboard.press('Escape');
    }
    if (id === 'worldbook-choicefield--empty') {
      await page.getByRole('button', { name: 'Сортировка' }).click();
      await expect(page.getByText('Нет вариантов', { exact: true })).toBeVisible();
    }
        expect(errors).toEqual([]);
      } finally {
        await context.close();
      }
    });
  }
});

test('manager, theme switch, keyboard selection and Docs', async ({ page }, info) => {
  const errors = observeErrors(page);
  await page.goto('/?path=/story/worldbook-choicefield--sorting', { waitUntil: 'domcontentloaded' });
  const iframe = page.frameLocator('#storybook-preview-iframe');
  const sort = iframe.getByRole('button', { name: 'Сортировка' });
  await expect(sort).toBeVisible();
  await expect(page.getByText('Worldbook — UI', { exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: /Accessibility/ })).toBeVisible();
  await expect(page.getByText('label', { exact: true }).first()).toBeVisible({ timeout: 60000 });
  await expect(iframe.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(iframe.locator('body')).toHaveCSS('background-color', 'rgb(23, 25, 30)');
  await sort.click(); await expect(iframe.locator('.option-popup input')).toBeFocused();
  await expect(iframe.locator('.option-popup')).toHaveCSS('background-color', 'rgb(34, 38, 46)');
  await shot(page, info, 'manager-dark');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  await expect(sort).toContainText('Я—А'); await expect(sort).toBeFocused();
  await sort.click(); await page.keyboard.press('Tab'); await expect(iframe.locator('.option-popup')).toHaveCount(0);
  await expect(iframe.getByRole('button', { name: 'Следующее действие' })).toBeFocused();

  const theme = page.getByRole('button', { name: /Тёмная|Тема Worldbook/ });
  await theme.click(); await page.getByText('Светлая', { exact: true }).click();
  await expect(iframe.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(iframe.locator('body')).toHaveCSS('background-color', 'rgb(241, 240, 237)');
  await sort.click(); await expect(iframe.locator('.option-popup')).toHaveCSS('background-color', 'rgb(250, 248, 245)');
  await shot(page, info, 'manager-light'); await page.keyboard.press('Escape');

  // Autogenerated documentation is also dark, independently of the manager.
  await page.goto('/?path=/docs/worldbook-choicefield--docs', { waitUntil: 'domcontentloaded' });
  await expect(iframe.getByRole('heading', { name: 'ChoiceField', exact: true })).toBeVisible();
  await expect(iframe.locator('.sbdocs-wrapper')).toBeVisible();
  await shot(page, info, 'documentation');
  expect(errors).toEqual([]);
});

test('reference, page tabs and project navigation are interactive', async ({ page }, info) => {
  const errors = observeErrors(page);
  await openStory(page, 'worldbook-referencefield--suggestions');
  await page.getByRole('button', { name: 'Выбрать из проекта: Место рождения' }).click();
  await page.getByRole('option', { name: /Северный порт/ }).click();
  await expect(page.getByRole('textbox', { name: 'Место рождения', exact: true })).toHaveValue('Северный порт');
  await expect(page.getByLabel('Связанная запись')).toHaveText('qa-harbor');
  await expect(page.getByRole('link', { name: /Открыть/ })).toBeVisible();
  await shot(page, info, 'reference-linked');

  await openStory(page, 'worldbook-pagetabs--open-pages');
  await page.getByRole('tab', { name: /Бета/ }).click();
  await expect(page.getByLabel('Активная вкладка')).toHaveText('Бета');
  await page.getByRole('button', { name: 'Закрыть Бета' }).click();
  await expect(page.getByRole('tab', { name: /Бета/ })).toHaveCount(0);
  await expect(page.getByLabel('Активная вкладка')).toHaveText('Северный порт');
  await shot(page, info, 'page-tabs');

  await openStory(page, 'worldbook-projectnavigation--expanded');
  await page.getByRole('button', { name: 'Свернуть проводник' }).click();
  await expect(page.locator('.project-navigation')).toHaveClass(/compact/);
  await page.getByRole('button', { name: 'Развернуть проводник' }).click();
  await page.getByRole('button', { name: 'Локации', exact: true }).click();
  await expect(page.getByLabel('Открытый раздел')).toHaveText('locations');
  await expect(page.getByRole('button', { name: 'Северный порт' })).toBeVisible();
  await shot(page, info, 'project-navigation');
  expect(errors).toEqual([]);
});

test('rich editor and project theme use real Worldbook components', async ({ page }, info) => {
  const errors = observeErrors(page);
  await openStory(page, 'worldbook-richeditor--editable');
  await expect(page.locator('.tiptap strong')).toHaveText('Хранитель хроник');
  await page.getByRole('button', { name: 'Markdown', exact: true }).click();
  await page.getByRole('textbox', { name: 'Описание' }).fill('**Новая запись**');
  await expect(page.getByLabel('Markdown документа')).toHaveText('**Новая запись**');
  await page.getByRole('button', { name: 'Визуальный редактор' }).click();
  await expect(page.locator('.tiptap strong')).toHaveText('Новая запись');
  await shot(page, info, 'rich-editor');

  await openStory(page, 'worldbook-themeeditor--project-appearance');
  await page.locator('.theme-preset').filter({ hasText: 'Древний лес' }).click();
  await expect(page.locator('.theme-preset.chosen')).toContainText('Древний лес');
  // Test the URLs from the *rendered CSS*, not merely that theme-art exists on disk.
  // Relative URLs inside custom properties must resolve from the correct CSS output level.
  const artwork = await page.locator('.theme-preset-art').evaluateAll(async elements => {
    const urls = elements.flatMap(element => Array.from(getComputedStyle(element).backgroundImage.matchAll(/url\("?([^"\)]+)"?\)/g), match => match[1]));
    return Promise.all(urls.filter(url => url.includes('theme-art/')).map(async url => {
      const image = new Image(); image.src = url; await image.decode();
      return { path: new URL(image.currentSrc).pathname, width: image.naturalWidth };
    }));
  });
  expect(artwork).toHaveLength(9);
  expect(artwork.every(image => image.path.startsWith('/theme-art/') && image.width > 0)).toBe(true);
  await shot(page, info, 'theme-editor');
  await page.getByRole('button', { name: 'Применить', exact: true }).click();
  await expect(page.locator('.theme-editor')).toHaveCount(0);
  await expect(page.getByLabel('Применённая тема')).toHaveText('Древний лес');
  await page.getByRole('button', { name: 'Открыть оформление' }).click();
  await expect(page.locator('.theme-preset.chosen')).toContainText('Древний лес');
  await page.getByRole('button', { name: 'Отмена', exact: true }).click();
  await expect(page.locator('.theme-editor')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('atlas: typography, actions and card layout in both themes', async ({page},info)=>{
 for(const theme of ['dark','light']){
  await page.goto('/iframe.html?id=worldbook-relationatlas--atlas&viewMode=story&globals=worldbookTheme:'+theme);
  await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
  await expect(page.locator('.atlas-card')).toHaveCount(4);
  const card=page.locator('.atlas-card').filter({hasText:'Ариадна Воронова'});
  await expect(card.locator('.atlas-seal')).toHaveText('2');
  await expect(card.locator('strong')).toHaveCSS('font-family',/Cormorant Garamond/);
  await card.getByRole('button',{name:'Создать связь: Ариадна Воронова'}).click();
  await expect(page.getByLabel('Действие')).toHaveText('Связь от: a');
  await shot(page,info,'atlas-'+theme);
  await card.getByRole('button',{name:'Открыть досье: Ариадна Воронова'}).click();
  await expect(page.getByLabel('Действие')).toHaveText('Досье: a');
 }
});

test('signature cards: actual collection and editor in both themes',async({browser},info)=>{
 for(const theme of ['dark','light']){
  const context=await browser.newContext({baseURL:'http://127.0.0.1:6006',viewport:{width:1280,height:850},reducedMotion:'reduce'});
  try{ let page=await context.newPage();
  await page.goto('/iframe.html?id=worldbook-paneldesign--collection&viewMode=story&globals=worldbookTheme:'+theme);
  await expect(page.locator('.panel-signature-gallery .panel-design-sample')).toHaveCount(3);
  await expect(page.locator('[data-panel-shape="index"]')).toHaveCSS('border-top-right-radius','18px');
  await expect(page.locator('[data-panel-shape="reliquary"]')).toHaveCSS('border-top-right-radius','40px');
  await expect(page.locator('[data-panel-shape="astrolabe"] h3')).toHaveCSS('font-family',/Unbounded Variable/);
  expect(await page.evaluate(async()=>{await document.fonts.load('600 14px "Unbounded Variable"','Небесная механика');return document.fonts.check('600 14px "Unbounded Variable"','Небесная механика')})).toBe(true);
  await shot(page,info,'signature-collection-'+theme);
  await page.close();page=await context.newPage();
  await page.goto('/iframe.html?id=worldbook-paneldesign--editor&viewMode=story&globals=worldbookTheme:'+theme);
  const dialog=page.locator('.panel-design-editor');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('combobox',{name:'Форма карточки'}).click();await dialog.getByRole('option',{name:'Астролябия',exact:true}).click();
  await expect(dialog.locator('.panel-design-sample')).toHaveAttribute('data-panel-shape','astrolabe');
  const hide=dialog.getByLabel('Скрыть заголовок в режиме чтения');
  await hide.scrollIntoViewIfNeeded();await hide.check();await expect(dialog.locator('.panel-design-sample h3')).toHaveCount(0);
  await hide.uncheck();
  await dialog.getByRole('combobox',{name:'Форма карточки'}).scrollIntoViewIfNeeded();
  await shot(page,info,'signature-editor-'+theme);
  await dialog.getByRole('button',{name:'Применить',exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.panel-design-sample')).toHaveAttribute('data-panel-shape','astrolabe');
  }finally{await context.close();}
 }
});

test('maps: image canvas, markers and controls in both themes',async({browser},info)=>{
 for(const theme of ['dark','light']){
  const context=await browser.newContext({baseURL:'http://127.0.0.1:6006',viewport:{width:1280,height:850},reducedMotion:'reduce'});
  try{const page=await context.newPage();await page.goto('/iframe.html?id=worldbook-maps--atlas&viewMode=story&globals=worldbookTheme:'+theme);
   await expect(page.locator('.wb-map-image')).toBeVisible();await expect.poll(()=>page.locator('.wb-map-image').evaluate(e=>e.complete&&e.naturalWidth===1200)).toBe(true);
   await expect(page.locator('.wb-map-marker.pin')).toHaveCount(2);await expect(page.locator('path.wb-map-vector')).toHaveCount(2);
   await expect(page.locator('.wb-map-compass')).toBeVisible();await expect(page.locator('.wb-map-legend')).toBeVisible();
   const initial=(await page.locator('.wb-map-image').boundingBox()).width;await page.getByRole('button',{name:'Увеличить карту'}).click();await expect.poll(async()=>(await page.locator('.wb-map-image').boundingBox()).width).toBeGreaterThan(initial);
   await page.getByRole('button',{name:'Показать карту целиком'}).click();
   await shot(page,info,'atlas-story-'+theme);
   await page.locator('.wb-map-feature-list button').filter({hasText:'Северный порт'}).click();await expect(page.getByLabel('Название элемента')).toHaveValue('Северный порт');await expect(page.getByRole('button',{name:'Открыть связанную запись'})).toBeVisible();
  }finally{await context.close()}
 }
});
