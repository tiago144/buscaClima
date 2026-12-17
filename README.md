# BuscaClima

## Identificação do aluno

- **Nome completo:** TIAGO BARROS DA SILVA
- **Matrícula:** 01597851

## Descrição e objetivo

O **BuscaClima** é uma API backend que consulta as condições meteorológicas atuais de uma cidade.
Atividade extra (segunda chamada) da disciplina de Mobile.

O serviço expõe o endpoint `POST /api/clima`, que recebe o nome de uma cidade em JSON e executa duas consultas
encadeadas na **[Open-Meteo](https://open-meteo.com/)**:

1. **Geocodificação:** pesquisa a cidade e obtém nome, país, latitude e longitude.
2. **Previsão do tempo:** usa essas coordenadas para obter as condições atuais (temperatura, sensação térmica,
   umidade, código meteorológico, vento e horário de referência).

Em seguida, organiza os dados em um novo JSON e o devolve ao cliente. Todos os dados vêm de consultas reais à
Open-Meteo, feitas a cada requisição. Não há valores fixos, simulados ou armazenados. Não há frontend.

## Tecnologias

| Item | Versão |
| --- | --- |
| Linguagem | JavaScript (Node.js) |
| Runtime | Node.js **18 ou superior** (desenvolvido com Node.js 22) |
| Gerenciador de pacotes | npm 9 ou superior (acompanha o Node.js) |
| Framework | Express.js **4.21.2** |
| Outras bibliotecas | Nenhuma. Os testes usam o executor nativo do Node.js (`node:test`). A chamada HTTP usa o `fetch` nativo. |
| APIs externas | Open-Meteo Geocoding API e Open-Meteo Weather Forecast API (sem chave de API) |

## Requisitos do sistema

- **Sistema operacional:** Windows 10/11, macOS ou Linux (qualquer um capaz de executar o Node.js 18+).
- **Node.js 18+** e **npm** instalados. Download: <https://nodejs.org/>. Para conferir: `node -v` e `npm -v`.
- **Git**, para clonar o repositório. Como alternativa, baixe o ZIP pelo botão *Code → Download ZIP* no GitHub.
- **Conexão com a internet.** A API consulta os serviços da Open-Meteo a cada requisição e **não funciona sem acesso à internet**.
  É preciso poder acessar `geocoding-api.open-meteo.com` e `api.open-meteo.com` (HTTPS, porta 443).
- A **porta 3000** deve estar livre (veja o final deste documento para usar outra porta).
- Não é necessária nenhuma variável de ambiente, chave de API, banco de dados ou arquivo de configuração.

## Instalação

```bash
# 1. Obter o código
git clone https://github.com/tiago144/buscaClima.git
cd buscaClima

# 2. Instalar as dependências
npm install
```

## Execução

```bash
npm start
```

Saída esperada no terminal:

```
BuscaClima em execução: http://localhost:3000
Endpoint disponível: POST /api/clima
```

O backend ficará disponível em **`http://localhost:3000`**. Para encerrar, pressione `Ctrl + C`.

## Como usar

**Endpoint:** `POST http://localhost:3000/api/clima`
**Cabeçalho obrigatório:** `Content-Type: application/json`
**Corpo:**

```json
{
  "cidade": "Recife"
}
```

Com o servidor em execução, abra **outro terminal** e execute uma das opções abaixo.

### Linux / macOS / Git Bash

```bash
curl -X POST http://localhost:3000/api/clima \
  -H "Content-Type: application/json" \
  -d '{"cidade": "Recife"}'
```

### Windows (PowerShell)

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/clima -ContentType "application/json" -Body '{"cidade": "Recife"}' | ConvertTo-Json -Depth 5
```

### Windows (Prompt de Comando)

```bat
curl.exe -X POST http://localhost:3000/api/clima -H "Content-Type: application/json" -d "{\"cidade\": \"Recife\"}"
```

Também é possível usar Postman, Insomnia ou similares com a mesma URL, o mesmo cabeçalho e o mesmo corpo.

### Exemplo de resposta de sucesso (HTTP 200)

> Os **valores abaixo são apenas ilustrativos**. Na execução real, a resposta traz os dados atuais retornados pela
> Open-Meteo no momento da consulta.

```json
{
  "cidade": "Recife",
  "estado": "Pernambuco",
  "pais": "Brasil",
  "coordenadas": {
    "latitude": -8.05389,
    "longitude": -34.88111
  },
  "fuso_horario": "America/Recife",
  "clima": {
    "temperatura": 27.3,
    "unidade_temperatura": "°C",
    "sensacao_termica": 31.2,
    "unidade_sensacao_termica": "°C",
    "umidade_relativa": 78,
    "unidade_umidade_relativa": "%",
    "codigo_meteorologico": 2,
    "descricao_condicao": "Parcialmente nublado",
    "velocidade_vento": 14.8,
    "unidade_velocidade_vento": "km/h",
    "horario": "2026-12-16T21:15"
  },
  "fonte": {
    "nome": "Open-Meteo",
    "url": "https://open-meteo.com/"
  }
}
```

- `horario` está no fuso horário local da cidade (`fuso_horario`).
- `codigo_meteorologico` é o código WMO retornado pela Open-Meteo. `descricao_condicao` é a descrição textual em português.

## Tratamento de erros

Todas as respostas de erro são JSON, no formato:

```json
{
  "erro": {
    "codigo": "CIDADE_NAO_ENCONTRADA",
    "mensagem": "Nenhuma cidade encontrada para \"xyzxyz\"."
  }
}
```

| Situação | HTTP | `codigo` |
| --- | --- | --- |
| Corpo ausente, vazio ou sem `Content-Type: application/json` | 400 | `CORPO_INVALIDO` |
| JSON malformado | 400 | `JSON_INVALIDO` |
| Propriedade `cidade` ausente | 400 | `CIDADE_AUSENTE` |
| `cidade` vazia, com tipo inválido (não string) ou acima de 100 caracteres | 400 | `CIDADE_INVALIDA` |
| Cidade não encontrada na geocodificação | 404 | `CIDADE_NAO_ENCONTRADA` |
| Rota inexistente | 404 | `ROTA_NAO_ENCONTRADA` |
| Método diferente de POST em `/api/clima` | 405 | `METODO_NAO_PERMITIDO` |
| Corpo maior que 10 KB | 413 | `CORPO_MUITO_GRANDE` |
| Limite de uso da Open-Meteo atingido | 503 | `LIMITE_EXCEDIDO` |
| Falha de conexão ou indisponibilidade da Open-Meteo | 502 | `SERVICO_INDISPONIVEL` / `ERRO_SERVICO_EXTERNO` |
| Resposta inesperada ou inválida da Open-Meteo | 502 | `RESPOSTA_INVALIDA` |
| Timeout (8 s) na Open-Meteo | 504 | `TEMPO_ESGOTADO` |
| Erro interno não previsto | 500 | `ERRO_INTERNO` |

Detalhes internos (stack traces, caminhos de arquivos etc.) nunca são enviados ao cliente. Ficam apenas no log do servidor.

Exemplos para testar os erros (Linux/macOS/Git Bash):

```bash
# Cidade inexistente -> 404
curl -i -X POST http://localhost:3000/api/clima -H "Content-Type: application/json" -d '{"cidade": "xyzxyzxyz"}'

# Propriedade ausente -> 400
curl -i -X POST http://localhost:3000/api/clima -H "Content-Type: application/json" -d '{}'

# Tipo inválido -> 400
curl -i -X POST http://localhost:3000/api/clima -H "Content-Type: application/json" -d '{"cidade": 123}'

# JSON inválido -> 400
curl -i -X POST http://localhost:3000/api/clima -H "Content-Type: application/json" -d '{"cidade": '
```

## Testes automatizados

```bash
npm test
```

Os testes cobrem a validação da entrada, a integração com a Open-Meteo e o tratamento de erros. Eles **não precisam de
internet**, pois substituem as respostas da API externa por respostas simuladas apenas durante os testes. Essas respostas simuladas
são usadas somente aqui. O servidor em execução sempre consulta a Open-Meteo de verdade.

## Estrutura do projeto

```
buscaClima/
├── README.md
├── LICENSE
├── .gitignore
├── package.json
├── src/
│   ├── server.js                       # Inicialização do servidor (porta)
│   ├── app.js                          # Configuração do Express
│   ├── errors.js                       # Classe de erro da aplicação
│   ├── routes/climaRoutes.js           # Rotas
│   ├── controllers/climaController.js  # Validação + resposta HTTP
│   ├── services/openMeteoService.js    # Integração com a Open-Meteo
│   ├── middlewares/tratadorDeErros.js  # Erros em JSON e códigos HTTP
│   └── utils/                          # Validação e descrições dos códigos meteorológicos
└── test/                               # Testes automatizados
```

## Open-Meteo e documentação utilizada

Os dados meteorológicos são fornecidos pela **Open-Meteo** (<https://open-meteo.com/>), usada sem chave de API para uso
não comercial, conforme as [condições de uso](https://open-meteo.com/en/about).

- Site oficial: <https://open-meteo.com/>
- Geocoding API: <https://open-meteo.com/en/docs/geocoding-api>
- Weather Forecast API: <https://open-meteo.com/en/docs>
- Informações e condições de uso: <https://open-meteo.com/en/about>

Os dados meteorológicos da Open-Meteo são licenciados sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Solução de problemas

- **`A porta 3000 já está em uso`:** inicie em outra porta.
  - Linux/macOS/Git Bash: `PORT=3001 npm start`
  - PowerShell: `$env:PORT=3001; npm start`
  - Prompt de Comando: `set PORT=3001 && npm start`

  Depois, use `http://localhost:3001/api/clima` nas requisições.
- **Erro 502 ou 504 nas requisições:** verifique a conexão com a internet e se o acesso a `*.open-meteo.com` não está bloqueado por firewall ou proxy.
- **`npm: command not found` / `node: command not found`:** instale o Node.js 18 ou superior (<https://nodejs.org/>) e abra um novo terminal.

## Licença

Distribuído sob a licença **MIT**. Veja o arquivo [LICENSE](LICENSE).
