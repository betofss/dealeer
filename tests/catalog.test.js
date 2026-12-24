import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../public/legacy/data.js', import.meta.url), 'utf8');
const sandbox = { window: {}, Math, Date };
vm.runInNewContext(source + '\nwindow.__track = TRACK;', sandbox, { timeout: 1000 });
const cars = sandbox.window.CARS;
const track = sandbox.window.__track;

test('catálogo tem IDs únicos e dados essenciais', () => {
  assert.ok(Array.isArray(cars) && cars.length >= 20);
  const ids = cars.map(car => car.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const car of cars) {
    assert.ok(car.id && car.brand && car.model && car.file, 'veículo precisa de identificação e imagem');
    assert.ok(Number(car.year) > 0 && Number(car.cv) > 0 && Number(car.price) > 0);
  }
});

test('catálogo respeita o recorte de anos e mantém o Fusca como exceção histórica de vendas', () => {
  const exceptions = cars.filter(car => Number(car.year) < 2000);
  assert.equal(exceptions.map(car => car.id).join(','), 'fusca');
  assert.ok(cars.some(car => car.year >= 2024));
});

test('catálogo contém veículos de CarPass, fragmentos e leilões exclusivos', () => {
  assert.ok(cars.some(car => car.tag === 'pass'));
  assert.ok(cars.some(car => car.tag === 'frag'));
  assert.ok(cars.some(car => car.tag === 'auction'));
});

test('trilha Free/Premium contém exatamente 77 páginas progressivas', () => {
  assert.equal(track.length, 77);
  for (let index = 0; index < track.length; index++) {
    assert.equal(track[index].length, 3);
    assert.ok(track[index][0] > 0);
    assert.ok(track[index][1] && track[index][2]);
    if (index) assert.ok(track[index][0] > track[index - 1][0]);
  }
});
