const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true });
  const rows = [];
  async function page(width, theme) {
    const p = await browser.newPage({ viewport: { width, height: 850 } });
    await p.route('**/*', async route => {
      let file = new URL(route.request().url()).pathname;
      file = file === '/' ? 'index.html' : file.slice(1);
      try { await route.fulfill({ status: 200, contentType: file.endsWith('.css') ? 'text/css' : file.endsWith('.js') ? 'text/javascript' : 'text/html', body: fs.readFileSync(path.join(process.cwd(), file)) }); } catch { await route.abort(); }
    });
    await p.goto('http://atlas.test/');
    if (theme === 'dark') await p.locator('#theme-toggle').click();
    return p;
  }
  function check(component, variant, state, theme, width, expectation, value) {
    rows.push([component, variant, state, theme, width, expectation, value ? 'соответствует' : 'не соответствует', value ? 'OK' : 'FAIL', 'tests/verification.cjs']);
  }
  for (const theme of ['light', 'dark']) {
    for (const width of [320, 375, 768, 1024, 1440, 1920]) {
      const p = await page(width, theme);
      check('layout','все компоненты','overflow',theme,width,'Ширина страницы не превышает viewport',await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await p.screenshot({path:`reports/screenshots/after/${width}-${theme}.png`,fullPage:true});
      await p.close();
    }
    const p = await page(375,theme);
    await p.keyboard.press('Tab');
    for (const variant of ['primary','secondary','ghost','danger']) {
      const b = p.locator(`#buttons .ui-button--${variant}`).first();
      check('button',variant,'default',theme,375,'Вариант виден и имеет высоту',await b.isVisible() && (await b.boundingBox()).height > 30);
      await b.focus(); check('button',variant,'focus-visible',theme,375,'Клавиатурный фокус имеет outline',await b.evaluate(e=>getComputedStyle(e).outlineStyle !== 'none'));
    }
    const disabled = p.locator('#buttons button:disabled');
    check('button','primary','disabled',theme,375,'Нативная кнопка недоступна',await disabled.isDisabled());
    const email=p.locator('#user-email');
    check('field','email','untouched',theme,375,'До взаимодействия aria-invalid отсутствует',await email.getAttribute('aria-invalid')===null);
    await email.focus(); await email.blur();
    check('field','email','invalid',theme,375,'После blur выставляется ошибка',await email.getAttribute('aria-invalid')==='true');
    check('field','email','message',theme,375,'Подсказка объясняет ошибку',(await p.locator('#email-hint').textContent()).includes('корректный'));
    await email.fill('test@example.com'); check('field','email','valid',theme,375,'После исправления ошибка снята',await email.getAttribute('aria-invalid')==='false');
    const firstCard=p.locator('#cards .ui-card').first();
    await firstCard.locator('h3').evaluate(e => { e.textContent = 'А'.repeat(200); });
    await firstCard.locator('.ui-button').evaluate(e => { e.textContent = 'Б'.repeat(100); });
    check('card','long content','stress 200/100',theme,375,'Длинные слова в карточке и кнопке не вызывают overflow',await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    const card=p.locator('#cards .ui-card').nth(2); const nested=card.locator('.ui-alert p');
    check('card','nested alert','ownership',theme,375,'Текст уведомления не получает размер текста карточки',await nested.evaluate(e=>getComputedStyle(e).fontSize)==='13.28px');
    check('card','featured','long title',theme,375,'Заголовок не шире карточки',await p.locator('.ui-card--featured h3').evaluate(e=>e.getBoundingClientRect().right<=e.closest('.ui-card').getBoundingClientRect().right));
    for(const variant of ['neutral','success','warning','danger']) {
      const tag=p.locator(`#tags .ui-tag--${variant}`).first();
      check('tag',variant,'static',theme,375,'Метка видима и не притворяется кнопкой',await tag.isVisible() && await tag.evaluate(e=>getComputedStyle(e).cursor)==='auto');
      const alert=p.locator(`.alerts-stack .ui-alert--${variant === 'neutral' ? 'info' : variant}`);
      check('alert',variant === 'neutral' ? 'info' : variant,'visible',theme,375,'Уведомление видно с заданным фоном',await alert.isVisible() && await alert.evaluate(e=>getComputedStyle(e).backgroundColor!=='rgba(0, 0, 0, 0)'));
    }
    const alerts=p.locator('.alerts-stack > .ui-alert'); await p.locator('.alerts-stack .ui-alert__dismiss').first().click();
    check('alert','info','dismiss',theme,375,'После закрытия осталось 3 уведомления',await alerts.count()===3);
    await p.locator('#restore-alerts').click(); check('alert','all','restore',theme,375,'Кнопка восстанавливает 4 уведомления',await alerts.count()===4);
    const sw=p.locator('#switch-autosave'); await sw.focus();
    check('switch','off','focus',theme,375,'Нативный checkbox получает фокус',await sw.evaluate(e=>document.activeElement===e));
    await p.keyboard.press('Space'); check('switch','on','Space',theme,375,'Пробел включает checkbox',await sw.isChecked());
    check('switch','disabled','disabled',theme,375,'Заблокированный checkbox отключён',await p.locator('#switch-locked').isDisabled());
    const trigger=p.locator('#open-dialog'); await trigger.click();
    check('dialog','open','modal',theme,375,'Открыт нативный модальный диалог',await p.locator('dialog').evaluate(e=>e.matches(':modal')));
    await p.keyboard.press('Escape'); check('dialog','closed','focus return',theme,375,'Escape закрывает окно и возвращает фокус',await trigger.evaluate(e=>document.activeElement===e) && !await p.locator('dialog').isVisible());
    check('legacy','widget','visible',theme,375,'Виджет и его кнопка сохранены',await p.locator('.legacy-widget .legacy-action').isVisible());
    await p.close();
    const small = await page(320, theme);
    await small.locator('#cards .ui-card').first().locator('h3').evaluate(e => { e.textContent = 'А'.repeat(200); });
    await small.locator('#cards .ui-card').first().locator('.ui-button').evaluate(e => { e.textContent = 'Б'.repeat(100); });
    check('card','long content','stress 200/100',theme,320,'Длинные слова в карточке и кнопке не вызывают overflow',await small.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await small.close();
  }
  fs.writeFileSync('reports/browser-matrix.json',JSON.stringify({browser:browser.version(), rows},null,2));
  const failed=rows.filter(row=>row[7]==='FAIL'); console.log(`${rows.length} проверок, ошибок: ${failed.length}`); if(failed.length) console.log(failed);
  await browser.close(); if(failed.length) process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});

