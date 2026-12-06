/*
 * Motor puro do Conversa Studio: transicoes, regra de prioridade, validacao de
 * grafo e busca lexical. Nao toca no DOM nem na rede, por isso e testavel em
 * Node (veja tests/) e usado como esta pelo simulador e pelo painel.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RA_ENGINE = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** Opcoes oferecidas em um no: as proprias, mais a prioridade global se ativo. */
  function optionsFor(flow, node) {
    if (node.terminal) return [];
    const options = [...(node.options || [])];
    const priority = flow.global_priority;
    if (priority && !options.some(option => option.id === priority.id)) options.push(priority);
    return options;
  }

  /** Estado inicial de uma jornada. */
  function start(flow) {
    const node = flow.nodes[flow.start];
    return {
      nodeId: flow.start,
      fields: {},
      status: node.terminal || 'active',
      options: optionsFor(flow, node),
      messages: [{ sender: 'assistant', content: node.text }],
    };
  }

  /** Aplica uma escolha e devolve o NOVO estado, sem alterar o anterior. */
  function advance(flow, state, option) {
    if (state.status !== 'active') throw new Error('A conversa ja foi encerrada.');
    if (!state.options.some(item => item.id === option.id)) {
      throw new Error('Opcao indisponivel neste passo: ' + option.id);
    }
    const node = flow.nodes[option.next];
    if (!node) throw new Error('Destino inexistente: ' + option.next);
    const fields = { ...state.fields };
    if (option.field) fields[option.field] = option.value;
    return {
      nodeId: option.next,
      fields,
      status: node.terminal || 'active',
      options: optionsFor(flow, node),
      messages: [
        ...state.messages,
        { sender: 'visitor', content: option.label },
        { sender: 'assistant', content: node.text },
      ],
    };
  }

  /** Se o texto digitado cita a prioridade global (ex.: "recall"), devolve a opcao. */
  function findPriorityOption(flow, options, text) {
    const priority = flow.global_priority;
    if (!priority) return null;
    const escaped = String(priority.id).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!new RegExp('\\b' + escaped + '\\b', 'i').test(text)) return null;
    return options.find(option => option.id === priority.id) || null;
  }

  /** Valida o grafo. Devolve o numero de nos; lanca Error com o motivo se invalido. */
  function validateFlow(flow) {
    const nodes = flow.nodes;
    if (!nodes || !nodes[flow.start]) throw new Error('Nó inicial ausente');
    for (const [id, node] of Object.entries(nodes)) {
      if (typeof node.text !== 'string' || !node.text.trim()) throw new Error('Mensagem vazia em ' + id);
      const options = node.options || [];
      if (node.terminal && options.length) throw new Error('Nó final com transição: ' + id);
      if (!node.terminal && !options.length) throw new Error('Nó sem transição: ' + id);
      const ids = new Set();
      for (const option of options) {
        if (ids.has(option.id)) throw new Error('Opção duplicada em ' + id + ': ' + option.id);
        ids.add(option.id);
        if (!nodes[option.next]) throw new Error('Destino inexistente: ' + option.next);
      }
    }
    if (flow.global_priority && !nodes[flow.global_priority.next]) {
      throw new Error('Destino inexistente: ' + flow.global_priority.next);
    }
    const seen = new Set();
    const stack = [flow.start];
    while (stack.length) {
      const id = stack.pop();
      if (seen.has(id)) continue;
      seen.add(id);
      for (const option of optionsFor(flow, nodes[id])) stack.push(option.next);
    }
    const unreachable = Object.keys(nodes).filter(id => !seen.has(id));
    if (unreachable.length) throw new Error('Nós inalcançáveis: ' + unreachable.join(', '));
    return Object.keys(nodes).length;
  }

  function normalize(text) {
    return String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  /** Busca lexical sem acento, ordenada por termos encontrados. Nao gera texto. */
  function searchArticles(articles, query, limit = 3) {
    const terms = normalize(query).split(/\W+/).filter(term => term.length > 2);
    return articles
      .map(item => {
        const haystack = normalize(item.title + ' ' + item.tags + ' ' + item.body);
        return { ...item, score: terms.filter(term => haystack.includes(term)).length };
      })
      .filter(item => item.score)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  return { optionsFor, start, advance, findPriorityOption, validateFlow, searchArticles };
});
