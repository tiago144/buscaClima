'use strict';

const { validarCidade } = require('../utils/validacao');

/**
 * Controller do POST /api/clima: valida a entrada, delega ao serviço e responde.
 * Qualquer erro é repassado ao middleware de tratamento de erros.
 */
function criarClimaController({ climaService }) {
  return async function consultarClima(req, res, next) {
    try {
      const cidade = validarCidade(req.body);
      const resultado = await climaService.consultarPorCidade(cidade);
      res.status(200).json(resultado);
    } catch (erro) {
      next(erro);
    }
  };
}

module.exports = { criarClimaController };
