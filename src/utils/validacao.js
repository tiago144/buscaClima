'use strict';

const { AppError } = require('../errors');

const TAMANHO_MAXIMO_CIDADE = 100;

/**
 * Valida o corpo da requisição e devolve o nome da cidade já sem espaços nas pontas.
 * Lança AppError 400 quando o corpo ou a propriedade "cidade" são inválidos.
 */
function validarCidade(corpo) {
  const corpoValido =
    corpo !== null &&
    typeof corpo === 'object' &&
    !Array.isArray(corpo) &&
    Object.keys(corpo).length > 0;

  if (!corpoValido) {
    throw new AppError(
      400,
      'CORPO_INVALIDO',
      'O corpo da requisição está ausente ou inválido. Envie um JSON como {"cidade": "Recife"} com o cabeçalho Content-Type: application/json.'
    );
  }

  if (!Object.prototype.hasOwnProperty.call(corpo, 'cidade')) {
    throw new AppError(400, 'CIDADE_AUSENTE', 'A propriedade "cidade" é obrigatória.');
  }

  if (typeof corpo.cidade !== 'string') {
    throw new AppError(400, 'CIDADE_INVALIDA', 'A propriedade "cidade" deve ser uma string.');
  }

  const cidade = corpo.cidade.trim();

  if (cidade.length === 0) {
    throw new AppError(400, 'CIDADE_INVALIDA', 'A propriedade "cidade" não pode ser vazia.');
  }

  if (cidade.length > TAMANHO_MAXIMO_CIDADE) {
    throw new AppError(
      400,
      'CIDADE_INVALIDA',
      `A propriedade "cidade" deve ter no máximo ${TAMANHO_MAXIMO_CIDADE} caracteres.`
    );
  }

  return cidade;
}

module.exports = { validarCidade, TAMANHO_MAXIMO_CIDADE };
