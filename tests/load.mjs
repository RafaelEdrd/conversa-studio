// Carrega os arquivos reais do navegador (flows.js, engine.js) dentro de um
// contexto isolado. Os testes validam o codigo publicado, nao copias dele.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const ler = nome => readFileSync(join(raiz, nome), 'utf8');

export function carregarFlows() {
  const contexto = { window: {} };
  vm.runInNewContext(ler('flows.js'), contexto);
  return contexto.window.RA_DEMO_FLOWS;
}

export function carregarMotor() {
  const contexto = { module: { exports: {} } };
  vm.runInNewContext(ler('engine.js'), contexto);
  return contexto.module.exports;
}

// Objetos criados no contexto isolado tem outro prototipo; o JSON os normaliza
// para comparacoes profundas.
export const simples = valor => JSON.parse(JSON.stringify(valor));
