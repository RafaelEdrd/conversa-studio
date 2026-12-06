# Changelog

Formato inspirado em Keep a Changelog. A versao publicada continua sendo a 1.0 RC1;
as entradas abaixo ainda nao receberam tag.

## Nao lancado

### Alterado
- A logica de transicao, a regra de prioridade (recall), a validacao de grafo e a
  busca lexical foram extraidas para `engine.js`, um modulo puro sem acesso ao DOM.
  O simulador (`app.js`) e o painel (`studio.js`) passaram a usar o mesmo codigo
  que os testes exercitam. O comportamento visivel nao mudou.
- A validacao de grafo do painel ficou mais estrita: recusa opcoes duplicadas no
  mesmo no, no final com transicoes e destino invalido da prioridade global, e
  considera a prioridade global ao calcular nos alcancaveis.

### Corrigido
- Acessibilidade: o simulador recriava todo o historico dentro de uma regiao
  `aria-live` a cada resposta, o que faz leitores de tela relerem a conversa
  inteira. Agora so as mensagens novas sao acrescentadas.

### Adicionado
- Testes de unidade do motor (`tests/engine.test.mjs`), incluindo a enumeracao de
  todos os caminhos de cada jornada e o recall em qualquer passo de Servicos.
- Teste de navegador opcional (`scripts/browser_smoke.py`), fora do CI.
- `package.json` com `npm test` e `npm run check`, sem dependencias.
- O CI passou a executar os testes e a exigir `engine.js` e `package.json`.
