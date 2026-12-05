import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

// Executa o flows.js real no mesmo formato do navegador (window.RA_DEMO_FLOWS),
// para o teste validar o dado publicado, nao uma reimplementacao dele.
const aqui = dirname(fileURLToPath(import.meta.url));
const fonte = readFileSync(join(aqui, '..', 'flows.js'), 'utf8');
const contexto = { window: {} };
vm.runInNewContext(fonte, contexto);
const FLOWS = contexto.window.RA_DEMO_FLOWS;

const TERMINAIS_VALIDOS = new Set(['completed', 'handoff_pending']);

// Unica regra de transicao copiada do app.js: as opcoes de um no ativo sao as
// proprias opcoes, mais a prioridade global reinjetada quando ela nao esta presente.
function opcoesEfetivas(flow, node) {
  const options = [...(node.options || [])];
  const priority = flow.global_priority;
  if (priority && !options.some(o => o.id === priority.id)) options.push(priority);
  return options;
}

test('todo fluxo tem id coerente e um no de inicio valido', () => {
  const ids = Object.keys(FLOWS);
  assert.ok(ids.length >= 1);
  for (const id of ids) {
    const flow = FLOWS[id];
    assert.equal(flow.id, id, `id do fluxo deve bater com a chave: ${id}`);
    assert.ok(flow.nodes[flow.start], `start "${flow.start}" deve existir em ${id}`);
  }
});

test('todo next aponta para um no existente', () => {
  for (const [id, flow] of Object.entries(FLOWS)) {
    for (const [nodeId, node] of Object.entries(flow.nodes)) {
      for (const option of node.options || []) {
        assert.ok(option.next, `opcao sem next em ${id}/${nodeId}`);
        assert.ok(flow.nodes[option.next], `next quebrado: ${id}/${nodeId} -> ${option.next}`);
      }
    }
    if (flow.global_priority) {
      assert.ok(flow.nodes[flow.global_priority.next], `prioridade global aponta para no inexistente em ${id}`);
    }
  }
});

test('no terminal nao oferece opcoes e no ativo nao e beco sem saida', () => {
  for (const [id, flow] of Object.entries(FLOWS)) {
    for (const [nodeId, node] of Object.entries(flow.nodes)) {
      if (node.terminal) {
        assert.ok(TERMINAIS_VALIDOS.has(node.terminal), `terminal invalido ${id}/${nodeId}: ${node.terminal}`);
        assert.ok(!node.options || node.options.length === 0, `no terminal nao deve ter opcoes: ${id}/${nodeId}`);
      } else {
        assert.ok((node.options || []).length > 0, `no ativo sem saida: ${id}/${nodeId}`);
      }
    }
  }
});

test('toda opcao com field traz value', () => {
  for (const [id, flow] of Object.entries(FLOWS)) {
    for (const [nodeId, node] of Object.entries(flow.nodes)) {
      for (const option of node.options || []) {
        if ('field' in option) assert.ok('value' in option, `field sem value em ${id}/${nodeId}/${option.id}`);
      }
    }
  }
});

test('todo no e alcancavel a partir do start', () => {
  for (const [id, flow] of Object.entries(FLOWS)) {
    const vistos = new Set([flow.start]);
    const fila = [flow.start];
    while (fila.length) {
      const atual = fila.pop();
      for (const option of opcoesEfetivas(flow, flow.nodes[atual])) {
        if (option.next && !vistos.has(option.next)) { vistos.add(option.next); fila.push(option.next); }
      }
    }
    for (const nodeId of Object.keys(flow.nodes)) {
      assert.ok(vistos.has(nodeId), `no inalcancavel em ${id}: ${nodeId}`);
    }
  }
});

test('toda jornada termina em no terminal, sem ciclo infinito', () => {
  for (const [id, flow] of Object.entries(FLOWS)) {
    const limite = Object.keys(flow.nodes).length + 1;
    const caminhar = (nodeId, profundidade, noCaminho) => {
      const node = flow.nodes[nodeId];
      if (node.terminal) return;
      assert.ok(profundidade <= limite, `caminho longo demais (ciclo?) em ${id} desde ${nodeId}`);
      for (const option of opcoesEfetivas(flow, node)) {
        if (noCaminho.has(option.next)) continue;
        caminhar(option.next, profundidade + 1, new Set([...noCaminho, option.next]));
      }
    };
    caminhar(flow.start, 0, new Set([flow.start]));
  }
});

test('recall interrompe a triagem de servicos e pede atendimento humano', () => {
  const servicos = FLOWS.servicos;
  assert.ok(servicos, 'fluxo servicos deve existir');
  assert.equal(servicos.global_priority?.id, 'recall');
  assert.equal(servicos.global_priority?.next, 'recall');
  const recall = servicos.nodes.recall;
  assert.equal(recall.terminal, 'handoff_pending', 'recall deve parar a automacao');
  assert.ok(!recall.options || recall.options.length === 0, 'recall nao deve pedir mais dados');
  for (const [nodeId, node] of Object.entries(servicos.nodes)) {
    if (node.terminal) continue;
    const alcancaRecall = opcoesEfetivas(servicos, node).some(o => o.next === 'recall');
    assert.ok(alcancaRecall, `recall deveria estar disponivel no no ${nodeId}`);
  }
});

test('incidente de seguranca do suporte tambem para em atendimento humano', () => {
  const security = FLOWS.suporte?.nodes?.security;
  assert.ok(security, 'no security deve existir no fluxo suporte');
  assert.equal(security.terminal, 'handoff_pending');
  assert.ok(!security.options || security.options.length === 0);
});
