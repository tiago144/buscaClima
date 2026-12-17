'use strict';

const { AppError } = require('../errors');
const { descreverCodigo } = require('../utils/codigosMeteorologicos');

const URL_GEOCODING = 'https://geocoding-api.open-meteo.com/v1/search';
const URL_PREVISAO = 'https://api.open-meteo.com/v1/forecast';
const CAMPOS_ATUAIS = [
  'temperature_2m',
  'relative_humidity_2m',
  'apparent_temperature',
  'weather_code',
  'wind_speed_10m',
].join(',');

const TIMEOUT_PADRAO_MS = 8000;

const ehNumero = (valor) => typeof valor === 'number' && Number.isFinite(valor);
const numeroOuNulo = (valor) => (ehNumero(valor) ? valor : null);

/**
 * Cria o serviço de integração com a Open-Meteo.
 * fetchImpl e timeoutMs são injetáveis para permitir testes sem acesso à internet.
 */
function criarOpenMeteoService({ fetchImpl = globalThis.fetch, timeoutMs = TIMEOUT_PADRAO_MS } = {}) {
  async function buscarJson(url, servico) {
    let resposta;
    try {
      resposta = await fetchImpl(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (erro) {
      if (erro && (erro.name === 'TimeoutError' || erro.name === 'AbortError')) {
        throw new AppError(504, 'TEMPO_ESGOTADO', `O serviço de ${servico} da Open-Meteo demorou demais para responder.`);
      }
      throw new AppError(502, 'SERVICO_INDISPONIVEL', `Não foi possível conectar ao serviço de ${servico} da Open-Meteo.`);
    }

    if (!resposta.ok) {
      if (resposta.status === 429) {
        throw new AppError(503, 'LIMITE_EXCEDIDO', 'O limite de uso da Open-Meteo foi atingido. Tente novamente mais tarde.');
      }
      throw new AppError(502, 'ERRO_SERVICO_EXTERNO', `O serviço de ${servico} da Open-Meteo retornou um erro.`);
    }

    try {
      return await resposta.json();
    } catch (erro) {
      if (erro && (erro.name === 'TimeoutError' || erro.name === 'AbortError')) {
        throw new AppError(504, 'TEMPO_ESGOTADO', `O serviço de ${servico} da Open-Meteo demorou demais para responder.`);
      }
      throw new AppError(502, 'RESPOSTA_INVALIDA', `O serviço de ${servico} da Open-Meteo retornou uma resposta inválida.`);
    }
  }

  async function geocodificar(cidade) {
    const parametros = new URLSearchParams({
      name: cidade,
      count: '5',
      language: 'pt',
      format: 'json',
    });
    const dados = await buscarJson(`${URL_GEOCODING}?${parametros}`, 'geocodificação');

    if (dados === null || typeof dados !== 'object') {
      throw new AppError(502, 'RESPOSTA_INVALIDA', 'O serviço de geocodificação da Open-Meteo retornou uma resposta inválida.');
    }

    // Quando nada é encontrado, a Open-Meteo omite a propriedade "results".
    if (dados.results === undefined || (Array.isArray(dados.results) && dados.results.length === 0)) {
      throw new AppError(404, 'CIDADE_NAO_ENCONTRADA', `Nenhuma cidade encontrada para "${cidade}".`);
    }

    if (!Array.isArray(dados.results)) {
      throw new AppError(502, 'RESPOSTA_INVALIDA', 'O serviço de geocodificação da Open-Meteo retornou uma resposta inesperada.');
    }

    // Os resultados vêm ordenados por relevância; usa o primeiro com dados utilizáveis.
    const local = dados.results.find(
      (item) =>
        item &&
        typeof item.name === 'string' &&
        ehNumero(item.latitude) &&
        ehNumero(item.longitude)
    );

    if (!local) {
      throw new AppError(502, 'RESPOSTA_INVALIDA', 'O serviço de geocodificação da Open-Meteo retornou dados incompletos.');
    }

    return {
      cidade: local.name,
      pais: typeof local.country === 'string' ? local.country : local.country_code ?? null,
      estado: typeof local.admin1 === 'string' ? local.admin1 : null,
      latitude: local.latitude,
      longitude: local.longitude,
    };
  }

  async function consultarClimaAtual(latitude, longitude) {
    const parametros = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current: CAMPOS_ATUAIS,
      temperature_unit: 'celsius',
      wind_speed_unit: 'kmh',
      timezone: 'auto',
    });
    const dados = await buscarJson(`${URL_PREVISAO}?${parametros}`, 'previsão do tempo');

    const atual = dados && dados.current;
    if (!atual || typeof atual !== 'object' || !ehNumero(atual.temperature_2m) || typeof atual.time !== 'string') {
      throw new AppError(502, 'RESPOSTA_INVALIDA', 'O serviço de previsão do tempo da Open-Meteo retornou dados incompletos.');
    }

    const unidades = dados.current_units || {};
    const codigo = numeroOuNulo(atual.weather_code);

    return {
      fusoHorario: typeof dados.timezone === 'string' ? dados.timezone : null,
      clima: {
        temperatura: atual.temperature_2m,
        unidade_temperatura: unidades.temperature_2m || '°C',
        sensacao_termica: numeroOuNulo(atual.apparent_temperature),
        unidade_sensacao_termica: unidades.apparent_temperature || '°C',
        umidade_relativa: numeroOuNulo(atual.relative_humidity_2m),
        unidade_umidade_relativa: unidades.relative_humidity_2m || '%',
        codigo_meteorologico: codigo,
        descricao_condicao: codigo === null ? null : descreverCodigo(codigo),
        velocidade_vento: numeroOuNulo(atual.wind_speed_10m),
        unidade_velocidade_vento: unidades.wind_speed_10m || 'km/h',
        horario: atual.time,
      },
    };
  }

  async function consultarPorCidade(cidade) {
    const local = await geocodificar(cidade);
    const { clima, fusoHorario } = await consultarClimaAtual(local.latitude, local.longitude);

    return {
      cidade: local.cidade,
      estado: local.estado,
      pais: local.pais,
      coordenadas: {
        latitude: local.latitude,
        longitude: local.longitude,
      },
      fuso_horario: fusoHorario,
      clima,
      fonte: {
        nome: 'Open-Meteo',
        url: 'https://open-meteo.com/',
      },
    };
  }

  return { consultarPorCidade };
}

module.exports = { criarOpenMeteoService, URL_GEOCODING, URL_PREVISAO, CAMPOS_ATUAIS };
