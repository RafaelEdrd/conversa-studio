import test from 'node:test';
import assert from 'node:assert/strict';
import { carregarFlows, carregarMotor, simples } from './load.mjs';

const FLOWS = carregarFlows();
const motor = carregarMotor();
const opcao = (estado, id) => estado.options.find(o => o.id === id);

// ---------- optionsFor / start ----------

test('optionsFor: no terminal nao oferece nada, nem a prioridade global', () => {
  const servicos = FLOWS.servicos;
  assert.deepEqual(simples(motor.optionsFor(servicos, servicos.nodes.end)), []);
  assert.deepEqual(simples(motor.optionsFor(servicos, servicos.nodes.recall)), []);
});

test('optionsFor: prioridade entra uma unica vez, mesmo se o no ja a oferece', () => {
  const servicos = FLOWS.servicos;
  const noInicio = motor.optionsFor(servicos, servicos.nodes.start);
  assert.equal(noInicio.filter(o => o.id === 'recall').length, 1);
  const noMeio = motor.optionsFor(servicos, servicos.nodes.detail);
  assert.equal(noMeio.filter(o => o.id === 'recall').length, 1);
  assert.equal(noMeio.length, servicos.nodes.detail.options.length + 1);
});

test('optionsFor: fluxo sem prioridade global nao ganha opcao extra', () => {
  const comercial = FLOWS.comercial;
  assert.equal(motor.optionsFor(comercial, comercial.nodes.start).length, comercial.nodes.start.options.length);
});

test('start: estado inicial limpo e com a mensagem de abertura', () => {
  for (const flow of Object.values(FLOWS)) {
    const estado = motor.start(flow);
    assert.equal(estado.nodeId, flow.start);
    assert.equal(estado.status, 'active');
    assert.deepEqual(simples(estado.fields), {});
    assert.equal(estado.messages.length, 1);
    assert.equal(estado.messages[0].sender, 'assistant');
    assert.equal(estado.messages[0].content, flow.nodes[flow.start].text);
  }
});

// ---------- advance ----------

test('advance: registra campo, mensagens e passa ao proximo no', () => {
  const flow = FLOWS.comercial;
  const inicio = motor.start(flow);
  const depois = motor.advance(flow, inicio, opcao(inicio, 'site'));
  assert.equal(depois.nodeId, 'audience');
  assert.equal(depois.fields.solution, 'site');
  assert.deepEqual(simples(depois.messages.slice(-2)), [
    { sender: 'visitor', content: 'Site ou portal' },
    { sender: 'assistant', content: flow.nodes.audience.text },
  ]);
});

test('advance: nao altera o estado anterior', () => {
  const flow = FLOWS.comercial;
  const inicio = motor.start(flow);
  const copia = simples(inicio);
  motor.advance(flow, inicio, opcao(inicio, 'system'));
  assert.deepEqual(simples(inicio), copia);
});

test('advance: recusa conversa encerrada, opcao nao oferecida e destino inexistente', () => {
  const flow = FLOWS.servicos;
  const inicio = motor.start(flow);
  const encerrado = motor.advance(flow, inicio, opcao(inicio, 'recall'));
  assert.throws(() => motor.advance(flow, encerrado, opcao(inicio, 'maintenance')), /encerrada/);
  assert.throws(() => motor.advance(flow, inicio, { id: 'inventada', label: 'x', next: 'detail' }), /indispon/);
  const quebrado = simples(flow);
  quebrado.nodes.start.options[0].next = 'nao-existe';
  const ini = motor.start(quebrado);
  assert.throws(() => motor.advance(quebrado, ini, ini.options[0]), /Destino inexistente/);
});

test('jornada comercial completa coleta os seis campos esperados', () => {
  const flow = FLOWS.comercial;
  let estado = motor.start(flow);
  while (estado.status === 'active') estado = motor.advance(flow, estado, estado.options[0]);
  assert.equal(estado.status, 'completed');
  assert.deepEqual(
    Object.keys(estado.fields).sort(),
    ['audience', 'dependency', 'problem', 'solution', 'source', 'stage'],
  );
});

test('todos os caminhos possiveis de todas as jornadas terminam em estado final', () => {
  for (const [id, flow] of Object.entries(FLOWS)) {
    let caminhos = 0;
    const percorrer = (estado, profundidade) => {
      assert.ok(profundidade < 20, `caminho sem fim em ${id}`);
      if (estado.status !== 'active') {
        assert.ok(['completed', 'handoff_pending'].includes(estado.status), `${id}: status final invalido`);
        assert.deepEqual(simples(estado.options), [], `${id}: estado final nao pode oferecer opcoes`);
        caminhos++;
        return;
      }
      assert.ok(estado.options.length > 0, `${id}: no ativo sem saida em ${estado.nodeId}`);
      for (const o of estado.options) percorrer(motor.advance(flow, estado, o), profundidade + 1);
    };
    percorrer(motor.start(flow), 0);
    assert.ok(caminhos > 0, `${id}: nenhum caminho percorrido`);
  }
});

test('recall em QUALQUER passo de servicos encerra pedindo humano, sem outras opcoes', () => {
  const flow = FLOWS.servicos;
  const verificar = (estado, profundidade) => {
    if (estado.status !== 'active') return;
    const recall = opcao(estado, 'recall');
    assert.ok(recall, `recall ausente em ${estado.nodeId}`);
    const fim = motor.advance(flow, estado, recall);
    assert.equal(fim.status, 'handoff_pending');
    assert.equal(fim.nodeId, 'recall');
    assert.deepEqual(simples(fim.options), []);
    for (const o of estado.options) {
      if (o.id !== 'recall') verificar(motor.advance(flow, estado, o), profundidade + 1);
    }
  };
  verificar(motor.start(flow), 0);
});

test('incidente de seguranca no suporte encerra pedindo humano', () => {
  const flow = FLOWS.suporte;
  const inicio = motor.start(flow);
  const fim = motor.advance(flow, inicio, opcao(inicio, 'security'));
  assert.equal(fim.status, 'handoff_pending');
  assert.deepEqual(simples(fim.options), []);
});

// ---------- findPriorityOption ----------

test('findPriorityOption: reconhece a palavra, ignora maiusculas, exige palavra inteira', () => {
  const flow = FLOWS.servicos;
  const estado = motor.start(flow);
  assert.equal(motor.findPriorityOption(flow, estado.options, 'quero falar de um RECALL').id, 'recall');
  assert.equal(motor.findPriorityOption(flow, estado.options, 'recall').id, 'recall');
  assert.equal(motor.findPriorityOption(flow, estado.options, 'recalls e afins'), null);
  assert.equal(motor.findPriorityOption(flow, estado.options, 'oi tudo bem'), null);
});

test('findPriorityOption: sem prioridade global, ou sem a opcao disponivel, devolve null', () => {
  const comercial = FLOWS.comercial;
  assert.equal(motor.findPriorityOption(comercial, motor.start(comercial).options, 'recall'), null);
  assert.equal(motor.findPriorityOption(FLOWS.servicos, [], 'recall'), null);
});

// ---------- validateFlow ----------

test('validateFlow: aceita os fluxos publicados e informa a quantidade de nos', () => {
  assert.equal(motor.validateFlow(FLOWS.comercial), 7);
  assert.equal(motor.validateFlow(FLOWS.servicos), 6);
  assert.equal(motor.validateFlow(FLOWS.suporte), 5);
});

test('validateFlow: recusa cada tipo de defeito com um motivo claro', () => {
  const variante = mutar => { const f = simples(FLOWS.servicos); mutar(f); return f; };
  const casos = [
    [/inicial ausente/, f => { f.start = 'fantasma'; }],
    [/Mensagem vazia/, f => { f.nodes.detail.text = '   '; }],
    [/sem transi/, f => { f.nodes.detail.options = []; }],
    [/Destino inexistente/, f => { f.nodes.detail.options[0].next = 'nao-existe'; }],
    [/inalcan/, f => { f.nodes.orfao = { text: 'sem entrada', terminal: 'completed' }; }],
    [/duplicada/, f => { f.nodes.detail.options[1].id = f.nodes.detail.options[0].id; }],
    [/final com transi/, f => { f.nodes.end.options = [{ id: 'x', label: 'x', next: 'start' }]; }],
    [/Destino inexistente/, f => { f.global_priority.next = 'sumiu'; }],
  ];
  for (const [esperado, mutar] of casos) {
    assert.throws(() => motor.validateFlow(variante(mutar)), esperado);
  }
});

// ---------- searchArticles ----------

const ARTIGOS = [
  { title: 'Recuperação de acesso', tags: 'acesso suporte credencial', body: 'Use apenas os canais oficiais.', slug: 'acesso-seguro' },
  { title: 'Triagem de atendimento', tags: 'suporte chamado', body: 'A triagem identifica impacto.', slug: 'triagem' },
  { title: 'Confirmação de agenda', tags: 'agenda servico', body: 'Preferência não é reserva.', slug: 'agenda' },
  { title: 'Descoberta de projeto', tags: 'projeto requisitos', body: 'O escopo exige usuários e regras.', slug: 'descoberta' },
];

test('searchArticles: ignora acentos e maiusculas', () => {
  assert.equal(motor.searchArticles(ARTIGOS, 'RECUPERACAO')[0].slug, 'acesso-seguro');
  assert.equal(motor.searchArticles(ARTIGOS, 'confirmacao')[0].slug, 'agenda');
});

test('searchArticles: ordena por termos encontrados e respeita o limite', () => {
  const resultado = motor.searchArticles(ARTIGOS, 'acesso suporte');
  assert.equal(resultado[0].slug, 'acesso-seguro');
  assert.equal(resultado[0].score, 2);
  assert.ok(resultado.length <= 3);
  assert.equal(motor.searchArticles(ARTIGOS, 'suporte', 1).length, 1);
});

test('searchArticles: sem correspondencia devolve vazio, nunca inventa resposta', () => {
  assert.deepEqual(simples(motor.searchArticles(ARTIGOS, 'zzzzzz')), []);
  assert.deepEqual(simples(motor.searchArticles(ARTIGOS, 'de a o')), [], 'termos de ate 2 letras sao ignorados');
  assert.deepEqual(simples(motor.searchArticles(ARTIGOS, '')), []);
});

test('searchArticles: nao altera a lista original', () => {
  const copia = simples(ARTIGOS);
  motor.searchArticles(ARTIGOS, 'acesso');
  assert.deepEqual(simples(ARTIGOS), copia);
});
