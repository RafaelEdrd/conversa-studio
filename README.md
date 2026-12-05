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
├── index.html
├── studio.html
├── app.js
├── flows.js
├── studio.js
├── styles.css
├── studio.css
├── ra-original.png
├── README.md
├── NOTICE.txt
├── SECURITY.md
└── .github/
    └── workflows/
        └── ci.yml
```

A interface utiliza HTML, CSS e JavaScript sem dependências de runtime instaláveis.

## Executar localmente

É possível iniciar um servidor HTTP estático na pasta do projeto:

```bash
python -m http.server 8080 --bind 127.0.0.1
```

Acesse:

- http://127.0.0.1:8080/
- http://127.0.0.1:8080/studio.html

Não são necessários banco de dados, tokens ou credenciais.

## Validação

O repositório utiliza GitHub Actions para verificar:

- Presença dos arquivos obrigatórios
- Sintaxe dos arquivos JavaScript

Essas verificações não substituem testes funcionais no navegador.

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
