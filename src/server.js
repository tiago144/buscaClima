'use strict';

const { criarApp } = require('./app');

const PORTA = Number(process.env.PORT) || 3000;

const app = criarApp();

const servidor = app.listen(PORTA, () => {
  console.log(`BuscaClima em execução: http://localhost:${PORTA}`);
  console.log('Endpoint disponível: POST /api/clima');
});

servidor.on('error', (erro) => {
  if (erro.code === 'EADDRINUSE') {
    console.error(`A porta ${PORTA} já está em uso. Libere-a ou inicie com outra porta (variável PORT).`);
  } else {
    console.error('Falha ao iniciar o servidor:', erro.message);
  }
  process.exit(1);
});
