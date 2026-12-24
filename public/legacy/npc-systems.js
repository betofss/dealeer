/* Sistemas locais do mundo NPC. Todas as alterações pertencem ao estado privado do UID autenticado. */
(() => {
  const $ = selector => document.querySelector(selector);
  const money = value => 'R$ ' + Math.round(Number(value) || 0).toLocaleString('pt-BR');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const round = value => Math.round((Number(value) || 0) / 100) * 100;
  const rand = (min, max) => min + Math.random() * (max - min);
  const cars = () => Array.isArray(window.CARS) ? window.CARS : [];
  const state = () => window.S;
  const carById = id => cars().find(car => car.id === id);
  let active = false;
  let tab = 'factions';
  let lastTick = 0;
  let rendering = false;

  const factionSeeds = [
    { id:'liga-premium', name:'Liga Premium', theme:'Luxo e performance', mission:'Negocie três veículos premium', reward:85000, perk:'Bônus de reputação', treasury:180000 },
    { id:'rota-classica', name:'Rota Clássica', theme:'História e modelos icônicos', mission:'Conclua cinco vendas', reward:65000, perk:'Desconto em leilões NPC', treasury:95000 },
    { id:'elite-urbana', name:'Elite Urbana', theme:'Volume e expansão', mission:'Mantenha três veículos no estoque', reward:55000, perk:'Bônus de marketing', treasury:125000 }
  ];
  const npcNames = ['Nina Motors','Turbo Léo','Garagem Sul','Dudu V8','Lia Garage','Box 44','Rota Premium','Pátio Central'];
  const collectibleCatalog = [
    { id:'apartment-01', kind:'Imóvel', name:'Cobertura panorâmica', price:500000, icon:'⌂' },
    { id:'yacht-01', kind:'Iate', name:'Iate executivo', price:1500000, icon:'⛵' },
    { id:'jet-01', kind:'Jato', name:'Jato particular', price:5000000, icon:'✈' },
    { id:'personal-car-01', kind:'Carro pessoal', name:'Esportivo de garagem', price:250000, icon:'🏎' }
  ];

  function ensureWorld() {
    const s = state();
    if (!s || !window.PLAYER_USER?.uid) return null;
    s.world = s.world || {};
    const w = s.world;
    w.factions = Array.isArray(w.factions) && w.factions.length ? w.factions : factionSeeds.map(item => ({...item, members: 12, research: 0}));
    w.contracts = Array.isArray(w.contracts) ? w.contracts : [];
    w.auctions = Array.isArray(w.auctions) ? w.auctions : [];
    w.ads = Array.isArray(w.ads) ? w.ads : [];
    w.log = Array.isArray(w.log) ? w.log : [];
    s.profile = s.profile || { displayName:window.PLAYER_USER.displayName||'Jogador', dealershipName:s.dealershipName||'Garagem 44K', logoUrl:'', description:'Concessionária em evolução.', publicLogbook:true, logbook:[] };
    s.profile.logbook = Array.isArray(s.profile.logbook) ? s.profile.logbook : [];
    w.collectibles = Array.isArray(w.collectibles) ? w.collectibles : [];
    w.membership = w.membership || null;
    w.factionClaims = Array.isArray(w.factionClaims) ? w.factionClaims : [];
    w.bank = w.bank || { creditScore: 600, loan: null, investments: [] };
    w.bank.investments = Array.isArray(w.bank.investments) ? w.bank.investments : [];
    w.business = w.business || { branches: [], specializations: [], employees: [], marketing: 1, lastCycle: new Date().toISOString().slice(0,10) };
    w.business.branches = Array.isArray(w.business.branches) ? w.business.branches : [];
    w.business.specializations = Array.isArray(w.business.specializations) ? w.business.specializations : [];
    w.business.employees = Array.isArray(w.business.employees) ? w.business.employees : [];
    w.rivals = Array.isArray(w.rivals) && w.rivals.length ? w.rivals : npcNames.map((name, index) => ({
      uid:'npc-'+index, name, elo:900+index*170, worth:180000+index*215000,
      sales:8+index*7, salesValue:750000+index*430000, bestSale:95000+index*65000,
      bestProfit:18000+index*12000, stockCount:2+(index%5), npc:true
    }));
    return w;
  }

  function notify(message) {
    const target = $('#toasts');
    if (!target) return;
    const node = document.createElement('div');
    node.className = 'toast';
    node.textContent = message;
    target.append(node);
    setTimeout(() => node.remove(), 4200);
  }

  function addCar(id, cost, extra = {}) {
    const s = state(), car = carById(id);
    if (!s || !car) return false;
    s.stock = Array.isArray(s.stock) ? s.stock : [];
    s.stock.push({ uid:Number(s.nextId)||1, id, cost:Number(cost)||0, condition:0, paint:'Original', ...extra });
    s.nextId = (Number(s.nextId)||1) + 1;
    return true;
  }

  function ensureAuctions() {
    const w = ensureWorld();
    if (!w) return;
    if (w.auctions.some(lot => lot.status === 'open' && lot.endsAt > Date.now())) return;
    const history = w.auctions.filter(lot => lot.status !== 'open').slice(0, 4);
    const pool = cars().filter(car => !['pass','frag','auction'].includes(car.tag) && Number(car.price) >= 90000);
    const shuffled = [...pool].sort(() => Math.random() - .5).slice(0, 3);
    const seized = cars().filter(car => car.tag === 'auction').sort(() => Math.random() - .5)[0];
    if (seized) shuffled.push(seized);
    w.auctions = [...history, ...shuffled.map((car, index) => ({
      id:'npc-lot-'+Date.now()+'-'+index, vehicleId:car.id, vehicleName:car.brand+' '+car.model,
      seller:car.tag==='auction'?'Pátio de apreensões':npcNames[index % npcNames.length], seized:car.tag==='auction', openingBid:round(car.price*.72),
      currentBid:round(car.price*.72), highestBidder:'npc', reserved:0,
      endsAt:Date.now()+90000+index*25000, nextNpcBidAt:Date.now()+12000,
      status:'open', npcBidCount:0
    }))].slice(0, 8);
  }

  function renderTabs() {
    const items = [
      ['factions','Alianças NPC'],['auctions','Leilões NPC'],['contracts','Contratos'],
      ['bank','Banco'],['business','Concessionária'],['collectibles','Colecionáveis'],
      ['ads','Anúncios'],['rivals','Rivais NPC'],['profile','Perfil do jogador']
    ];
    return '<div class="world-tabs">'+items.map(([id,label]) =>
      '<button data-world-tab="'+id+'" class="'+(tab===id?'active':'')+'">'+label+'</button>'
    ).join('')+'</div>';
  }

  function renderFactions() {
    const w=ensureWorld(), s=state();
    return '<h1>Alianças de concessionárias NPC</h1><p>Entre em uma organização controlada por NPCs. A aprovação é automática; tesouraria, pesquisas e missões são independentes da sua conta.</p><div class="world-grid">'+w.factions.map(f => {
      const joined=w.membership===f.id, claimed=w.factionClaims.includes(f.id);
      return '<article class="card world-card"><small>'+esc(f.theme)+'</small><h2>'+esc(f.name)+'</h2><div class="world-metrics"><span><b>'+f.members+'</b><small>MEMBROS NPC</small></span><span><b>'+money(f.treasury)+'</b><small>TESOURARIA</small></span><span><b>'+f.research+'</b><small>PESQUISAS</small></span></div><p><b>Missão:</b> '+esc(f.mission)+'</p><p><b>Benefício:</b> '+esc(f.perk)+'</p>'+(joined
        ? '<span class="badge ok">Membro aprovado</span><div class="row"><button data-world-action="contribute" data-world-id="'+f.id+'">Contribuir R$ 25 mil</button><button data-world-action="research" data-world-id="'+f.id+'">Financiar pesquisa · R$ 75 mil</button></div><button class="primary wide" data-world-action="mission" data-world-id="'+f.id+'" '+(claimed?'disabled':'')+'>'+(claimed?'Missão resgatada':'Concluir missão e receber '+money(f.reward))+'</button>'
        : '<button class="primary wide" data-world-action="join" data-world-id="'+f.id+'" '+(w.membership?'disabled':'')+'>'+(w.membership?'Você já integra uma aliança':'Solicitar entrada · aprovação automática')+'</button>')+'</article>';
    }).join('')+'</div><p class="muted">Seu vínculo atual: '+(w.membership?esc(w.factions.find(f=>f.id===w.membership)?.name||'Aliança'):'nenhum')+' · Tokens: '+(Number(s.factionTokens)||0)+'</p>';
  }

  function renderAuctions() {
    const w=ensureWorld(); ensureAuctions();
    return '<h1>Leilões globais contra NPCs</h1><p>Os lances reservam dinheiro. Se um NPC superar sua oferta, a reserva é devolvida; se você vencer, o veículo entra no seu estoque ao encerrar o lote.</p><div class="world-grid">'+w.auctions.map(lot => {
      const open=lot.status==='open'&&lot.endsAt>Date.now(), player=lot.highestBidder==='player';
      return '<article class="card world-card"><small>LOTE · '+esc(lot.seller)+(lot.seized?' · VEÍCULO APREENDIDO / EXCLUSIVO':'')+'</small><h2>'+esc(lot.vehicleName)+'</h2><div class="world-auction-art">🔨</div><p>Lance atual <b>'+money(lot.currentBid)+'</b></p><p>'+ (player?'<span class="badge ok">Você está vencendo</span>':'<span class="badge">NPC está vencendo</span>')+'</p><p>Encerra em <b>'+Math.max(0,Math.ceil((lot.endsAt-Date.now())/1000))+'s</b></p><button class="primary wide" data-world-action="bid" data-world-id="'+lot.id+'" '+(!open?'disabled':'')+'>Lance mínimo '+money(Math.ceil(lot.currentBid*1.05))+'</button></article>';
    }).join('')+'</div><button data-world-action="refresh-auctions">Atualizar leilões encerrados</button>';
  }

  function renderContracts() {
    const w=ensureWorld(), s=state();
    const available=cars().filter(car=>!['pass','frag','auction'].includes(car.tag)&&Number(car.price)>=50000).slice(0,10);
    return '<h1>Contratos com concessionárias NPC</h1><p>Propostas de compra e venda com decisão simulada do NPC. Compras reservam o valor até a resposta.</p><div class="world-contract-actions"><article class="card"><h2>Comprar de um NPC</h2><p>Escolha um modelo para receber uma proposta de aquisição.</p>'+available.map(car=>'<button data-world-action="contract-buy" data-world-id="'+car.id+'">'+esc(car.brand+' '+car.model)+' · '+money(round(car.price*1.05))+'</button>').join('')+'</article><article class="card"><h2>Vender do seu estoque</h2><p>Os NPCs oferecem entre 80% e 95% do valor de referência.</p>'+((s.stock||[]).filter(item=>!item.auctionOnly).map(item=>{const car=carById(item.id);return car?'<button data-world-action="contract-sell" data-world-id="'+item.uid+'">'+esc(car.brand+' '+car.model)+' · '+money(round(item.cost*.9))+'</button>':'';}).join('')||'<p>Seu estoque negociável está vazio.</p>')+'</article></div><h2>Histórico de contratos</h2>'+w.contracts.slice(0,12).map(c=>'<div class="item"><b>'+esc(c.kind==='buy'?'Compra':'Venda')+' · '+esc(c.vehicleName)+'</b><span>'+money(c.price)+' · '+esc(c.status)+' · '+esc(c.dealer)+'</span></div>').join('');
  }

  function renderBank() {
    const w=ensureWorld(), loan=w.bank.loan;
    return '<h1>Banco da Garagem</h1><p>Crédito e investimentos simulados. Os prazos são acelerados para fins de estudo.</p><div class="world-grid"><article class="card world-card"><small>CRÉDITO</small><h2>Score '+w.bank.creditScore+'</h2><p>Empréstimo ativo: '+(loan?money(loan.balance)+' · vence em '+Math.max(0,Math.ceil((loan.dueAt-Date.now())/1000))+'s':'nenhum')+'</p><div class="row"><button data-world-action="loan" data-world-id="50000" '+(loan?'disabled':'')+'>Solicitar R$ 50 mil</button><button data-world-action="loan" data-world-id="150000" '+(loan?'disabled':'')+'>Solicitar R$ 150 mil</button></div><button class="primary wide" data-world-action="repay" '+(!loan?'disabled':'')+'>Quitar empréstimo '+(loan?money(loan.balance):'')+'</button></article><article class="card world-card"><small>INVESTIMENTOS · 90 SEGUNDOS</small><h2>Faça seu capital render</h2><p>Conservador: menor oscilação. Equilibrado: risco intermediário. Agressivo: maior variação, inclusive perdas.</p><div class="row"><button data-world-action="invest" data-world-id="conservative">R$ 25 mil · Conservador</button><button data-world-action="invest" data-world-id="balanced">R$ 50 mil · Equilibrado</button><button data-world-action="invest" data-world-id="aggressive">R$ 50 mil · Agressivo</button></div></article></div><h2>Carteira de investimentos</h2>'+w.bank.investments.map(i=>'<div class="item"><b>'+esc(i.risk)+' · '+money(i.principal)+'</b><span>'+esc(i.status)+' · '+(i.status==='open'?Math.max(0,Math.ceil((i.maturityAt-Date.now())/1000))+'s':money(i.result||0))+'</span></div>').join('');
  }

  function renderBusiness() {
    const b=ensureWorld().business;
    const upgrades=[
      ['branch','Abrir filial','250.000','Mais receita diária simulada'],
      ['specialization','Especialização premium','100.000','Bônus de negociação'],
      ['employee','Contratar gerente','50.000','Apoio administrativo'],
      ['marketing','Ampliar marketing','75.000','Aumenta a procura dos anúncios']
    ];
    return '<h1>Minha concessionária</h1><p>Amplie sua estrutura. As operações simuladas são aplicadas ao seu patrimônio individual.</p><div class="world-metrics"><span><b>'+b.branches.length+'</b><small>FILIAIS</small></span><span><b>'+b.specializations.length+'</b><small>ESPECIALIZAÇÕES</small></span><span><b>'+b.employees.length+'</b><small>GERENTES</small></span><span><b>Nível '+b.marketing+'</b><small>MARKETING</small></span></div><div class="world-grid">'+upgrades.map(([id,label,cost,desc])=>'<article class="card world-card"><h2>'+label+'</h2><p>'+desc+'</p><b>R$ '+cost+'</b><button class="primary wide" data-world-action="upgrade" data-world-id="'+id+'">Adquirir melhoria</button></article>').join('')+'</div>';
  }

  function renderCollectibles() {
    const w=ensureWorld();
    return '<h1>Mercado de colecionáveis</h1><p>Imóveis, iates, jatos e veículos pessoais são itens de coleção, não veículos de estoque comercial.</p><div class="world-grid">'+collectibleCatalog.map(item=>{
      const owned=w.collectibles.some(x=>x.id===item.id);
      return '<article class="card world-card"><div class="world-auction-art">'+item.icon+'</div><small>'+esc(item.kind)+'</small><h2>'+esc(item.name)+'</h2><b>'+money(item.price)+'</b><button class="primary wide" data-world-action="collectible" data-world-id="'+item.id+'" '+(owned?'disabled':'')+'>'+(owned?'Já adquirido':'Comprar com caixa')+'</button></article>';
    }).join('')+'</div><h2>Sua coleção</h2>'+w.collectibles.map(item=>'<div class="item"><b>'+esc(item.name)+'</b><span>'+esc(item.kind)+' · '+money(item.price)+'</span></div>').join('');
  }

  function renderAds() {
    const w=ensureWorld(), s=state();
    return '<h1>Anúncios dos seus veículos</h1><p>Publique veículos para compradores NPC. O fechamento pode render de 80% a 150% do custo: a pior liquidação representa até 20% de prejuízo.</p><div class="world-contract-actions"><article class="card"><h2>Veículos disponíveis</h2>'+((s.stock||[]).filter(item=>!item.auctionOnly&&!w.ads.some(ad=>ad.vehicleUid===item.uid&&ad.status==='open')).map(item=>{const car=carById(item.id);return car?'<div class="item"><b>'+esc(car.brand+' '+car.model)+'</b><span>'+money(item.cost)+' · '+ '<button data-world-action="advertise" data-world-id="'+item.uid+'">Publicar anúncio</button></span></div>':'';}).join('')||'<p>Não há veículos livres para anunciar.</p>')+'</article><article class="card"><h2>Anúncios ativos</h2>'+w.ads.map(ad=>'<div class="item"><b>'+esc(ad.vehicleName)+'</b><span>'+money(ad.askingPrice)+' · '+esc(ad.status)+(ad.status==='open'?' · '+Math.max(0,Math.ceil((ad.endsAt-Date.now())/1000))+'s':' · recebido '+money(ad.received||0))+'</span></div>').join('')+'</article></div>';
  }


  function logActivity(message) {
    const s=state(), w=ensureWorld();
    if(!s||!w)return;
    const entry={at:Date.now(),text:String(message).slice(0,180)};
    w.log.unshift(entry);w.log=w.log.slice(0,30);
    s.profile=s.profile||{displayName:window.PLAYER_USER?.displayName||'Jogador',dealershipName:'Garagem 44K',publicLogbook:true,logbook:[]};
    s.profile.logbook=Array.isArray(s.profile.logbook)?s.profile.logbook:[];
    s.profile.logbook.unshift(entry);s.profile.logbook=s.profile.logbook.slice(0,30);
  }
  function renderProfile() {
    const s=state(),p=s.profile||{},w=ensureWorld();
    const logo=/^https?:\/\//i.test(p.logoUrl||'')?'<img class="world-profile-logo" src="'+esc(p.logoUrl)+'" alt="Logo da concessionária">':'<div class="world-profile-logo-placeholder">44K</div>';
    const board=(window.DEALER_LEADERBOARD||[]).filter(x=>x.uid!==window.PLAYER_USER?.uid&&x.publicLogbook!==false).slice(0,8);
    return '<div class="world-profile-hero">'+logo+'<div><small>PERFIL DO JOGADOR</small><h2>'+esc(p.dealershipName||s.dealershipName||'Garagem 44K')+'</h2><p>'+esc(p.description||'Concessionária em evolução.')+'</p><span>'+esc(p.displayName||window.PLAYER_USER?.displayName||'Jogador')+'</span></div></div><form id="world-profile-form" class="card world-profile-form"><h2>Identidade da concessionária</h2><label>Nome da concessionária<input name="dealershipName" maxlength="32" value="'+esc(p.dealershipName||s.dealershipName||'Garagem 44K')+'" required></label><label>Nome público do jogador<input name="displayName" maxlength="24" value="'+esc(p.displayName||window.PLAYER_USER?.displayName||'Jogador')+'"></label><label>Logo (URL HTTPS)<input name="logoUrl" type="url" value="'+esc(p.logoUrl||'')+'" placeholder="https://..."></label><label>Apresentação<textarea name="description" maxlength="240">'+esc(p.description||'Concessionária em evolução.')+'</textarea></label><label class="option"><input type="checkbox" name="publicLogbook" '+(p.publicLogbook===false?'':'checked')+'><span><b>Compartilhar histórico no ranking</b><br><small>Outros jogadores autenticados poderão ver os últimos registros.</small></span></label><button class="primary" type="submit">Salvar perfil</button></form><div class="world-metrics"><span><b>'+money(s.cash)+'</b><small>CAIXA</small></span><span><b>'+money((Number(s.cash)||0)+(s.stock||[]).reduce((n,x)=>n+(Number(x.cost)||0),0))+'</b><small>PATRIMÔNIO</small></span><span><b>'+Number(s.sold||0)+'</b><small>VENDAS</small></span><span><b>'+((s.stock||[]).length)+'</b><small>VEÍCULOS</small></span></div><h2>Histórico da sua garagem</h2>'+((p.logbook||[]).map(entry=>'<div class="item"><b>'+esc(entry.text)+'</b><span>'+new Date(entry.at).toLocaleString('pt-BR')+'</span></div>').join('')||'<p>Nenhuma atividade registrada ainda.</p>')+'<h2>Concessionárias de outros jogadores</h2>'+board.map(x=>'<div class="item"><b>'+((/^https?:\\/\\//i.test(x.logoUrl||''))?'<img class="world-mini-logo" src="'+esc(x.logoUrl)+'" alt=""> ':'')+esc(x.dealerName||x.displayName||'Concessionária')+'</b><span>'+esc(x.displayName||'Jogador')+' · '+Number(x.elo||0)+' ELO<br>'+((Array.isArray(x.logbook)?x.logbook.slice(0,3):[]).map(entry=>esc(entry.text)).join(' · ')||esc(x.description||'Sem registros públicos.'))+'</span></div>').join('');
  }
\n  function renderRivals() {
    const w=ensureWorld(), s=state();
    const player={name:window.PLAYER_USER?.displayName||window.PLAYER_USER?.email?.split('@')[0]||'Sua garagem',elo:Number(s.elo)||1000,worth:(Number(s.cash)||0)+(s.stock||[]).reduce((sum,item)=>sum+(Number(item.cost)||0),0),sales:Number(s.sold)||0,you:true};
    const rows=[...w.rivals,player].sort((a,b)=>Number(b.elo)-Number(a.elo));
    return '<h1>Rivais de concessionárias NPC</h1><p>O mundo competitivo é simulado por concessionárias controladas pelo jogo. Jogadores reais aparecem no ranking compartilhado quando publicam sua pontuação.</p><div class="world-rivals">'+rows.map((r,index)=>'<div class="rank-row '+(r.you?'you':'')+'"><b>#'+(index+1)+'</b><span class="rank-avatar">'+esc(r.name.slice(0,1))+'</span><span>'+esc(r.name)+(r.you?'<small>Sua concessionária</small>':'<small>Concorrente NPC</small>')+'</span><strong>'+Number(r.elo)+' ELO</strong><em>'+money(r.worth)+'</em></div>').join('')+'</div>';
  }

  function renderWorld() {
    if (rendering || !active || !$('#main')) return;
    rendering=true;
    const content = ({
      factions:renderFactions, auctions:renderAuctions, contracts:renderContracts,
      bank:renderBank, business:renderBusiness, collectibles:renderCollectibles,
      ads:renderAds, rivals:renderRivals, profile:renderProfile
    }[tab] || renderFactions)();
    $('#main').innerHTML='<div class="world-page"><div class="world-heading"><small>GARAGEM 44K · ECONOMIA NPC</small><div class="row between"><h1>Mundo da garagem</h1><button data-world-action="back">Voltar ao jogo</button></div></div>'+renderTabs()+content+'</div>';
    rendering=false;
  }

  function ensureNav() {
    const nav=$('#nav');
    if (!nav || nav.querySelector('[data-world-nav]')) return;
    const button=document.createElement('button');
    button.className='nav';
    button.dataset.worldNav='1';
    button.textContent='🌐 Mundo NPC';
    nav.append(button);
  }

  function joinFaction(id) {
    const w=ensureWorld(), f=w.factions.find(item=>item.id===id);
    if (!f || w.membership) return;
    w.membership=id; f.members++; logActivity('Entrada aprovada na aliança '+f.name+'.'); notify('Entrada aprovada automaticamente em '+f.name+'.');
  }
  function contribute(id) {
    const s=state(), w=ensureWorld(), f=w.factions.find(item=>item.id===id);
    if (!f || s.cash<25000) return notify('Caixa insuficiente para contribuir.');
    s.cash-=25000; f.treasury+=25000; logActivity('Contribuição de R$ 25 mil para '+f.name+'.'); notify('Contribuição registrada na tesouraria.');
  }
  function research(id) {
    const s=state(), w=ensureWorld(), f=w.factions.find(item=>item.id===id);
    if (!f || s.cash<75000) return notify('Caixa insuficiente para financiar a pesquisa.');
    s.cash-=75000; f.treasury+=75000; f.research++; (s.factionTokens=s.factionTokens||0); s.factionTokens++; logActivity('Pesquisa financiada na aliança '+f.name+'.');
    notify('Pesquisa da aliança avançou um nível.');
  }
  function mission(id) {
    const s=state(), w=ensureWorld(), f=w.factions.find(item=>item.id===id);
    if (!f || w.membership!==id || w.factionClaims.includes(id)) return;
    const done=id==='liga-premium' ? s.stock.some(item=>(carById(item.id)?.price||0)>=300000) : id==='rota-classica' ? Number(s.sold)>=5 : (s.stock||[]).length>=3;
    if (!done) return notify('Missão ainda não concluída. Confira o objetivo da aliança.');
    s.cash+=f.reward; s.factionTokens=(Number(s.factionTokens)||0)+1;
    s.factionBadges=Array.isArray(s.factionBadges)?s.factionBadges:[];
    s.factionBadges.push('crest-'+id); w.factionClaims.push(id);
    logActivity('Missão da aliança '+f.name+' concluída.'); notify('Missão concluída! '+money(f.reward)+' e um token foram creditados.');
  }

  function bid(id) {
    const s=state(), w=ensureWorld(), lot=w.auctions.find(item=>item.id===id);
    if (!lot || lot.status!=='open' || lot.endsAt<=Date.now()) return notify('Este lote já foi encerrado.');
    const amount=Math.ceil(lot.currentBid*1.05), old=lot.highestBidder==='player'?Number(lot.reserved)||0:0;
    if (s.cash < amount-old) return notify('Caixa insuficiente para reservar o lance.');
    s.cash-=amount-old; lot.currentBid=amount; lot.highestBidder='player'; lot.reserved=amount; lot.nextNpcBidAt=Date.now()+12000;
    logActivity('Lance reservado no lote '+lot.vehicleName+' por '+money(amount)+'.'); notify('Lance reservado. Aguarde a disputa com os NPCs.');
  }

  function createContract(kind,id) {
    const s=state(), w=ensureWorld(), dealer=npcNames[Math.floor(Math.random()*npcNames.length)];
    let car, item, price;
    if (kind==='buy') {
      car=carById(id); if (!car) return;
      price=round(car.price*rand(1.02,1.08));
      if (s.cash<price) return notify('Caixa insuficiente para reservar esta compra.');
      s.cash-=price;
    } else {
      item=(s.stock||[]).find(x=>Number(x.uid)===Number(id)); car=item&&carById(item.id);
      if (!item||!car) return;
      price=round(Math.max(item.cost*.8,item.cost*rand(.82,.95)));
    }
    w.contracts.unshift({
      id:'npc-contract-'+Date.now()+'-'+Math.floor(Math.random()*9999),
      kind, vehicleId:car.id, vehicleName:car.brand+' '+car.model, vehicleUid:item?.uid||null,
      price, cost:item?.cost||0, dealer, status:'aguardando resposta', npcDecision:Math.random()<.8?'accepted':'rejected',
      expiresAt:Date.now()+45000, reserved:kind==='buy'?price:0
    });
    logActivity('Contrato de '+(kind==='buy'?'compra':'venda')+' enviado a '+dealer+' para '+car.brand+' '+car.model+'.'); notify('Contrato enviado para '+dealer+'.');
  }

  function respondContract(id, accept) {
    const s=state(), w=ensureWorld(), contract=w.contracts.find(item=>item.id===id);
    if (!contract || contract.status!=='aguardando resposta') return;
    const accepted=accept && contract.npcDecision==='accepted' && contract.expiresAt>Date.now();
    if (contract.kind==='buy') {
      if (accepted) addCar(contract.vehicleId,contract.price,{npcContractPurchase:true});
      else s.cash+=Number(contract.reserved)||0;
    } else if (accepted) {
      const index=(s.stock||[]).findIndex(item=>Number(item.uid)===Number(contract.vehicleUid));
      if (index<0) return notify('O veículo não está mais no estoque.');
      s.stock.splice(index,1); s.cash+=contract.price; s.profit=(Number(s.profit)||0)+(contract.price-(Number(contract.cost)||0));
      s.sold=(Number(s.sold)||0)+1; s.soldValue=(Number(s.soldValue)||0)+contract.price; s.bestSale=Math.max(Number(s.bestSale)||0,contract.price);
    }
    contract.status=accepted?'concluído':'recusado';
    contract.reserved=0;
    if(accepted)logActivity('Contrato concluído com '+contract.dealer+': '+contract.vehicleName+'.'); notify(accepted?'Contrato concluído e transferência realizada.':'Contrato recusado; reservas devolvidas quando aplicável.');
  }

  function requestLoan(amount) {
    const s=state(), bank=ensureWorld().bank;
    if (bank.loan) return notify('Quite o empréstimo atual antes de solicitar outro.');
    if (amount>Math.max(50000,(Number(s.cash)||0)*2)) return notify('Valor acima do limite de crédito atual.');
    const interest=bank.creditScore>=750?.08:bank.creditScore>=650?.12:.16;
    s.cash+=amount;
    bank.loan={principal:amount,balance:Math.round(amount*(1+interest)),interest,dueAt:Date.now()+300000};
    logActivity('Empréstimo de '+money(amount)+' contratado no banco.'); notify('Empréstimo aprovado. Juros simulados de '+Math.round(interest*100)+'%.');
  }
  function repayLoan() {
    const s=state(), bank=ensureWorld().bank, loan=bank.loan;
    if (!loan) return;
    if (s.cash<loan.balance) return notify('Caixa insuficiente para quitar o empréstimo.');
    s.cash-=loan.balance; bank.loan=null; bank.creditScore=Math.min(850,bank.creditScore+15); logActivity('Empréstimo quitado no banco.');
    notify('Empréstimo quitado. Seu score melhorou.');
  }
  function invest(risk) {
    const s=state(), bank=ensureWorld().bank;
    const amount=risk==='conservative'?25000:50000;
    if (s.cash<amount) return notify('Caixa insuficiente para investir.');
    s.cash-=amount;
    bank.investments.unshift({id:'investment-'+Date.now(),principal:amount,risk,maturityAt:Date.now()+90000,status:'open',result:0}); logActivity('Investimento '+risk+' iniciado com '+money(amount)+'.');
    notify('Investimento iniciado. Resultado em 90 segundos.');
  }

  function upgrade(id) {
    const s=state(), b=ensureWorld().business;
    const costs={branch:250000,specialization:100000,employee:50000,marketing:75000}, cost=costs[id];
    if (!cost || s.cash<cost) return notify('Caixa insuficiente para esta melhoria.');
    s.cash-=cost;
    if (id==='branch') b.branches.push({id:'branch-'+Date.now(),name:'Filial '+(b.branches.length+1),level:1});
    if (id==='specialization') b.specializations.push('Vendas premium');
    if (id==='employee') b.employees.push({id:'manager-'+Date.now(),role:'Gerente',hiredAt:Date.now()});
    if (id==='marketing') b.marketing=Math.min(10,(Number(b.marketing)||1)+1);
    logActivity('Melhoria da concessionária adquirida: '+id+'.'); notify('Melhoria da concessionária adquirida.');
  }

  function buyCollectible(id) {
    const s=state(), w=ensureWorld(), item=collectibleCatalog.find(x=>x.id===id);
    if (!item || w.collectibles.some(x=>x.id===id)) return;
    if (s.cash<item.price) return notify('Caixa insuficiente para este colecionável.');
    s.cash-=item.price; w.collectibles.push({...item,acquiredAt:Date.now()}); logActivity('Colecionável adquirido: '+item.name+'.');
    notify(item.name+' adicionado à coleção.');
  }

  function advertise(uid) {
    const s=state(), w=ensureWorld(), item=(s.stock||[]).find(x=>Number(x.uid)===Number(uid));
    if (!item || item.auctionOnly || w.ads.some(ad=>ad.vehicleUid===item.uid&&ad.status==='open')) return;
    const car=carById(item.id); if (!car) return;
    w.ads.unshift({id:'ad-'+Date.now(),vehicleUid:item.uid,vehicleId:item.id,vehicleName:car.brand+' '+car.model,askingPrice:round(item.cost*1.1),cost:item.cost,endsAt:Date.now()+60000,status:'open'}); logActivity('Anúncio publicado: '+car.brand+' '+car.model+'.');
    notify('Anúncio publicado. Compradores NPC analisarão a oferta.');
  }

  function tickWorld() {
    if (!window.PLAYER_USER?.uid) return;
    const w=ensureWorld(), s=state(), now=Date.now();
    if (!w || now-lastTick<4500) return;
    lastTick=now;
    let changed=false;
    w.auctions.forEach(lot=>{
      if (lot.status!=='open') return;
      if (now>=lot.endsAt) {
        if (lot.highestBidder==='player') {
          addCar(lot.vehicleId,lot.currentBid,{npcAuctionPurchase:true,auctionOnly:carById(lot.vehicleId)?.tag==='auction'});
          lot.status='vencido por você'; logActivity('Leilão vencido: '+lot.vehicleName+' por '+money(lot.currentBid)+'.');
          notify('Leilão vencido! '+lot.vehicleName+' foi transferido para seu estoque.');
        } else lot.status='arrematado por NPC';
        lot.reserved=0; changed=true; return;
      }
      if (now>=lot.nextNpcBidAt) {
        if (Math.random()<.55) {
          if (lot.highestBidder==='player') s.cash+=(Number(lot.reserved)||0);
          lot.currentBid=Math.ceil(lot.currentBid*1.05);
          lot.highestBidder='npc'; lot.reserved=0; lot.npcBidCount++;
        }
        lot.nextNpcBidAt=now+12000;
        changed=true;
      }
    });
    w.contracts.forEach(contract=>{
      if(contract.status==='aguardando resposta'&&now>=contract.expiresAt){
        if(contract.kind==='buy')s.cash+=Number(contract.reserved)||0;
        contract.reserved=0;contract.status='expirado';changed=true;
      }
    });
    w.ads.forEach(ad=>{
      if(ad.status!=='open'||now<ad.endsAt)return;
      const index=(s.stock||[]).findIndex(item=>Number(item.uid)===Number(ad.vehicleUid));
      if(index<0){ad.status='cancelado';changed=true;return;}
      const item=s.stock[index], multiplier=rand(.8,1.5), received=round(Math.max(item.cost*.8,item.cost*multiplier));
      s.stock.splice(index,1);s.cash+=received;s.profit=(Number(s.profit)||0)+(received-item.cost);s.sold=(Number(s.sold)||0)+1;
      s.soldValue=(Number(s.soldValue)||0)+received;s.bestSale=Math.max(Number(s.bestSale)||0,received);
      ad.received=received;ad.multiplier=multiplier;ad.status='vendido';changed=true;
      logActivity('Anúncio vendido: '+ad.vehicleName+' por '+money(received)+'.'); notify('Anúncio vendido por '+money(received)+'. Resultado: '+money(received-item.cost)+'.');
    });
    w.bank.investments.forEach(investment=>{
      if(investment.status!=='open'||now<investment.maturityAt)return;
      const outcomes=investment.risk==='conservative'?[.03,.01,-.01]:investment.risk==='balanced'?[.08,.02,-.05]:[.20,.05,-.12];
      const weights=investment.risk==='conservative'?[.55,.35,.10]:investment.risk==='balanced'?[.45,.35,.20]:[.40,.30,.30];
      const roll=Math.random(),result=roll<weights[0]?outcomes[0]:roll<weights[0]+weights[1]?outcomes[1]:outcomes[2];
      investment.result=round(investment.principal*(1+result));investment.status='liquidado';s.cash+=investment.result;changed=true;
      notify('Investimento liquidado: '+money(investment.result)+'.');
    });
    if(w.bank.loan&&now>w.bank.loan.dueAt){w.bank.loan.balance=Math.round(w.bank.loan.balance*1.03);w.bank.loan.dueAt=now+180000;w.bank.creditScore=Math.max(300,w.bank.creditScore-10);changed=true;}
    const today=new Date().toISOString().slice(0,10);
    if(w.business.lastCycle!==today){
      const revenue=w.business.branches.length*5000, payroll=w.business.employees.length*2000;
      s.cash=Math.max(0,(Number(s.cash)||0)+revenue-payroll);
      w.business.lastCycle=today;changed=true;
    }
    if(changed)window.render?.();
  }

  function handleAction(action,id) {
    const s=state();
    if (!s || !window.PLAYER_USER?.uid) return;
    if (action==='back') { active=false; window.render?.(); return; }
    if (action==='join') joinFaction(id);
    if (action==='contribute') contribute(id);
    if (action==='research') research(id);
    if (action==='mission') mission(id);
    if (action==='bid') bid(id);
    if (action==='refresh-auctions') { ensureAuctions(); }
    if (action==='contract-buy') createContract('buy',id);
    if (action==='contract-sell') createContract('sell',id);
    if (action==='contract-accept') respondContract(id,true);
    if (action==='contract-reject') respondContract(id,false);
    if (action==='loan') requestLoan(Number(id));
    if (action==='repay') repayLoan();
    if (action==='invest') invest(id);
    if (action==='upgrade') upgrade(id);
    if (action==='collectible') buyCollectible(id);
    if (action==='advertise') advertise(id);
    window.render?.();
  }

  function injectContractControls() {
    const w=ensureWorld();
    if (!w || tab!=='contracts') return;
    const root=$('#main');
    if (!root) return;
    const pending=w.contracts.filter(c=>c.status==='aguardando resposta');
    if (!pending.length) return;
    const list=document.createElement('section');
    list.className='world-contract-pending';
    list.innerHTML='<h2>Respostas pendentes</h2>'+pending.map(c=>'<div class="item"><b>'+esc(c.vehicleName)+' · '+money(c.price)+'</b><span>'+esc(c.dealer)+' <button data-world-action="contract-accept" data-world-id="'+c.id+'">Aceitar</button> <button data-world-action="contract-reject" data-world-id="'+c.id+'">Recusar</button></span></div>').join('');
    root.append(list);
  }

  const baseRender=window.render;
  if (typeof baseRender==='function') {
    window.render=function(...args) {
      const result=baseRender.apply(this,args);
      ensureNav();
      if (active) { renderWorld(); injectContractControls(); }
      return result;
    };
  }

  document.addEventListener('submit', event=>{
    const form=event.target;
    if(!form || form.id!=='world-profile-form')return;
    event.preventDefault();
    const s=state(), values=Object.fromEntries(new FormData(form).entries());
    const logoUrl=String(values.logoUrl||'').trim();
    if(logoUrl && !/^https:\/\//i.test(logoUrl)){notify('Use uma URL HTTPS para a logo.');return;}
    s.profile={...(s.profile||{}),dealershipName:String(values.dealershipName||'Garagem 44K').trim().slice(0,32),displayName:String(values.displayName||'Jogador').trim().slice(0,24),logoUrl,description:String(values.description||'').trim().slice(0,240),publicLogbook:form.elements.publicLogbook.checked,logbook:s.profile?.logbook||[]};
    s.dealershipName=s.profile.dealershipName;
    logActivity('Perfil da concessionária atualizado.');
    notify('Perfil salvo na sua conta.');
    window.render?.();
  });
  document.addEventListener('click', event=>{
    const target=event.target;
    if (!target || typeof target.closest!=='function') return;
    const nav=target.closest('[data-world-nav]');
    if (nav) { event.preventDefault(); active=true; tab='factions'; renderWorld(); return; }
    const tabButton=target.closest('[data-world-tab]');
    if (tabButton) { tab=tabButton.dataset.worldTab; renderWorld(); return; }
    const action=target.closest('[data-world-action]');
    if (action) { event.preventDefault(); handleAction(action.dataset.worldAction,action.dataset.worldId); return; }
    if (target.closest('#nav button.nav') && active) {
      active=false;
      setTimeout(ensureNav,0);
    }
  }, true);

  window.G44_LOG_ACTIVITY=logActivity;\n  window.__G44_WORLD_RESET=()=>{active=false;tab='factions';};
  setInterval(tickWorld,5000);
  setInterval(()=>{
    if(active && window.PLAYER_USER?.uid && $('#main') && !$('#main').querySelector('.world-page'))renderWorld();
    ensureNav();
  },1200);
})();
