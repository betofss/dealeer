import { useEffect, useState } from 'react';
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ArrowRight, CarFront, Gauge, ShieldCheck, Trophy, LogOut } from 'lucide-react';
import { auth, db, firebaseConfigured } from './firebase';

const cover = 'https://res.cloudinary.com/x3tzayel/image/upload/v1798130467/Captura_de_tela_2026-12-24_133910.png';

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!auth) { setAuthReady(true); return undefined; }
    return onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
  }, []);

  async function submitAccount(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!firebaseConfigured) {
      setError('Firebase ainda não foi configurado. Preencha o arquivo .env.local com as credenciais do projeto.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'register') {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const cleanName = displayName.trim() || 'Novo gerente';
        await updateProfile(credential.user, { displayName: cleanName });
        await setDoc(doc(db, 'users', credential.user.uid), {
          uid: credential.user.uid,
          email: credential.user.email,
          displayName: cleanName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          onboarding: { completed: false, step: 0 },
          game: {
            level: 1,
            cash: 250000,
            reputation: 0,
            division: 'Bronze',
            inventory: [],
            dealership: { name: 'Garagem 44K', level: 1 },
          },
        });
        setNotice('Conta criada! Sua carreira está pronta para começar.');
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        const profile = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (!profile.exists()) {
          await setDoc(doc(db, 'users', auth.currentUser.uid), {
            uid: auth.currentUser.uid,
            email: auth.currentUser.email,
            displayName: auth.currentUser.displayName || 'Gerente',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            onboarding: { completed: false, step: 0 },
            game: { level: 1, cash: 250000, reputation: 0, division: 'Bronze', inventory: [], dealership: { name: 'Garagem 44K', level: 1 } },
          });
        }
      }
    } catch (err) {
      const messages = {
        'auth/email-already-in-use': 'Este e-mail já possui uma conta. Entre com seu acesso.',
        'auth/invalid-credential': 'E-mail ou senha incorretos.',
        'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
        'auth/invalid-email': 'Informe um endereço de e-mail válido.',
        'permission-denied': 'O Firestore bloqueou a operação. Publique as regras do arquivo firestore.rules.',
      };
      setError(messages[err.code] || err.message || 'Não foi possível concluir a operação.');
    } finally {
      setBusy(false);
    }
  }

  if (!authReady) return <main className="loading-screen"><div className="loader" />Carregando sua garagem...</main>;

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><CarFront size={23}/></span><span>GARAGEM <b>44K</b></span></a>
        <span className="top-tag">DEALERSHIP SIMULATOR</span>
        {user && <button className="logout" onClick={() => signOut(auth)}><LogOut size={16}/> Sair</button>}
      </header>

      <section className="hero">
        <div className="hero-image" style={{ backgroundImage: `linear-gradient(90deg, rgba(9,11,14,.98) 0%, rgba(9,11,14,.78) 48%, rgba(9,11,14,.2) 100%), url("${cover}")` }} />
        <div className="hero-content">
          <div className="eyebrow"><span/> SEU IMPÉRIO COMEÇA AQUI</div>
          <h1>Mais que carros.<br/><em>Um legado.</em></h1>
          <p>Compre, negocie, venda e construa a concessionária mais respeitada do mercado.</p>
          <div className="hero-points">
            <span><Gauge size={16}/> Gestão estratégica</span>
            <span><Trophy size={16}/> Ranking e eventos</span>
            <span><ShieldCheck size={16}/> Progresso salvo</span>
          </div>
        </div>
        <div className="hero-index">EST. 2026 <span> / </span> BUILD YOUR EMPIRE</div>
      </section>

      <section className="entry-section">
        <div className="entry-copy">
          <div className="eyebrow">BEM-VINDO À GARAGEM 44K</div>
          <h2>{user ? `Olá, ${user.displayName || 'gerente'}.` : 'Assuma o controle.'}</h2>
          <p>{user ? 'Sua conta está conectada. A próxima etapa é preparar sua concessionária.' : 'Crie sua conta ou entre para iniciar sua jornada no mercado automotivo.'}</p>
          {user ? (
            <div className="signed-card">
              <div className="signed-icon"><CarFront/></div>
              <div><strong>Conta autenticada</strong><small>{user.email}</small></div>
              <span className="online-dot"/>
            </div>
          ) : (
            <form className="auth-card" onSubmit={submitAccount}>
              <div className="tabs">
                <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => {setMode('login');setError('');}}>Entrar</button>
                <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => {setMode('register');setError('');}}>Criar conta</button>
              </div>
              {mode === 'register' && <label>Nome do gerente<input autoComplete="name" value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="Como deseja ser chamado?" required/></label>}
              <label>E-mail<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="voce@email.com" required/></label>
              <label>Senha<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mínimo de 6 caracteres" required/></label>
              {error && <div className="feedback error">{error}</div>}
              {notice && <div className="feedback success">{notice}</div>}
              <button className="primary-btn" disabled={busy}>{busy ? 'Aguarde...' : mode === 'login' ? 'Entrar na garagem' : 'Criar minha conta'} <ArrowRight size={17}/></button>
              <small className="secure-note"><ShieldCheck size={13}/> Acesso protegido pelo Firebase Authentication.</small>
            </form>
          )}
          {!firebaseConfigured && <div className="feedback warning">Configure as variáveis do Firebase em .env.local para habilitar o acesso.</div>}
        </div>
        <div className="feature-panel">
          <div className="feature-heading">O MERCADO É SEU</div>
          <div className="feature-row"><span>01</span><div><b>Negocie sem limites</b><small>Clientes, propostas e oportunidades.</small></div><CarFront/></div>
          <div className="feature-row"><span>02</span><div><b>Construa sua reputação</b><small>Suba de divisão e dispute o ranking.</small></div><Trophy/></div>
          <div className="feature-row"><span>03</span><div><b>Expanda sua garagem</b><small>Veículos, colecionáveis e eventos.</small></div><Gauge/></div>
          <div className="feature-foot">UMA NOVA HISTÓRIA A CADA NEGÓCIO.</div>
        </div>
      </section>
      <footer>GARAGEM 44K <span>•</span> PROJETO DE ESTUDO <span>•</span> BUILD 0.1.0</footer>
    </main>
  );
}