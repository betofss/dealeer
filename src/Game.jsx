import { useEffect, useRef } from 'react';

function clone(value) {
  return JSON.parse(JSON.stringify(value ?? {}));
}

function migrateState(saved) {
  const fresh = window.createFreshPlayerState?.() || {
    cash: 120000, pist: 200, stock: [], fav: [], trophies: 0, claimed: [],
    club: false, pass: false, ipva: 3, boost: 3, undo: 5, frags: 0,
    seller: false, sold: 0, profit: 0, defaults: 0, best: 0, brands: {},
    trends: {}, visits: 0, client: null, last: null, chats: [], theme: 'estudio',
    season: Date.now(), nextId: 1, staff: [], lastBillDay: new Date().toISOString().slice(0, 10),
    billHistory: [], vipLastClaim: Date.now(), vipPartCursor: 0, vipActive: false,
    vipRewardLevel: 0, parts: {}, collection: [], eventProgress: {}, eventClaimed: [],
    ferrariEvent: null, nextEventAt: Date.now() + 480000, auctionHistory: []
  };
  if (saved && Array.isArray(saved.stock)) return { ...fresh, ...clone(saved) };

  // Migração dos dados do protótipo React anterior para o formato completo do jogo.
  const old = saved || {};
  const cars = Array.isArray(window.CARS) ? window.CARS : [];
  const stock = (Array.isArray(old.inventory) ? old.inventory : []).flatMap((item, index) => {
    const oldModel = String(item.model || '').toLowerCase();
    const firstToken = oldModel.split(/[\s-]+/).filter(Boolean)[0] || '';
    const match = cars.find(car => car.id === item.id)
      || cars.find(car => car.brand?.toLowerCase() === item.brand?.toLowerCase()
        && car.model?.toLowerCase() === oldModel)
      || cars.find(car => car.brand?.toLowerCase() === item.brand?.toLowerCase()
        && firstToken.length >= 3 && car.model?.toLowerCase().includes(firstToken));
    if (!match) return [];
    return [{
      uid: index + 1, id: match.id,
      cost: Number(item.boughtFor ?? item.price ?? match.price) || match.price,
      condition: 0, paint: 'Original'
    }];
  });
  const employees = (Array.isArray(old.employees) ? old.employees : []).map((employee, index) => ({
    id: index + 1, name: employee.name || 'Consultor',
    role: employee.role === 'Consultor de vendas' ? 'Vendedor' : (employee.role || 'Vendedor'),
    wage: Number(employee.salary) > 0 ? Math.round(Number(employee.salary) / 20) : 220
  }));
  return {
    ...fresh,
    cash: Number(old.cash) || fresh.cash,
    stock,
    nextId: stock.length + 1,
    sold: Number(old.sales) || 0,
    profit: Number(old.totalProfit) || 0,
    staff: employees,
    elo: Math.max(600, 1000 + Number(old.reputation || 0)),
    dealershipName: old.dealership?.name || 'Garagem 44K'
  };
}

export default function Game({ user, game, onGameChange, onLogout }) {
  const saveHandler = useRef(onGameChange);
  const pending = useRef(null);
  const timer = useRef(null);

  useEffect(() => { saveHandler.current = onGameChange; }, [onGameChange]);

  useEffect(() => {
    const host = document.getElementById('legacy-app');
    const style = document.getElementById('legacy-game-style');
    if (!host) return undefined;

    const flush = () => {
      window.clearTimeout(timer.current);
      if (pending.current) {
        const snapshot = pending.current;
        pending.current = null;
        return Promise.resolve(saveHandler.current?.(snapshot)).catch(error => {
          console.error('Falha ao persistir o jogo:', error);
          pending.current = snapshot;
          throw error;
        });
      }
      return Promise.resolve();
    };

    window.__G44_WORLD_RESET?.();
    host.hidden = false;
    if (style) style.disabled = false;
    window.PLAYER_USER = {
      uid: user.uid,
      email: user.email || null,
      displayName: user.displayName || user.email?.split('@')[0] || 'Jogador'
    };
    window.PLAYER_CLOUD_STATUS = 'Conta conectada. Progresso individual ativo.';
    window.playerCloudSave = state => {
      pending.current = clone(state);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(flush, 650);
    };
    window.playerCloudFlush = async () => flush();
    window.STRADALE_AUTH = {
      logout: async () => { await flush(); await onLogout(); },
      showLogin: () => onLogout()
    };

    window.S = migrateState(game);
    if (typeof window.initializePlayerGame === 'function') window.initializePlayerGame();
    else window.render?.();

    const onPageHide = () => flush();
    window.addEventListener('pagehide', onPageHide);
    return () => {
      flush();
      window.removeEventListener('pagehide', onPageHide);
      window.clearTimeout(timer.current);
      host.hidden = true;
      if (style) style.disabled = true;
      window.PLAYER_USER = null;
      window.playerCloudSave = null;
      window.playerCloudFlush = null;
      window.STRADALE_AUTH = null;
    };
  }, [user.uid]);

  return null;
}
