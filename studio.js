(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const element=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
  const clone=value=>JSON.parse(JSON.stringify(value));
  const engine=window.RA_ENGINE;
  if(!engine)return;
  const originals=clone(window.RA_DEMO_FLOWS);
  let flows=clone(originals),activeFlow='comercial',activeNode='start',activeArticle=0;
  let articles=[
    {id:'K-001',title:'Recuperação de acesso',body:'Use os canais oficiais. Não envie senha, token ou código de autenticação por mensagens.',tags:'acesso suporte',status:'published',revision:2},
    {id:'K-002',title:'Confirmação de agenda',body:'Períodos são preferências. Reservas exigem confirmação explícita do sistema responsável.',tags:'agenda servicos',status:'published',revision:1},
    {id:'K-003',title:'Conexões com provedores',body:'Uma integração depende de API autorizada, credenciais segregadas e retorno do provedor.',tags:'integracao api',status:'draft',revision:1},
    {id:'K-004',title:'Fluxo de suporte',body:'A triagem reúne impacto, alcance e frequência. Abertura real depende de uma plataforma autorizada.',tags:'suporte triagem',status:'published',revision:3},
  ];
  let handoffs=[{id:'SIM-091',kind:'Recuperação prioritária',state:'pending',source:'Suporte',time:'10:18'},{id:'SIM-092',kind:'Solicitação especial',state:'pending',source:'Serviços',time:'10:24'},{id:'SIM-089',kind:'Orientação de acesso',state:'acknowledged',source:'Suporte',time:'09:47'}];
  let audit=[{event:'Ambiente de demonstração iniciado',detail:'Nenhuma conexão com provedores foi estabelecida',time:'—'}];
  function record(event,detail){audit.unshift({event,detail,time:new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})});renderAudit();}
  function status(message){$('studio-status').textContent=message;}
  const names={flows:'Editor de fluxos',kb:'Base de conhecimento',handoffs:'Fila de encaminhamentos',audit:'Trilha de auditoria'};
  function switchTab(tab){for(const button of document.querySelectorAll('.studio-nav button'))button.setAttribute('aria-selected',String(button.dataset.tab===tab));for(const name of Object.keys(names))$('pane-'+name).hidden=name!==tab;$('view-title').textContent=names[tab];if(tab==='kb')renderArticles();if(tab==='handoffs')renderHandoffs();if(tab==='audit')renderAudit();}
  function selectFlow(id){activeFlow=id;activeNode=flows[id].start;renderGraph();}
  function renderGraph(){const flow=flows[activeFlow],graph=$('graph');graph.replaceChildren();for(const [id,node] of Object.entries(flow.nodes)){
    const button=element('button','graph-node'+(id===activeNode?' active':''));button.type='button';const destinations=(node.options||[]).map(o=>o.next);button.append(element('strong','',id),element('small','',node.text.slice(0,140)),element('div','edges',destinations.length?'→ '+[...new Set(destinations)].join(' · '):'● ESTADO FINAL'));button.addEventListener('click',()=>{activeNode=id;renderGraph();});graph.append(button);
  }const node=flow.nodes[activeNode];$('node-name').textContent=activeNode;$('node-message').value=node.text;$('node-rule').value=node.rule||'';const transitions=$('transitions');transitions.replaceChildren();for(const opt of node.options||[])transitions.append(element('div','edge-item',opt.label+' → '+opt.next));if(node.terminal)transitions.append(element('div','edge-item','Estado terminal: '+node.terminal));}
  function validate(flow){return engine.validateFlow(flow);}
  for(const flow of Object.values(flows)){const option=element('option','',flow.title);option.value=flow.id;$('flow-select').append(option);}
  $('flow-select').addEventListener('change',()=>selectFlow($('flow-select').value));
  $('save-node').addEventListener('click',()=>{const text=$('node-message').value.trim(),rule=$('node-rule').value.trim();if(text.length<8||rule.length<8){status('Mensagem e regra precisam ter pelo menos oito caracteres.');return;}flows[activeFlow].nodes[activeNode].text=text;flows[activeFlow].nodes[activeNode].rule=rule;record('Edição de nó (simulação)',activeFlow+'/'+activeNode);renderGraph();status('Rascunho local atualizado. Nenhuma alteração foi publicada.');});
  $('check-flow').addEventListener('click',()=>{try{const count=validate(flows[activeFlow]);status('Grafo válido: '+count+' etapas alcançáveis; nenhuma publicação foi realizada.');record('Validação de grafo',activeFlow+' · '+count+' etapas');}catch(error){status('Validação recusada: '+error.message);}});
  $('restore-flow').addEventListener('click',()=>{flows[activeFlow]=clone(originals[activeFlow]);selectFlow(activeFlow);record('Restauração de modelo',activeFlow);status('Rascunho local restaurado.');});
  function renderArticles(){const list=$('article-list');list.replaceChildren();articles.forEach((article,index)=>{const row=element('div','article-row');const title=element('div');title.append(element('b','',article.title),element('small','',article.id+' · revisão '+article.revision+' · '+article.tags));row.append(title,element('span','status',article.status==='published'?'PUBLICADO':'RASCUNHO'));const button=element('button','','Inspecionar ↗');button.addEventListener('click',()=>editArticle(index));row.append(button);list.append(row);});}
  function editArticle(index){activeArticle=index;const article=articles[index];$('article-edit').hidden=false;$('article-title').value=article.title;$('article-body').value=article.body;$('article-tags').value=article.tags;}
  function saveArticle(approve){const article=articles[activeArticle],title=$('article-title').value.trim(),body=$('article-body').value.trim(),tags=$('article-tags').value.trim();if(title.length<4||body.length<15){status('O artigo precisa de título e conteúdo descritivo.');return;}article.title=title;article.body=body;article.tags=tags;article.status=approve?'published':'draft';article.revision++;record(approve?'Aprovação ilustrativa':'Rascunho alterado',article.id);renderArticles();status('Alteração feita apenas nesta página. Uma operação real exigiria aprovador distinto e controle de versão.');}
  $('add-article').addEventListener('click',()=>{articles.push({id:'K-NEW-'+articles.length,title:'Novo conteúdo',body:'Explique o procedimento com detalhes suficientes para aprovação.',tags:'',status:'draft',revision:1});renderArticles();editArticle(articles.length-1);record('Novo rascunho ilustrativo',articles.at(-1).id);});$('save-article').addEventListener('click',()=>saveArticle(false));$('approve-article').addEventListener('click',()=>saveArticle(true));
  function renderHandoffs(){const list=$('handoff-list');list.replaceChildren();for(const item of handoffs){const card=element('div','handoff-card'),description=element('div');description.append(element('b','',item.id+' · '+item.kind),element('small','',item.source+' · '+item.time+' · '+(item.state==='pending'?'AGUARDANDO CONFIRMAÇÃO':'ASSUMIDO NA AMOSTRA')));card.append(description);const button=element('button','',item.state==='pending'?'Simular confirmação':'Já demonstrado');button.disabled=item.state!=='pending';button.addEventListener('click',()=>{item.state='acknowledged';record('Confirmação ilustrativa',item.id);renderHandoffs();status('Encaminhamento simulado; nenhum atendente recebeu a conversa.');});card.append(button);list.append(card);}}
  function renderAudit(){const list=$('audit-list');list.replaceChildren();for(const event of audit){const row=element('div','audit-row'),content=element('div');content.append(element('b','',event.event),element('small','',event.detail));row.append(content,element('small','',event.time));list.append(row);}}
  $('clear-audit').addEventListener('click',()=>{audit=[];renderAudit();status('Histórico demonstrativo local limpo.');});
  document.querySelectorAll('.studio-nav button').forEach(button=>button.addEventListener('click',()=>switchTab(button.dataset.tab)));
  selectFlow(activeFlow);renderArticles();renderHandoffs();renderAudit();
})();
