'use strict';

const { AppError } = require('../errors');

function enviarErro(res, status, codigo, mensagem) {
  res.status(status).json({ erro: { codigo, mensagem } });
}

function rotaNaoEncontrada(req, res, next) {
  next(new AppError(404, 'ROTA_NAO_ENCONTRADA', 'Rota não encontrada. Use POST /api/clima.'));
}

// eslint-disable-next-line no-unused-vars
function tratadorDeErros(erro, req, res, next) {
  if (res.headersSent) {
    return next(erro);
  }

  if (erro instanceof AppError) {
    return enviarErro(res, erro.status, erro.codigo, erro.message);
  }

  // Erros gerados pelo parser de JSON do Express (body-parser).
  switch (erro && erro.type) {
    case 'entity.parse.failed':
      return enviarErro(res, 400, 'JSON_INVALIDO', 'O corpo da requisição não contém um JSON válido.');
    case 'entity.too.large':
      return enviarErro(res, 413, 'CORPO_MUITO_GRANDE', 'O corpo da requisição excede o tamanho permitido.');
    case 'charset.unsupported':
    case 'encoding.unsupported':
      return enviarErro(res, 415, 'FORMATO_NAO_SUPORTADO', 'Codificação do corpo da requisição não suportada.');
    default:
      break;
  }

  if (erro && Number.isInteger(erro.status) && erro.status >= 400 && erro.status < 500) {
    return enviarErro(res, 400, 'REQUISICAO_INVALIDA', 'A requisição é inválida.');
  }

  // Detalhes internos ficam apenas no log do servidor, nunca na resposta.
  console.error('Erro inesperado:', erro);
  return enviarErro(res, 500, 'ERRO_INTERNO', 'Erro interno do servidor.');
}

module.exports = { tratadorDeErros, rotaNaoEncontrada };
