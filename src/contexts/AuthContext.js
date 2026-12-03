import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  atualizarPerfil,
  carregarUsuarios,
  criarUsuario,
  entrar,
  redefinirSenha,
  removerUsuario,
  sair,
  sessaoSalva,
} from '../services/auth';

const AuthContext = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>');
  return ctx;
}

export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(null);
  const [usuarios, setUsuarios] = useState([]);
  const [carregando, setCarregando] = useState(true);

  const recarregar = useCallback(async () => {
    const lista = await carregarUsuarios();
    setUsuarios(lista);
    return lista;
  }, []);

  useEffect(() => {
    let vivo = true;
    (async () => {
      const s = await sessaoSalva();
      const lista = await carregarUsuarios();
      if (!vivo) return;
      setSessao(s);
      setUsuarios(lista);
      setCarregando(false);
    })();
    return () => {
      vivo = false;
    };
  }, []);

  const valor = useMemo(() => {
    const sincronizarSessao = (lista) => {
      setSessao((atual) => {
        if (!atual) return atual;
        const u = lista.find((x) => x.email === atual.email);
        if (!u) return atual;
        return u.perfil === atual.perfil ? atual : { ...atual, perfil: u.perfil };
      });
    };

    const depoisDeEscrever = async (r) => {
      if (r.ok) {
        const lista = await recarregar();
        sincronizarSessao(lista);
      }
      return r;
    };

    return {
      sessao,
      usuarios,
      carregando,
      ehAdmin: sessao ? sessao.perfil === 'admin' : false,
      ehOperador: sessao ? sessao.perfil === 'operador' || sessao.perfil === 'admin' : false,
      recarregar,
      async login(email, senha) {
        const r = await entrar(email, senha);
        if (r.ok) {
          setSessao(r.sessao);
          await recarregar();
        }
        return r;
      },
      async logout() {
        await sair();
        setSessao(null);
      },
      criar: (dados) => criarUsuario(dados).then(depoisDeEscrever),
      mudarPerfil: (email, perfil) => atualizarPerfil(email, perfil).then(depoisDeEscrever),
      redefinir: (email, senha) => redefinirSenha(email, senha).then(depoisDeEscrever),
      remover: (email) => removerUsuario(email).then(depoisDeEscrever),
    };
  }, [sessao, usuarios, carregando, recarregar]);

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
