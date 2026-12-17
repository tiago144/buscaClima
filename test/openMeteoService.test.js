'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { criarOpenMeteoService } = require('../src/services/openMeteoService');

// Respostas simuladas apenas para os testes automatizados.
// A aplicação em execução sempre consulta a Open-Meteo de verdade.
const GEOCODING_OK = {
  results: [
    { name: 'Recife', latitude: -8.05389, longitude: -34.88111, country: 'Brasil', country_code: 'BR', admin1: 'Pernambuco' },
    { name: 'Recife', latitude: 0, longitude: 0, country: 'Outro' },
  ],
};

const PREVISAO_OK = {
  timezone: 'America/Recife',
  current_units: {
    time: 'iso8601',
    temperature_2m: '°C',
    relative_humidity_2m: '%',
    apparent_temperature: '°C',
    weather_code: 'wmo code',
    wind_speed_10m: 'km/h',
  },
  current: {
    time: '2026-12-16T21:15',
    temperature_2m: 27.3,
    relative_humidity_2m: 78,
    apparent_temperature: 31.2,
    weather_code: 2,
    wind_speed_10m: 14.8,
  },
};

const resposta = (corpo, { ok = true, status = 200 } = {}) => ({
  ok,
  status,
  json: async () => corpo,
});

function fetchFalso({ geocoding, previsao }) {
  const urls = [];
  const fn = async (url) => {
    urls.push(String(url));
    const alvo = String(url).startsWith('https://geocoding-api.open-meteo.com/') ? geocoding : previsao;
    if (typeof alvo === 'function') return alvo();
    return alvo;
  };
  fn.urls = urls;
  return fn;
}

const erroDe = async (promessa) => {
  try {
    await promessa;
  } catch (erro) {
    return { status: erro.status, codigo: erro.codigo };
  }
  return null;
};

test('retorna localização e clima com unidades e horário', async () => {
  const fetchImpl = fetchFalso({ geocoding: resposta(GEOCODING_OK), previsao: resposta(PREVISAO_OK) });
  const servico = criarOpenMeteoService({ fetchImpl });

  const resultado = await servico.consultarPorCidade('Recife');

  assert.equal(resultado.cidade, 'Recife');
  assert.equal(resultado.pais, 'Brasil');
  assert.equal(resultado.estado, 'Pernambuco');
  assert.deepEqual(resultado.coordenadas, { latitude: -8.05389, longitude: -34.88111 });
  assert.equal(resultado.fuso_horario, 'America/Recife');
  assert.deepEqual(resultado.clima, {
    temperatura: 27.3,
    unidade_temperatura: '°C',
    sensacao_termica: 31.2,
    unidade_sensacao_termica: '°C',
    umidade_relativa: 78,
    unidade_umidade_relativa: '%',
    codigo_meteorologico: 2,
    descricao_condicao: 'Parcialmente nublado',
    velocidade_vento: 14.8,
    unidade_velocidade_vento: 'km/h',
    horario: '2026-12-16T21:15',
  });
});

test('usa o primeiro resultado da geocodificação nas coordenadas da consulta meteorológica', async () => {
  const fetchImpl = fetchFalso({ geocoding: resposta(GEOCODING_OK), previsao: resposta(PREVISAO_OK) });
  await criarOpenMeteoService({ fetchImpl }).consultarPorCidade('São Paulo');

  assert.equal(fetchImpl.urls.length, 2);

  const urlGeo = new URL(fetchImpl.urls[0]);
  assert.equal(urlGeo.searchParams.get('name'), 'São Paulo');

  const urlClima = new URL(fetchImpl.urls[1]);
  assert.equal(urlClima.origin + urlClima.pathname, 'https://api.open-meteo.com/v1/forecast');
  assert.equal(urlClima.searchParams.get('latitude'), '-8.05389');
  assert.equal(urlClima.searchParams.get('longitude'), '-34.88111');
  const campos = urlClima.searchParams.get('current').split(',');
  for (const campo of ['temperature_2m', 'relative_humidity_2m', 'apparent_temperature', 'weather_code', 'wind_speed_10m']) {
    assert.ok(campos.includes(campo), `faltou o campo ${campo}`);
  }
});

test('cidade não encontrada (sem "results") retorna 404', async () => {
  const fetchImpl = fetchFalso({ geocoding: resposta({ generationtime_ms: 0.5 }), previsao: resposta(PREVISAO_OK) });
  const erro = await erroDe(criarOpenMeteoService({ fetchImpl }).consultarPorCidade('xyzxyzxyz'));
  assert.deepEqual(erro, { status: 404, codigo: 'CIDADE_NAO_ENCONTRADA' });
  assert.equal(fetchImpl.urls.length, 1, 'não deve consultar o clima se a cidade não existe');
});

test('timeout da Open-Meteo retorna 504', async () => {
  const timeout = () => {
    const e = new Error('timeout');
    e.name = 'TimeoutError';
    throw e;
  };
  const fetchImpl = fetchFalso({ geocoding: timeout, previsao: resposta(PREVISAO_OK) });
  const erro = await erroDe(criarOpenMeteoService({ fetchImpl }).consultarPorCidade('Recife'));
  assert.deepEqual(erro, { status: 504, codigo: 'TEMPO_ESGOTADO' });
});

test('falha de conexão retorna 502', async () => {
  const falha = () => {
    throw new TypeError('fetch failed');
  };
  const fetchImpl = fetchFalso({ geocoding: resposta(GEOCODING_OK), previsao: falha });
  const erro = await erroDe(criarOpenMeteoService({ fetchImpl }).consultarPorCidade('Recife'));
  assert.deepEqual(erro, { status: 502, codigo: 'SERVICO_INDISPONIVEL' });
});

test('status HTTP de erro da Open-Meteo retorna 502 (ou 503 para limite de uso)', async () => {
  let fetchImpl = fetchFalso({ geocoding: resposta({}, { ok: false, status: 500 }), previsao: resposta(PREVISAO_OK) });
  assert.deepEqual(
    await erroDe(criarOpenMeteoService({ fetchImpl }).consultarPorCidade('Recife')),
    { status: 502, codigo: 'ERRO_SERVICO_EXTERNO' }
  );

  fetchImpl = fetchFalso({ geocoding: resposta(GEOCODING_OK), previsao: resposta({}, { ok: false, status: 429 }) });
  assert.deepEqual(
    await erroDe(criarOpenMeteoService({ fetchImpl }).consultarPorCidade('Recife')),
    { status: 503, codigo: 'LIMITE_EXCEDIDO' }
  );
});

test('resposta que não é JSON válido retorna 502', async () => {
  const quebrada = { ok: true, status: 200, json: async () => { throw new SyntaxError('Unexpected token'); } };
  const fetchImpl = fetchFalso({ geocoding: quebrada, previsao: resposta(PREVISAO_OK) });
  const erro = await erroDe(criarOpenMeteoService({ fetchImpl }).consultarPorCidade('Recife'));
  assert.deepEqual(erro, { status: 502, codigo: 'RESPOSTA_INVALIDA' });
});

test('estrutura inesperada na geocodificação ou no clima retorna 502', async () => {
  let fetchImpl = fetchFalso({ geocoding: resposta({ results: 'abc' }), previsao: resposta(PREVISAO_OK) });
  assert.deepEqual(
    await erroDe(criarOpenMeteoService({ fetchImpl }).consultarPorCidade('Recife')),
    { status: 502, codigo: 'RESPOSTA_INVALIDA' }
  );

  fetchImpl = fetchFalso({ geocoding: resposta({ results: [{ name: 'Recife' }] }), previsao: resposta(PREVISAO_OK) });
  assert.deepEqual(
    await erroDe(criarOpenMeteoService({ fetchImpl }).consultarPorCidade('Recife')),
    { status: 502, codigo: 'RESPOSTA_INVALIDA' }
  );

  fetchImpl = fetchFalso({ geocoding: resposta(GEOCODING_OK), previsao: resposta({ foo: 'bar' }) });
  assert.deepEqual(
    await erroDe(criarOpenMeteoService({ fetchImpl }).consultarPorCidade('Recife')),
    { status: 502, codigo: 'RESPOSTA_INVALIDA' }
  );
});
