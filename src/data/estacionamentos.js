export const ESTACIONAMENTOS = [
  {
    id: 'bloco-g',
    nome: 'Estacionamento Bloco G',
    curto: 'Bloco G',
    endereco: 'Praça Mauá, 1 · São Caetano do Sul',
    latitude: -23.6485,
    longitude: -46.5745,
    total: 20,
  },
];

export const CAMPUS_MAUA = { latitude: -23.6477, longitude: -46.5742 };

export const zonaDe = (id) => (id <= 5 ? 'A' : id <= 10 ? 'B' : id <= 15 ? 'C' : 'D');

export const PLANTA = {
  esquerda: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
  direita: [20, 19, 18, 17, 16, 15, 14, 13, 12, 11],
};

export const ORDEM_PROXIMIDADE = [...PLANTA.esquerda]
  .reverse()
  .flatMap((id, i) => [id, PLANTA.direita[PLANTA.direita.length - 1 - i]]);

export const rotuloVaga = (id) => `V${String(id).padStart(2, '0')}`;
