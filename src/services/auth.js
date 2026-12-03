import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';

const CHAVE_SESSAO = 'vagalume.sessao';
const CHAVE_USUARIOS = 'vagalume.usuarios';
const CHAVE_SEMENTE = 'vagalume.usuarios.semente';

export const DOMINIO = 'maua.br';
export const PERFIS = ['admin', 'operador', 'motorista'];
export const ROTULO_PERFIL = { admin: 'Administrador', operador: 'Operador', motorista: 'Motorista' };
export const MAX_USUARIOS = 12;
export const MIN_SENHA = 6;

const SEMENTE_VERSAO = '2';

const SEMENTE = [
  { email: '24.01746-9@maua.br', perfil: 'admin', senha: 'nicolas2026' },
  { email: '22.95004-4@maua.br', perfil: 'admin', senha: 'joao2026' },
  { email: '24.01804-0@maua.br', perfil: 'operador', senha: 'nicole2026' },
  { email: '24.00937-7@maua.br', perfil: 'operador', senha: 'caio2026' },
  { email: '24.00554-0@maua.br', perfil: 'motorista', senha: 'pietro2026' },
];

export const normalizarEmail = (e) => String(e == null ? '' : e).trim().toLowerCase();

const RE_EMAIL_MAUA = /^[a-z0-9][a-z0-9._%+-]*@maua\.br$/;

export function emailValido(email) {
  return RE_EMAIL_MAUA.test(normalizarEmail(email));
}

function gerarSalt() {
  const bytes = Crypto.getRandomBytes(8);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashSenha(senha, salt) {
  const h = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${senha}`);
  return String(h).toLowerCase();
}

async function gravarUsuarios(lista) {
  await SecureStore.setItemAsync(CHAVE_USUARIOS, JSON.stringify(lista));
  return lista;
}

async function semear() {
  const lista = [];
  for (const s of SEMENTE) {
    const salt = gerarSalt();
    lista.push({ email: s.email, perfil: s.perfil, salt, hash: await hashSenha(s.senha, salt) });
  }
  await gravarUsuarios(lista);
  try {
    await SecureStore.setItemAsync(CHAVE_SEMENTE, SEMENTE_VERSAO);
  } catch (e) {}
  return lista;
}

export async function carregarUsuarios() {
  let bruto = null;
  let versao = null;
  try {
    bruto = await SecureStore.getItemAsync(CHAVE_USUARIOS);
    versao = await SecureStore.getItemAsync(CHAVE_SEMENTE);
  } catch (e) {}

  if (bruto && versao === SEMENTE_VERSAO) {
    try {
      const lista = JSON.parse(bruto);
      if (Array.isArray(lista) && lista.length > 0) return lista;
    } catch (e) {}
  }
  return semear();
}

const contarAdmins = (lista) => lista.filter((u) => u.perfil === 'admin').length;

export async function criarUsuario({ email, senha, perfil }) {
  const alvo = normalizarEmail(email);
  if (!emailValido(alvo)) return { ok: false, erro: `Use um e-mail do domínio @${DOMINIO}.` };
  if (!PERFIS.includes(perfil)) return { ok: false, erro: 'Perfil inválido.' };
  if (String(senha).length < MIN_SENHA) return { ok: false, erro: `A senha precisa de pelo menos ${MIN_SENHA} caracteres.` };

  const lista = await carregarUsuarios();
  if (lista.length >= MAX_USUARIOS) return { ok: false, erro: `Limite de ${MAX_USUARIOS} usuários atingido.` };
  if (lista.some((u) => u.email === alvo)) return { ok: false, erro: 'Já existe um usuário com esse e-mail.' };

  const salt = gerarSalt();
  const novo = { email: alvo, perfil, salt, hash: await hashSenha(senha, salt) };
  await gravarUsuarios(lista.concat([novo]));
  return { ok: true, usuario: novo };
}

export async function atualizarPerfil(email, perfil) {
  const alvo = normalizarEmail(email);
  if (!PERFIS.includes(perfil)) return { ok: false, erro: 'Perfil inválido.' };

  const lista = await carregarUsuarios();
  const u = lista.find((x) => x.email === alvo);
  if (!u) return { ok: false, erro: 'Usuário não encontrado.' };
  if (u.perfil === perfil) return { ok: true, usuario: u };
  if (u.perfil === 'admin' && contarAdmins(lista) === 1) {
    return { ok: false, erro: 'Este é o único administrador. Promova outro antes de mudar o perfil dele.' };
  }

  const proxima = lista.map((x) => (x.email === alvo ? { ...x, perfil } : x));
  await gravarUsuarios(proxima);
  return { ok: true, usuario: proxima.find((x) => x.email === alvo) };
}

export async function redefinirSenha(email, senha) {
  const alvo = normalizarEmail(email);
  if (String(senha).length < MIN_SENHA) return { ok: false, erro: `A senha precisa de pelo menos ${MIN_SENHA} caracteres.` };

  const lista = await carregarUsuarios();
  const u = lista.find((x) => x.email === alvo);
  if (!u) return { ok: false, erro: 'Usuário não encontrado.' };

  const salt = gerarSalt();
  const hash = await hashSenha(senha, salt);
  await gravarUsuarios(lista.map((x) => (x.email === alvo ? { ...x, salt, hash } : x)));
  return { ok: true };
}

export async function removerUsuario(email) {
  const alvo = normalizarEmail(email);
  const lista = await carregarUsuarios();
  const u = lista.find((x) => x.email === alvo);
  if (!u) return { ok: false, erro: 'Usuário não encontrado.' };
  if (u.perfil === 'admin' && contarAdmins(lista) === 1) {
    return { ok: false, erro: 'Não dá para excluir o único administrador.' };
  }

  await gravarUsuarios(lista.filter((x) => x.email !== alvo));
  return { ok: true };
}

export async function entrar(email, senha) {
  const alvo = normalizarEmail(email);
  if (!emailValido(alvo)) return { ok: false, erro: `Use um e-mail do domínio @${DOMINIO}.` };

  const lista = await carregarUsuarios();
  const u = lista.find((x) => x.email === alvo);
  if (!u) return { ok: false, erro: 'E-mail ou senha inválidos.' };

  let calculado;
  try {
    calculado = await hashSenha(senha, u.salt);
  } catch (e) {
    return { ok: false, erro: 'Não foi possível verificar a senha. Tente de novo.' };
  }
  if (calculado !== String(u.hash).toLowerCase()) return { ok: false, erro: 'E-mail ou senha inválidos.' };

  const sessao = { email: u.email, perfil: u.perfil, em: Date.now() };
  try {
    await SecureStore.setItemAsync(CHAVE_SESSAO, JSON.stringify(sessao));
  } catch (e) {
    return { ok: true, sessao, aviso: 'Entrou, mas não foi possível salvar a sessão neste aparelho.' };
  }
  return { ok: true, sessao };
}

export async function sessaoSalva() {
  let bruto = null;
  try {
    bruto = await SecureStore.getItemAsync(CHAVE_SESSAO);
  } catch (e) {
    return null;
  }
  if (!bruto) return null;

  let s;
  try {
    s = JSON.parse(bruto);
  } catch (e) {
    return null;
  }
  if (!s || !s.email || !s.perfil) return null;

  const lista = await carregarUsuarios();
  const u = lista.find((x) => x.email === s.email);
  if (!u) {
    await sair();
    return null;
  }
  return { ...s, perfil: u.perfil };
}

export async function sair() {
  try {
    await SecureStore.deleteItemAsync(CHAVE_SESSAO);
  } catch (e) {}
}
