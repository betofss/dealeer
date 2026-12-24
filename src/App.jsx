import { useEffect, useState } from 'react';
import {
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, updateProfile, sendPasswordResetEmail
} from 'firebase/auth';
import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ArrowRight, CarFront, Gauge, ShieldCheck, Trophy, ChevronLeft, ChevronRight,
  Eye, Sparkles
} from 'lucide-react';
import { auth, db, firebaseConfigured } from './firebase';
import { initialGame } from './gameData';
import Game from './Game';

const cover = 'https://res.cloudinary.com/x3tzayel/image/upload/v1798130467/Captura_de_tela_2026-12-24_133910.png';

const introSlides = [
  {
    title: 'Mais que vender carros. Construa um legado.',
    text: 'Assuma o comando da sua concessionária e transforme decisões inteligentes em patrimônio.',
    image: 'https://res.cloudinary.com/x3tzayel/image/upload/v1798130466/Captura_de_tela_2026-12-24_133925.png'
  },
  {
    title: 'Um mercado que nunca para.',
    text: 'Encontre oportunidades, negocie com clientes e concorra com concessionárias controladas por inteligência artificial.',
    image: 'https://res.cloudinary.com/x3tzayel/image/upload/v1798130465/Captura_de_tela_2026-12-24_133937.png'
  },
  {
    title: 'Sua garagem. Suas decisões.',
    text: 'Evolua, monte sua coleção, participe de eventos e conquiste seu espaço no mercado automotivo.',
    image: 'https://res.cloudinary.com/x3tzayel/image/upload/v1798130465/Captura_de_tela_2026-12-24_133950.png'
  }
];

const tutorialSlides = [
  ['Conheça sua central de vendas', 'Analise o perfil do cliente, os requisitos do veículo e a margem possível antes de iniciar uma negociação.', 'https://res.cloudinary.com/x3tzayel/image/upload/v1798130637/Captura_de_tela_2026-12-24_134340.png'],
  ['Recuse propostas que não fazem sentido', 'Você não precisa aceitar toda oportunidade. Recusar uma proposta ruim protege o caixa da sua concessionária.', 'https://res.cloudinary.com/x3tzayel/image/upload/v1798130725/773d12c9-fbfc-43c8-aa5c-6ad1c06b8eb6.png'],
  ['Aceite oportunidades com potencial', 'Uma proposta compatível pode iniciar uma negociação lucrativa e ampliar seu estoque.', 'https://res.cloudinary.com/x3tzayel/image/upload/v1798130832/74de584c-6564-4964-adf3-768090c68c12.png'],
  ['Sua concessionária em um só lugar', 'O painel reúne capital, patrimônio, recursos, nível e os próximos objetivos.', 'https://res.cloudinary.com/x3tzayel/image/upload/v1798130887/24867978-db5d-408d-8bf8-fa3ebe27f4cc.png'],
  ['Acompanhe sua evolução', 'Vendas, lucro, reputação e patrimônio ajudam a liberar novos níveis e oportunidades.', 'https://res.cloudinary.com/x3tzayel/image/upload/v1798130942/dc3bf872-46f5-42f5-9437-5d92512d32a3.png'],
  ['Explore o mercado', 'Navegue pelas categorias, compare preços e encontre veículos adequados ao seu orçamento.', 'https://res.cloudinary.com/x3tzayel/image/upload/v1798130974/b9f0833b-b920-4f76-8a24-eda1202052ac.png'],
  ['Compare veículos e fichas técnicas', 'Consulte ano, potência, carroceria, preço e outros detalhes antes de comprar.', 'https://res.cloudinary.com/x3tzayel/image/upload/v1798131030/e862b96a-293c-4742-8e97-e3930ee09a46.png'],
  ['Organize seu estoque', 'Cada veículo adquirido fica associado à sua conta e pode ser negociado individualmente.', 'https://res.cloudinary.com/x3tzayel/image/upload/v1798131076/63b840ff-4a75-447f-8ccd-d9875f7b206f.png'],
  ['Desbloqueie veículos especiais', 'CarPass, exclusivos e modelos super premium ampliam as possibilidades de coleção.', 'https://res.cloudinary.com/x3tzayel/image/upload/v1798131116/8ead9029-45b4-4aff-b7b6-545c779805dd.png'],
  ['Cuide da apresentação dos veículos', 'A estética e a condição do carro influenciam sua valorização e o resultado das negociações.', 'https://res.cloudinary.com/x3tzayel/image/upload/v1798131182/082d5f12-35f3-4c74-aa03-799acbb8c636.png'],
  ['Administre seus recursos', 'Use a loja para adquirir recursos e itens virtuais. Todas as compras são simulações, sem cobrança real.', 'https://res.cloudinary.com/x3tzayel/image/upload/v1798131480/e216d540-4bfe-465e-81fc-28e2ffa76313.png'],
  ['Monte sua equipe', 'Funcionários apoiam a operação e geram custos recorrentes que precisam caber no orçamento.', 'https://res.cloudinary.com/x3tzayel/image/upload/v1798131532/c7406e6d-182c-4348-bacd-b7943d7a335b.png'],
  ['Não perca as contas a pagar', 'Acompanhe despesas e salários para manter a concessionária financeiramente saudável.', 'https://res.cloudinary.com/x3tzayel/image/upload/v1798131561/f8ef3a39-5fa3-4413-aa01-34e7d930ce2a.png'],
  ['Dispute posições no ranking', 'Sua progressão será comparada com concessionárias rivais controladas por NPCs.', 'https://res.cloudinary.com/x3tzayel/image/upload/v1798131584/27f6ae78-b53e-40e7-b100-ed54feaa7320.png'],
  ['Participe de eventos e conquistas', 'Desafios e temporadas oferecem metas extras para evoluir e conquistar recompensas.', 'https://res.cloudinary.com/x3tzayel/image/upload/v1798131621/6d560701-9306-4e12-859a-e10eba2f8a6a.png']
];

const createGameState = () => window.createFreshPlayerState?.() || initialGame;

function freshProfile(user, name) {
  return {
    uid: user.uid,
    email: user.email || '',
    displayName: name || user.displayName || 'Gerente',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    onboarding: { completed: true, step: tutorialSlides.length },
    game: createGameState()
  };
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [profile, setProfile] = useState(null);
  const [game, setGame] = useState(initialGame);
  const [entryStage, setEntryStage] = useState(() => {
    try { return localStorage.getItem('g44-introduction-complete') === '1' ? 'auth' : 'landing'; }
    catch { return 'landing'; }
  });
  const [walkthroughIndex, setWalkthroughIndex] = useState(0);
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!auth) { setAuthReady(true); return undefined; }
    return onAuthStateChanged(auth, next => {
      setUser(next);
      setAuthReady(true);
      if (!next) {
        setProfile(null);
        setProfileReady(true);
        // Visitantes novos precisam concluir apresentação e tutorial antes do login.
        try {
          setEntryStage(localStorage.getItem('g44-introduction-complete') === '1' ? 'auth' : 'landing');
        } catch {
          setEntryStage('landing');
        }
      }
    });
  }, []);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      if (!authReady) return;
      if (!user) { setProfile(null); setProfileReady(true); return; }
      setProfileReady(false);
      setError('');
      try {
        const ref = doc(db, 'users', user.uid);
        let snapshot = await getDoc(ref);
        if (!snapshot.exists()) {
          const created = freshProfile(user, user.displayName);
          await setDoc(ref, created, { merge: true });
          snapshot = await getDoc(ref);
        }
        if (!active) return;
        if (!snapshot.exists()) throw new Error('O perfil não foi criado no Firestore.');
        const data = snapshot.data() || {};
        const loadedGame = data.game || createGameState();
        setProfile(data);
        setGame(loadedGame);
        try {
          const board = await getDocs(collection(db, 'leaderboard'));
          window.DEALER_LEADERBOARD = board.docs.map(item => item.data());
        } catch (boardError) {
          console.warn('Ranking público indisponível; o jogo continuará normalmente.', boardError);
          window.DEALER_LEADERBOARD = [];
        }
        setEntryStage('game');
        try { localStorage.setItem('g44-introduction-complete', '1'); } catch {}
      } catch (exception) {
        if (active) {
          setProfile(null);
          setError(exception.code === 'permission-denied'
            ? 'O Firestore negou o acesso ao perfil. Confira se as regras publicadas permitem que cada jogador leia e grave users/{uid}.'
            : exception.message || 'Não foi possível carregar o progresso da sua conta.');
        }
      } finally {
        if (active) setProfileReady(true);
      }
    }
    loadProfile();
    return () => { active = false; };
  }, [user, authReady]);

  async function saveGame(next) {
    setGame(next);
    if (!user || !db) return;
    try {
      await setDoc(doc(db, 'users', user.uid), {
        game: next,
        updatedAt: serverTimestamp()
      }, { merge: true });
      const stock = Array.isArray(next.stock) ? next.stock : [];
      const worth = Math.max(0, Number(next.cash) || 0) + stock.reduce((sum, item) => sum + Math.max(0, Number(item.cost) || 0), 0);
      const sales = Math.max(0, Number(next.sold) || 0);
      const profit = Math.max(0, Number(next.profit) || 0);
      const elo = Math.max(600, Number(next.elo) || 1000);
      const points = Math.max(0, Math.floor(profit + sales * 2500));
      const division = elo >= 2400 ? 'Global' : elo >= 2100 ? 'Diamante' : elo >= 1800 ? 'Platina' : elo >= 1500 ? 'Ouro' : elo >= 1200 ? 'Prata' : 'Bronze';
      const playerName = next.profile?.displayName || user.displayName || user.email?.split('@')[0] || 'Jogador';
      try {
        await setDoc(doc(db, 'leaderboard', user.uid), {
          uid: user.uid, name: playerName, displayName: playerName, dealerName: next.profile?.dealershipName || next.dealershipName || playerName,
          logoUrl: next.profile?.logoUrl || '', description: next.profile?.description || '',
          publicLogbook: next.profile?.publicLogbook !== false,
          logbook: next.profile?.publicLogbook === false ? [] : (Array.isArray(next.profile?.logbook) ? next.profile.logbook.slice(0, 30) : []),
          division, points, elo, worth, sales, salesValue: Math.max(0, Number(next.soldValue) || 0),
          bestSale: Math.max(0, Number(next.bestSale) || 0), bestProfit: Math.max(0, Number(next.best) || 0),
          stockCount: stock.length, updatedAt: serverTimestamp()
        }, { merge: true });
      } catch (rankingError) {
        console.warn('O progresso foi salvo, mas a atualização do ranking falhou.', rankingError);
      }
      window.PLAYER_CLOUD_STATUS = 'Progresso salvo na nuvem.';
    } catch (exception) {
      console.error('Não foi possível salvar o progresso:', exception);
      window.PLAYER_CLOUD_STATUS = 'Falha ao salvar na nuvem: ' + (exception.message || exception.code || 'erro');
    }
  }

  async function logout() {
    try { await window.playerCloudFlush?.(); } catch (exception) { console.warn('Falha ao concluir o salvamento:', exception); }
    await signOut(auth);
    setProfile(null);
    setProfileReady(false);
    setMode('login');
    setPassword('');
    setConfirmPassword('');
    setEntryStage('auth');
  }

  async function submitAccount(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!firebaseConfigured || !auth || !db) {
      setError('O Firebase não está disponível. Confira a configuração do projeto.');
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName.trim().replace(/\s+/g, ' ').slice(0, 24);
    if (!cleanEmail || !password) { setError('Informe seu e-mail e sua senha.'); return; }
    if (mode === 'register' && cleanName.length < 2) { setError('Informe um nome com pelo menos 2 caracteres.'); return; }
    if (mode === 'register' && password.length < 6) { setError('A senha precisa ter pelo menos 6 caracteres.'); return; }
    if (mode === 'register' && password !== confirmPassword) { setError('As senhas não coincidem.'); return; }

    setBusy(true);
    try {
      if (mode === 'register') {
        const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(credential.user, { displayName: cleanName });
        await setDoc(doc(db, 'users', credential.user.uid), freshProfile(credential.user, cleanName), { merge: true });
        setNotice('Conta criada. Carregando seu progresso individual…');
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
        setNotice('Login validado. Carregando sua concessionária…');
      }
    } catch (exception) {
      const messages = {
        'auth/email-already-in-use': 'Este e-mail já possui uma conta. Entre com ela.',
        'auth/invalid-email': 'Informe um endereço de e-mail válido.',
        'auth/operation-not-allowed': 'Habilite E-mail/senha no Firebase Authentication.',
        'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
        'auth/invalid-credential': 'E-mail ou senha incorretos.',
        'auth/user-not-found': 'E-mail ou senha incorretos.',
        'auth/wrong-password': 'E-mail ou senha incorretos.',
        'auth/too-many-requests': 'Muitas tentativas. Aguarde um pouco e tente novamente.',
        'auth/network-request-failed': 'Falha de conexão. Verifique sua internet.',
        'permission-denied': 'O Firestore negou a gravação do perfil. Publique as regras de firestore.rules no projeto correto.'
      };
      setError(messages[exception.code] || exception.message || 'Não foi possível concluir o acesso.');
      if (auth.currentUser && mode === 'register') await signOut(auth).catch(() => {});
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    setError('');
    setNotice('');
    if (!email.trim()) { setError('Informe seu e-mail para receber o link de redefinição.'); return; }
    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase());
      setNotice('Enviamos um link de redefinição para seu e-mail.');
    } catch (exception) {
      setError(exception.message || 'Não foi possível enviar o e-mail de redefinição.');
    }
  }

  function advanceWalkthrough() {
    const slides = entryStage === 'intro' ? introSlides : tutorialSlides;
    if (walkthroughIndex < slides.length - 1) {
      setWalkthroughIndex(index => index + 1);
      return;
    }
    setWalkthroughIndex(0);
    if (entryStage === 'intro') setEntryStage('tutorial');
    else {
      setEntryStage('auth');
      try { localStorage.setItem('g44-introduction-complete', '1'); } catch {}
    }
  }

  function goBackWalkthrough() {
    if (walkthroughIndex > 0) { setWalkthroughIndex(index => index - 1); return; }
    if (entryStage === 'tutorial') { setEntryStage('intro'); setWalkthroughIndex(introSlides.length - 1); }
    else setEntryStage('landing');
  }

  if (!authReady || (user && !profileReady)) {
    return <main className="loading-screen"><div className="loader" />{user ? 'Preparando sua concessionária…' : 'Carregando Garagem 44K…'}</main>;
  }

  if (user && profile) return <Game user={user} game={game} onGameChange={saveGame} onLogout={logout} />;

  if (user && profileReady && !profile) {
    return <main className="loading-screen">
      <div className="feedback error">{error || 'Sua conta foi autenticada, mas o perfil não pôde ser carregado.'}</div>
      <button className="primary-btn" onClick={() => window.location.reload()}>Tentar novamente <ArrowRight size={16} /></button>
      <button className="secondary-btn" onClick={logout}>Sair da conta</button>
    </main>;
  }

  if (entryStage === 'intro' || entryStage === 'tutorial') {
    const slides = entryStage === 'intro' ? introSlides : tutorialSlides;
    const current = slides[walkthroughIndex];
    const image = Array.isArray(current) ? current[2] : current.image;
    const title = Array.isArray(current) ? current[0] : current.title;
    const text = Array.isArray(current) ? current[1] : current.text;
    return <main className="tutorial-shell">
      <div className="tutorial-top">
        <span className="brand"><span className="brand-mark"><CarFront /></span> GARAGEM <b>44K</b></span>
        <span className="top-tag">{entryStage === 'intro' ? 'APRESENTAÇÃO' : 'TUTORIAL DO JOGO'}</span>
      </div>
      <div className="tutorial-card">
        <div className="tutorial-visual" style={{ backgroundImage: 'linear-gradient(90deg,rgba(8,10,13,.18),rgba(8,10,13,.76)),url("' + image + '")' }}>
          <span>{entryStage === 'intro' ? 'ETAPA ' + (walkthroughIndex + 1) + ' / ' + introSlides.length : 'TUTORIAL ' + (walkthroughIndex + 1) + ' / ' + tutorialSlides.length}</span>
        </div>
        <div className="tutorial-copy">
          <div className="eyebrow"><Sparkles size={14} /> {entryStage === 'intro' ? 'SUA JORNADA COMEÇA AGORA' : 'APRENDA ANTES DE COMEÇAR'}</div>
          <h1>{title}</h1>
          <p>{text}</p>
          <div className="tutorial-progress">{slides.map((slide, index) => <span key={index} className={index <= walkthroughIndex ? 'done' : ''} />)}</div>
          <div className="tutorial-actions">
            <button className="secondary-btn" onClick={goBackWalkthrough}><ChevronLeft /> Voltar</button>
            <button className="primary-btn" onClick={advanceWalkthrough}>{walkthroughIndex === slides.length - 1 ? (entryStage === 'intro' ? 'Começar tutorial' : 'Ir para cadastro / login') : 'Continuar'} <ChevronRight /></button>
          </div>
        </div>
      </div>
    </main>;
  }

  if (entryStage === 'auth') {
    return <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#inicio"><span className="brand-mark"><CarFront size={23} /></span><span>GARAGEM <b>44K</b></span></a>
        <span className="top-tag">DEALERSHIP SIMULATOR</span>
      </header>
      <section className="entry-section auth-entry">
        <div className="entry-copy">
          <div className="eyebrow">ACESSO INDIVIDUAL E SEGURO</div>
          <h2>{mode === 'login' ? 'Entre na sua garagem.' : 'Crie sua conta.'}</h2>
          <p>Seu personagem, veículos, recursos e progresso ficam vinculados ao seu UID no Firestore.</p>
          <form className="auth-card" onSubmit={submitAccount}>
            <div className="tabs">
              <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>Entrar</button>
              <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); }}>Criar conta</button>
            </div>
            {mode === 'register' && <label>Nome do jogador<input autoComplete="nickname" value={displayName} onChange={event => setDisplayName(event.target.value)} placeholder="Como quer ser conhecido?" required /></label>}
            <label>E-mail<input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="voce@email.com" required /></label>
            <label>Senha<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} value={password} onChange={event => setPassword(event.target.value)} placeholder="Mínimo de 6 caracteres" required /></label>
            {mode === 'register' && <label>Confirmar senha<input type="password" autoComplete="new-password" minLength={6} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} placeholder="Digite novamente sua senha" required /></label>}
            {error && <div className="feedback error">{error}</div>}
            {notice && <div className="feedback success">{notice}</div>}
            <button className="primary-btn" disabled={busy}>{busy ? 'Aguarde…' : mode === 'login' ? 'Entrar na garagem' : 'Criar minha conta'} <ArrowRight size={17} /></button>
            {mode === 'login' && <button type="button" className="back-step" onClick={resetPassword}>Esqueci minha senha</button>}
            <small className="secure-note"><ShieldCheck size={13} /> Acesso validado pelo Firebase Authentication.</small>
          </form>
        </div>
        <div className="feature-panel">
          <div className="feature-heading">SUA JORNADA, SEU PROGRESSO</div>
          <div className="feature-row"><span>01</span><div><b>Conta individual</b><small>Seus dados não se misturam com os de outros jogadores.</small></div><ShieldCheck /></div>
          <div className="feature-row"><span>02</span><div><b>Mercado automotivo</b><small>Negocie veículos, monte estoque e evolua sua garagem.</small></div><CarFront /></div>
          <div className="feature-row"><span>03</span><div><b>Ranking e eventos NPC</b><small>Dispute metas contra rivais controlados pelo jogo.</small></div><Trophy /></div>
          <div className="feature-foot">UMA NOVA HISTÓRIA A CADA NEGÓCIO.</div>
        </div>
      </section>
      <footer>GARAGEM 44K <span>•</span> PROJETO DE ESTUDO <span>•</span> PROGRESSO NA NUVEM</footer>
    </main>;
  }

  return <main className="app-shell" id="inicio">
    <header className="topbar">
      <a className="brand" href="#inicio"><span className="brand-mark"><CarFront size={23} /></span><span>GARAGEM <b>44K</b></span></a>
      <span className="top-tag">DEALERSHIP SIMULATOR</span>
    </header>
    <section className="hero">
      <div className="hero-image" style={{ backgroundImage: 'linear-gradient(90deg,rgba(9,11,14,.98) 0%,rgba(9,11,14,.78) 48%,rgba(9,11,14,.2) 100%),url("' + cover + '")' }} />
      <div className="hero-content">
        <div className="eyebrow"><span /> SEU IMPÉRIO COMEÇA AQUI</div>
        <h1>Mais que carros.<br /><em>Um legado.</em></h1>
        <p>Compre, negocie, venda e construa a concessionária mais respeitada do mercado.</p>
        <div className="hero-points"><span><Gauge size={16} /> Gestão estratégica</span><span><Trophy size={16} /> Ranking e eventos</span><span><ShieldCheck size={16} /> Progresso salvo</span></div>
        <button className="primary-btn" onClick={() => { setEntryStage('intro'); setWalkthroughIndex(0); }}>Começar minha jornada <ArrowRight size={17} /></button>
      </div>
      <div className="hero-index">EST. 2026 <span> / </span> BUILD YOUR EMPIRE</div>
    </section>
    <section className="entry-section">
      <div className="entry-copy"><div className="eyebrow">BEM-VINDO À GARAGEM 44K</div><h2>Construa sua história.</h2><p>Primeiro você conhece o universo, depois aprende a jogar e só então acessa sua conta.</p></div>
      <div className="feature-panel"><div className="feature-heading">O MERCADO É SEU</div><div className="feature-row"><span>01</span><div><b>Negocie com estratégia</b><small>Clientes, propostas e oportunidades.</small></div><CarFront /></div><div className="feature-row"><span>02</span><div><b>Construa seu patrimônio</b><small>Estoque, recursos e concessionária.</small></div><Trophy /></div><div className="feature-row"><span>03</span><div><b>Dispute contra NPCs</b><small>Eventos, leilões e temporadas simuladas.</small></div><Eye /></div></div>
    </section>
    <footer>GARAGEM 44K <span>•</span> PROJETO DE ESTUDO <span>•</span> BUILD 1.0</footer>
  </main>;
}
