'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validarCidade } = require('../src/utils/validacao');

function codigoDoErro(corpo) {
  try {
    validarCidade(corpo);
  } catch (erro) {
    return { status: erro.status, codigo: erro.codigo };
  }
  return null;
}

test('aceita cidade válida e remove espaços nas pontas', () => {
  assert.equal(validarCidade({ cidade: '  Recife ' }), 'Recife');
});

test('rejeita corpo ausente, vazio ou que não seja objeto', () => {
  for (const corpo of [undefined, null, {}, [], 'texto', 42]) {
    assert.deepEqual(codigoDoErro(corpo), { status: 400, codigo: 'CORPO_INVALIDO' });
  }
});

test('rejeita corpo sem a propriedade cidade', () => {
  assert.deepEqual(codigoDoErro({ outra: 'x' }), { status: 400, codigo: 'CIDADE_AUSENTE' });
});

test('rejeita cidade com tipo inválido', () => {
  for (const cidade of [123, null, true, [], {}]) {
    assert.deepEqual(codigoDoErro({ cidade }), { status: 400, codigo: 'CIDADE_INVALIDA' });
  }
});

test('rejeita cidade vazia ou só com espaços', () => {
  assert.deepEqual(codigoDoErro({ cidade: '' }), { status: 400, codigo: 'CIDADE_INVALIDA' });
  assert.deepEqual(codigoDoErro({ cidade: '   ' }), { status: 400, codigo: 'CIDADE_INVALIDA' });
});

test('rejeita cidade muito longa', () => {
  assert.deepEqual(codigoDoErro({ cidade: 'a'.repeat(101) }), { status: 400, codigo: 'CIDADE_INVALIDA' });
});
