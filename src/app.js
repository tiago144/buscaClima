'use strict';

const express = require('express');
const { criarOpenMeteoService } = require('./services/openMeteoService');
const { criarClimaRouter } = require('./routes/climaRoutes');
const { tratadorDeErros, rotaNaoEncontrada } = require('./middlewares/tratadorDeErros');

function criarApp({ climaService = criarOpenMeteoService() } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));

  app.use('/api', criarClimaRouter({ climaService }));

  app.use(rotaNaoEncontrada);
  app.use(tratadorDeErros);

  return app;
}

module.exports = { criarApp };
