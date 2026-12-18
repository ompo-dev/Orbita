import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { resolve, sep, extname } from 'node:path';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const base = resolve('dist/web');
mkdirSync('.cache', { recursive: true });
const types = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.ttf': 'font/ttf',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.png': 'image/png',
};
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const file = resolve(base, '.' + (extname(path) ? path : '/index.html'));
  if (!file.startsWith(base + sep) || !existsSync(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
const page = await browser.newPage({
  viewport: { width: 393, height: 852 },
  isMobile: true,
  hasTouch: true,
  colorScheme: 'light',
  deviceScaleFactor: 1,
});
page.setDefaultTimeout(5500);
const errors = [];
page.on('pageerror', (e) => {
  errors.push(String(e));
  console.log('JS error', String(e).slice(0, 300));
});
page.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 290));
});
const wait = (ms) => page.waitForTimeout(ms);
const snap = async (name) => {
  await wait(630);
  await page.screenshot({ path: '.cache/' + name + '.png' });
  console.log('ok', name);
};
const button = async (name) => {
  await page.getByLabel(name, { exact: true }).last().click();
  await wait(360);
};
const tap = async (name) => {
  await page.getByText(name, { exact: true }).last().click();
  await wait(360);
};
const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('orbita.v1')));
const state = () =>
  page
    .locator('body')
    .innerText()
    .then((t) => t.slice(0, 750));
try {
  await page.goto(url, { waitUntil: 'networkidle' });
  await snap('home');
  console.log(await state());
  const measureLine = () =>
    page
      .locator('polyline[stroke="#F33584"]')
      .first()
      .evaluate((line) => {
        const scale = line.getScreenCTM().a;
        return { scale, width: scale * parseFloat(getComputedStyle(line).strokeWidth) };
      });
  const levels = [await measureLine()];
  for (let i = 0; i < 2; i++) {
    await page.touchscreen.tap(161, 233);
    await page.touchscreen.tap(161, 233);
    await wait(720);
    levels.push(await measureLine());
  }
  assert(levels[2].scale > 2 * levels[0].scale);
  assert(levels.every((z) => Math.abs(z.width - 4.5) < 0.05));
  console.log('Route scale and thickness', levels);
  await page.reload({ waitUntil: 'networkidle' });
  await button('Ver Lia');
  await snap('lia');
  await button('Reagir: Te amo!');
  await wait(160);
  await page.screenshot({ path: '.cache/reaction.png' });
  const reaction = (await read()).inbox[0];
  assert.equal(reaction.body, '❤️ Te amo!');
  assert.equal(reaction.to, 'lia');
  assert.equal(reaction.group, 'home');
  await wait(1650);
  await tap('Texto');
  await page.getByPlaceholder('Escrever mensagem').fill('Chego em 10 minutos');
  await button('Enviar mensagem');
  assert.equal((await read()).inbox[0].body, 'Chego em 10 minutos');
  await snap('chat');
  await button('Fechar');
  await button('Último percurso');
  await button('Reproduzir percurso');
  await wait(1200);
  await snap('route');
  assert(Math.abs((await measureLine()).width - 4.5) < 0.05);
  await button('Voltar ao mapa');
  await button('Camadas');
  await tap('Noite');
  await tap('Ver mapa');
  await snap('night');
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal((await read()).style, 'night');
  await button('Trocar círculo');
  await tap('Amigos');
  assert.equal((await read()).current, 'crew');
  await button('Trocar círculo');
  await tap('Família');
  await tap('Direção');
  await snap('drive');
  await tap('Proteção');
  await snap('safety');
  await tap('Configurar SOS');
  await tap('Lia');
  await tap('Iniciar simulação de 5 s');
  await tap('Cancelar simulação');
  assert(!(await read()).inbox[0].body.includes('SOS'));
  await tap('Simular SOS');
  await wait(5400);
  assert((await read()).inbox[0].body.includes('SOS'));
  await tap('Concluir');
  await tap('Assinatura');
  await tap('Testar Silver');
  assert.equal((await read()).plan, 'Silver');
  await tap('Círculos');
  await page.setViewportSize({ width: 320, height: 568 });
  await snap('small');
  await button('Ver Lia');
  await snap('smallprofile');
  await button('Voltar ao mapa');
  await page.setViewportSize({ width: 430, height: 932 });
  await snap('max');
  await button('Expandir painel');
  await snap('expanded');
  await (await import('../tests/flows.mjs')).checkMore({ page, tap, button, read, wait });
  assert.deepEqual(errors, []);
  console.log('SMOKE PASS');
} catch (e) {
  console.log(await state());
  await snap('error');
  throw e;
} finally {
  await browser.close();
  server.close();
}
