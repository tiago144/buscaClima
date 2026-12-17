'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { criarClimaController } = require('../src/controllers/climaController');
const { tratadorDeErros, rotaNaoEncontrada } = require('../src/middlewares/tratadorDeErros');
const { AppError } = require('../src/errors');

function respostaFalsa() {
  return {
    statusCode: null,
    corpo: null,
    headersSent: false,
    status(codigo) { this.statusCode = codigo; return this; },
    json(corpo) { this.corpo = corpo; return this; },
  };
}

test('controller responde 200 com o resultado do serviço', async () => {
  const chamadas = [];
  const climaService = { consultarPorCidade: async (c) => { chamadas.push(c); return { cidade: c }; } };
  const res = respostaFalsa();

  await criarClimaController({ climaService })({ body: { cidade: ' Recife ' } }, res, () => assert.fail('next não deveria ser chamado'));

  assert.deepEqual(chamadas, ['Recife']);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.corpo, { cidade: 'Recife' });
});

test('controller encaminha erro de validação para o middleware sem chamar o serviço', async () => {
  const climaService = { consultarPorCidade: async () => assert.fail('serviço não deveria ser chamado') };
  let recebido = null;

  await criarClimaController({ climaService })({ body: {} }, respostaFalsa(), (e) => { recebido = e; });

  assert.ok(recebido instanceof AppError);
  assert.equal(recebido.status, 400);
});

test('tratador converte AppError em JSON com o status correto', () => {
  const res = respostaFalsa();
  tratadorDeErros(new AppError(404, 'CIDADE_NAO_ENCONTRADA', 'Nenhuma cidade encontrada.'), {}, res, () => {});
  assert.equal(res.statusCode, 404);
  assert.deepEqual(res.corpo, { erro: { codigo: 'CIDADE_NAO_ENCONTRADA', mensagem: 'Nenhuma cidade encontrada.' } });
});

test('tratador devolve 400 para JSON malformado', () => {
  const res = respostaFalsa();
  const erro = Object.assign(new SyntaxError('Unexpected token'), { type: 'entity.parse.failed', status: 400 });
  tratadorDeErros(erro, {}, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.equal(res.corpo.erro.codigo, 'JSON_INVALIDO');
});

test('tratador não expõe detalhes internos em erros inesperados', () => {
  const res = respostaFalsa();
  const original = console.error;
  console.error = () => {};
  try {
    tratadorDeErros(new Error('senha=123 /home/usuario/app.js:10'), {}, res, () => {});
  } finally {
    console.error = original;
  }
  assert.equal(res.statusCode, 500);
  assert.equal(res.corpo.erro.codigo, 'ERRO_INTERNO');
  assert.ok(!JSON.stringify(res.corpo).includes('senha'));
  assert.ok(!JSON.stringify(res.corpo).includes('/home'));
});

test('rota inexistente gera 404', () => {
  let recebido = null;
  rotaNaoEncontrada({}, {}, (e) => { recebido = e; });
  assert.equal(recebido.status, 404);
});
