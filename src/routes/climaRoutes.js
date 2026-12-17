'use strict';

const express = require('express');
const { AppError } = require('../errors');
const { criarClimaController } = require('../controllers/climaController');

function criarClimaRouter({ climaService }) {
  const router = express.Router();

  router.post('/clima', criarClimaController({ climaService }));

  router.all('/clima', (req, res, next) => {
    res.set('Allow', 'POST');
    next(new AppError(405, 'METODO_NAO_PERMITIDO', 'Método não permitido. Use POST /api/clima.'));
  });

  return router;
}

module.exports = { criarClimaRouter };
