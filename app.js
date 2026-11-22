(() => {
  'use strict';
  const sampleFlows = window.RA_DEMO_FLOWS;
  if (!sampleFlows) return;
  const $ = id => document.getElementById(id);
  const make = (tag, name = '', label) => {
    const element = document.createElement(tag);
    if (name) element.className = name;
    if (label !== undefined) element.textContent = String(label);
    return element;
  };
  const articles = [
    {title:'Recuperação de acesso',tags:'acesso suporte credencial',body:'Use apenas os canais oficiais. Não compartilhe senhas, tokens ou códigos.',slug:'acesso-seguro'},
    {title:'Triagem de atendimento',tags:'suporte chamado',body:'A triagem identifica impacto. Somente um sistema integrado pode confirmar o protocolo.',slug:'processo-de-atendimento'},
    {title:'Descoberta de projeto',tags:'projeto requisitos integração',body:'O escopo exige usuários, dados, processos, regras, riscos e critérios de aceite.',slug:'levantamento-de-requisitos'},
    {title:'Confirmação de agenda',tags:'agenda serviço',body:'Uma preferência não é reserva. A confirmação depende de integração autorizada.',slug:'agenda'}
  ];
  const state = {live:false, busy:false, flowId:'comercial',model:sampleFlows.comercial,
    nodeId:'',fields:{},status:'active',messages:[],id:null,key:null,options:[]};

  function bubble(sender,content) {
    const element=make('div',`bubble ${sender==='visitor'?'user':'bot'}`,content);
    $('transcript').append(element);
    $('transcript').scrollTop=$('transcript').scrollHeight;
  }
  function inspect() {
    const node=state.model.nodes[state.nodeId];
    $('step').textContent=`${state.status==='active'?'Em andamento':'Encerrada'} · ${state.nodeId.replaceAll('_',' ')}`;
    $('rule').textContent=node.rule || 'Regra de atendimento configurada.';
    const target=$('state');target.replaceChildren();
    const fields=Object.entries(state.fields);
    if(!fields.length)target.append(make('p','empty','As informações identificadas aparecem aqui, sem dados pessoais.'));
    fields.forEach(([name,value])=>{
      const row=make('div','state-item');row.append(make('span','',name),make('span','',value));target.append(row);
    });
  }
  function renderOptions() {
    const target=$('choices');target.replaceChildren();
    if(state.status!=='active')return;
    for(const option of state.options){
      const button=make('button',`choice${option.id==='recall'?' priority':''}`,option.label);
      button.type='button';button.disabled=state.busy;
      button.addEventListener('click',()=>choose(option));target.append(button);
    }
  }
  function render() {
    const target=$('transcript');target.replaceChildren();
    for(const item of state.messages)bubble(item.sender,item.content);
    renderOptions();inspect();
    document.querySelectorAll('.scenario-btn').forEach(button=>{
      button.setAttribute('aria-pressed',String(button.dataset.flow===state.flowId));
    });
  }
  function staticStart(flowId) {
    const flow=sampleFlows[flowId];state.flowId=flowId;state.model=flow;
    state.nodeId=flow.start;state.fields={};state.status='active';
    state.messages=[{sender:'assistant',content:flow.nodes[flow.start].text}];
    const priority=flow.global_priority;
    state.options=[...(flow.nodes[flow.start].options||[])];
    if(priority&&!state.options.some(option=>option.id===priority.id))state.options.push(priority);
    render();
  }
  async function start(flowId=state.flowId) {
    if (!state.live) {staticStart(flowId);return;}
    state.busy=true;renderOptions();
    try {
      const flowResponse=await fetch(`/api/workflows/${encodeURIComponent(flowId)}`,{cache:'no-store'});
      if(!flowResponse.ok)throw Error('Fluxo indisponível');
      const flow=await flowResponse.json();
      const response=await fetch(`/api/sessions?flow_id=${encodeURIComponent(flowId)}`,{method:'POST'});
      if(!response.ok)throw Error('Não foi possível iniciar a simulação');
      const created=await response.json();
      state.id=created.id;state.key=created.key;state.flowId=flowId;state.model=flow;
      applySession(created.session);
    } catch(error) {showError(error.message);}
    finally {state.busy=false;renderOptions();}
  }
  function applySession(session) {
    state.nodeId=session.node;state.status=session.status;state.fields=session.fields;
    state.messages=session.messages;state.options=session.options;
    render();
  }
  function showError(text){bubble('assistant',`Não foi possível concluir esta operação: ${text}`);}
  async function choose(option) {
    if(state.busy||state.status!=='active')return;
    if(state.live) {
      state.busy=true;renderOptions();
      try {
        const response=await fetch(`/api/sessions/${state.id}/reply`,{
          method:'POST',headers:{'content-type':'application/json','x-session-key':state.key},
          body:JSON.stringify({option_id:option.id})
        });
        const data=await response.json();
        if(!response.ok)throw Error(data.detail?.message||data.detail||'Transição rejeitada');
        applySession(data);
      } catch(error){showError(error.message);}
      finally {state.busy=false;renderOptions();}
      return;
    }
    const flow=state.model;
    state.messages.push({sender:'visitor',content:option.label});
    if(option.field)state.fields[option.field]=option.value;
    state.nodeId=option.next;
    const node=flow.nodes[state.nodeId];
    state.messages.push({sender:'assistant',content:node.text});
    state.status=node.terminal||'active';
    state.options=[...(node.options||[])];
    const priority=flow.global_priority;
    if(state.status==='active'&&priority&&!state.options.some(item=>item.id===priority.id))state.options.push(priority);
    render();
  }
  async function knowledge() {
    const query=$('kb-query').value.trim();if(query.length<2)return;
    const target=$('kb-results');target.replaceChildren();
    let result=[];
    if(state.live){
      try {
        const response=await fetch(`/api/knowledge?q=${encodeURIComponent(query)}`,{cache:'no-store'});
        if(!response.ok)throw Error('Consulta indisponível');
        result=(await response.json()).articles;
      } catch(error){target.append(make('p','empty',`Falha ao consultar a base: ${error.message}`));return;}
    }else{
      const terms=query.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/\W+/).filter(term=>term.length>2);
      result=articles.map(item=>{
        const hay=(item.title+' '+item.tags+' '+item.body).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
        return {...item,score:terms.filter(term=>hay.includes(term)).length};
      }).filter(item=>item.score).sort((a,b)=>b.score-a.score).slice(0,3);
    }
    if(!result.length){target.append(make('p','empty','Nenhum artigo publicado correspondente. Não geramos resposta sem fonte.'));return;}
    for(const item of result){
      const card=make('article','kb-card');
      card.append(make('strong','',item.title),make('p','',item.body),make('small','',`Fonte: ${item.slug}`));target.append(card);
    }
  }
  for(const flow of Object.values(sampleFlows)){
    const button=make('button','scenario-btn');button.dataset.flow=flow.id;button.type='button';
    button.append(make('strong','',flow.title),make('small','',flow.description));
    button.addEventListener('click',()=>start(flow.id));$('scenarios').append(button);
  }
  $('reset').addEventListener('click',()=>start());
  $('kb-form').addEventListener('submit',event=>{event.preventDefault();knowledge();});
  $('text-form').addEventListener('submit',event=>{
    event.preventDefault();const input=$('chat-input');const value=input.value.trim();input.value='';
    if(!value)return;
    if(state.status!=='active'){showError('A simulação terminou. Reinicie para testar outra jornada.');return;}
    if(state.flowId==='servicos'&&/\brecall\b/i.test(value)){
      const option=state.options.find(item=>item.id==='recall');
      if(option)choose(option);else showError('A regra de prioridade está indisponível.');return;
    }
    showError('Esta jornada aceita apenas escolhas previamente definidas. Não envie dados pessoais.');
  });
  staticStart(state.flowId);
  $('kb-query').value='acesso';knowledge();
  (async()=>{
    try {
      const response=await fetch('/api/health',{cache:'no-store'});
      if(!response.ok) return;
      const info=await response.json();
      if(info?.release!=='1.0-rc1')return;
      state.live=true;
      document.querySelector('.chat-footer span').textContent='Teste local persistido no backend. Não envie dados pessoais.';
      await start(state.flowId);await knowledge();
    } catch {/* Offline static mode is intentional for the public website. */}
  })();
})();
