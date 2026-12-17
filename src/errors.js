'use strict';

/**
 * Erro de negócio com status HTTP e código legível por máquina.
 * A mensagem é sempre segura para ser exibida ao consumidor da API.
 */
class AppError extends Error {
  constructor(status, codigo, mensagem) {
    super(mensagem);
    this.name = 'AppError';
    this.status = status;
    this.codigo = codigo;
  }
}

module.exports = { AppError };
