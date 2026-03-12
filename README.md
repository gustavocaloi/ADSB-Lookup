# ADS-B Lookup (Single Page)

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/gustavocaloi/ADSB-Lookup)

Aplicação web de página única para entusiastas de aviação/ADS-B com `dump1090`, focada em busca de aeronaves por `HEX` ou `CALLSIGN`.

## Funcionalidades

- Busca única por texto (`HEX` ou `CALLSIGN`).
- Exibição em 3 tabelas:
  - `Tabela HEX` (`HEX` + `REGISTRATION`)
  - `Tabela CALLSIGN`
  - `Tabela ANAC` (mostra `nmoperador` quando disponível)
- Totais no título de cada tabela.
- Ordenação alfabética dos resultados.
- Clique em registro da tabela `HEX` ou `CALLSIGN` refaz a consulta.
- Clique em registro da tabela `ANAC` abre popup com detalhamento completo da API ANAC.

## APIs usadas

### 1) Consulta principal (preenchimento das tabelas)

`GET https://api.oiot.com.br/flight/aircraft/?aircraft=<valor>`

Exemplo:

`https://api.oiot.com.br/flight/aircraft/?aircraft=E495D0`

### 2) Detalhamento ANAC (ao clicar na tabela ANAC)

`GET https://api.oiot.com.br/flight/anac/?icao=<hex>`

Exemplo:

`https://api.oiot.com.br/flight/anac/?icao=D8C64B`

### 3) Documentação completa dos endpoints

[Ver documentação da API consumida](docs/swagger.html)

## Estrutura do projeto

- `index.html`: estrutura da página e modal de detalhes ANAC.
- `styles.css`: layout, tema, responsividade e estilos do modal.
- `app.js`: lógica de busca, renderização das tabelas, cliques e popup.

## Como executar localmente

No diretório do projeto:

```bash
python3 -m http.server 8081
```

Abra no navegador:

`http://localhost:8081`

## Fluxo de uso

1. Digite um `HEX` ou `CALLSIGN` no campo de busca.
2. Clique em `Pesquisar`.
3. Veja as tabelas preenchidas a partir da API `aircraft`.
4. Clique em um item:
   - `HEX` / `CALLSIGN`: nova consulta na mesma API `aircraft`.
   - `ANAC`: abre popup com detalhes da API `anac`.

## Observações

- A aplicação depende de acesso à internet para consumir as APIs.
- Alguns campos podem vir vazios dependendo do registro retornado.
