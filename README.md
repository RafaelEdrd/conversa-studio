# Conversa Studio

[![CI](https://github.com/RafaelEdrd/conversa-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/RafaelEdrd/conversa-studio/actions/workflows/ci.yml)

Demonstração interativa de jornadas de atendimento, regras de negócio e gestão de conteúdo.

Projeto independente desenvolvido para o portfólio Rafael Analyst.

**Versão da demonstração:** 1.0 RC1  
**Idioma:** Português brasileiro  
**Distribuição:** Vitrine estática, sem backend privado

## Visão geral

O Conversa Studio demonstra como organizar atendimentos utilizando fluxos determinísticos, regras explícitas e conhecimento previamente definido.

O objetivo não é reproduzir um chatbot generativo. A proposta é demonstrar decisões de arquitetura voltadas à previsibilidade do atendimento, tratamento de exceções e separação entre experiência pública e processos administrativos.

A demonstração utiliza somente dados fictícios.

## Funcionalidades

### Simulador de conversas

Três jornadas demonstrativas:

- Comercial: descoberta de necessidades e identificação de requisitos
- Serviços: triagem e tratamento prioritário de recall
- Suporte: classificação de problemas e orientações de segurança

As conversas avançam por transições previamente definidas.

### Regras prioritárias

Determinadas situações interrompem a jornada normal.

No cenário de recall, a demonstração encerra a triagem e apresenta a necessidade de encaminhamento humano.

Nenhuma transferência real é realizada.

### Base de conhecimento

Consulta ilustrativa a artigos fictícios.

A busca utiliza correspondência lexical e apresenta as fontes utilizadas. Não produz respostas generativas.

### Painel de gestão

A página `studio.html` oferece uma experiência demonstrativa com:

- Visualização e edição de nós de fluxos
- Validação básica de grafos
- Edição simulada de artigos
- Estados editoriais ilustrativos
- Fila fictícia de encaminhamentos
- Registro de ações da sessão

As alterações são mantidas somente em memória.

Não existe publicação persistente, autenticação administrativa ou operação sobre sistemas externos nesta distribuição.

## Arquitetura pública

```text
conversa-studio/
├── index.html          simulador de atendimento
├── studio.html         painel de gestão (ilustrativo)
├── engine.js           motor puro: transições, prioridade, validação, busca
├── app.js              simulador: DOM e modo local/backend
├── studio.js           painel: DOM
├── flows.js            jornadas fictícias (dados)
├── styles.css
├── studio.css
├── ra-original.png
├── tests/              testes do motor e dos dados (Node, sem dependências)
├── scripts/
│   └── browser_smoke.py   teste de navegador opcional (fora do CI)
├── package.json        npm test / npm run check
├── CHANGELOG.md
├── README.md
├── NOTICE.txt
├── SECURITY.md
└── .github/workflows/ci.yml
```

A interface utiliza HTML, CSS e JavaScript sem dependências de runtime instaláveis.

As regras de negócio ficam em `engine.js`, que não acessa o DOM nem a rede. O simulador
e o painel usam o mesmo código que os testes exercitam, em vez de uma cópia da regra.

## Executar localmente

É possível iniciar um servidor HTTP estático na pasta do projeto:

```bash
python -m http.server 8080 --bind 127.0.0.1
```

Acesse:

- http://127.0.0.1:8080/
- http://127.0.0.1:8080/studio.html

Não são necessários banco de dados, tokens ou credenciais.

## Testes e validação

Requer Node.js 22 ou superior. Não há dependências para instalar.

```bash
npm test          # testes de unidade do motor e dos dados
npm run check     # sintaxe de app.js, engine.js, flows.js e studio.js
```

O que os testes garantem:

- toda opção aponta para um nó existente, todo nó é alcançável e nenhum nó ativo fica sem saída;
- todo caminho possível de cada jornada termina em estado final, sem ciclo;
- o recall encerra a triagem e pede atendimento humano em qualquer passo de Serviços,
  sem oferecer outras opções;
- a validação de grafo recusa cada tipo de defeito (destino inexistente, nó inalcançável,
  opção duplicada, mensagem vazia, entre outros);
- a busca ignora acentos, ordena por termos encontrados e nunca devolve resposta sem fonte.

Os testes foram verificados também por mutação: o motor foi quebrado de propósito em seis
pontos e cada quebra fez ao menos um teste falhar.

O CI executa a conferência de arquivos obrigatórios, `npm run check` e `npm test`.

### Teste de navegador (opcional)

`scripts/browser_smoke.py` abre o simulador, a busca e o painel em um Chrome real e confere
o comportamento ponta a ponta, inclusive a regra de acessibilidade do histórico da conversa.
Não roda no CI, porque exige navegador.

```bash
pip install playwright
python scripts/browser_smoke.py --chrome "/caminho/do/chrome"
```

Sem `--chrome`, o Playwright usa o Chromium que ele mesmo instala (`playwright install chromium`).

## Limites da demonstração

A versão pública não contém:

- Backend de gerenciamento
- Banco de dados
- Painel administrativo autenticado
- Integrações com WhatsApp ou CRM
- Envio real de mensagens
- Transferência para atendentes reais
- Agendamento efetivo
- Modelo de IA generativa
- Persistência das alterações feitas no painel

A implementação comercial completa não integra esta distribuição.

## Segurança

O código JavaScript de uma aplicação estática é acessível aos visitantes.

Não inclua credenciais, dados pessoais, regras confidenciais ou informações de clientes nessa distribuição.

Consulte [SECURITY.md](SECURITY.md) para detalhes.

## Autoria e uso

Rafael Analyst, 2026.

Este projeto é apresentado para avaliação técnica e demonstração de portfólio.

Não há concessão de licença pública para reutilização comercial ou redistribuição do código.

Consulte [NOTICE.txt](NOTICE.txt).
