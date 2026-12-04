[English](../README.md) | **Português** | [Español](README.es.md) | [日本語](README.ja.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/banner-dark.svg">
  <img alt="itermoth: Iterator helpers hoje, exatamente como a especificação define." src="../assets/banner-light.svg" width="100%">
</picture>

[![npm](https://img.shields.io/npm/v/itermoth.svg)](https://www.npmjs.com/package/itermoth)
[![CI](https://github.com/kwy404/itermoth/actions/workflows/ci.yml/badge.svg)](https://github.com/kwy404/itermoth/actions/workflows/ci.yml)
[![min+gzip](https://img.shields.io/badge/min%2Bgzip-2.6%20kB-7c5cff.svg)](#tamanho)
[![dependências](https://img.shields.io/badge/dependencies-0-3ddc97.svg)](../package.json)
[![licença](https://img.shields.io/badge/license-MIT-blue.svg)](../LICENSE)

**itermoth é um polyfill e ponyfill dos iterator helpers do JavaScript, fiel à especificação.** Ele oferece os métodos de `Iterator.prototype` do ES2025 (`map`, `filter`, `take`, `drop`, `flatMap`, `reduce`, `toArray`, `forEach`, `some`, `every`, `find`), além de `Iterator.from` e `Iterator.concat`, como funções avulsas e minúsculas que funcionam com qualquer iterável ou iterador, no Node 18 ou mais recente, Bun, Deno e em qualquer navegador. Quando o motor já tem helpers conformes, eles são usados diretamente; quando não tem, os algoritmos da especificação rodam passo a passo. Zero dependências, 2,6 kB minificado e com gzip.

Site e playground ao vivo: **https://kwy404.github.io/itermoth/pt/**

## Instalação

```sh
npm i itermoth
```

Inclui ESM e CommonJS, com declarações TypeScript escritas à mão.

## Começo rápido

```js
import { map, filter, take, toArray } from 'itermoth';

function* naturals() {
  for (let n = 0; ; n++) yield n;
}

// Lazy: only the values that are needed are ever computed.
const firstOddSquares = toArray(
  take(filter(map(naturals(), (x) => x * x), (x) => x % 2 === 1), 5),
);
// [1, 9, 25, 49, 81]
```

Toda função recebe a fonte primeiro. Arrays, Sets, Maps, strings, geradores e objetos simples com `{ next() }` funcionam, e nada é embrulhado nem alterado.

Prefere encadear métodos numa aplicação? Chame `install()` uma vez:

```js
import { install } from 'itermoth';

install(); // the names it added, for example ['Iterator.concat'] on Node 24
new Set([1, 2, 3]).values().map((x) => x * 10).toArray(); // [10, 20, 30]
```

## API

| Função | Retorna | Observações |
| --- | --- | --- |
| `map(source, mapper)` | Iterator | Aplica `mapper(value, index)` a cada valor. |
| `filter(source, predicate)` | Iterator | Mantém os valores em que `predicate(value, index)` é verdadeiro. |
| `take(source, limit)` | Iterator | No máximo `limit` valores, depois fecha a fonte. |
| `drop(source, limit)` | Iterator | Pula `limit` valores. |
| `flatMap(source, mapper)` | Iterator | Achata um nível de iteráveis ou iteradores. Resultados string geram TypeError. |
| `reduce(source, reducer, initial?)` | any | Sem valor inicial, usa o primeiro valor; uma fonte vazia gera TypeError. |
| `toArray(source)` | Array | Coleta todos os valores. |
| `forEach(source, fn)` | undefined | Chama `fn(value, index)` para cada valor. |
| `some(source, predicate)` | boolean | Para e fecha no primeiro resultado verdadeiro. |
| `every(source, predicate)` | boolean | Para e fecha no primeiro resultado falso. |
| `find(source, predicate)` | valor ou undefined | O primeiro valor que combina, depois fecha. |
| `from(value)` | Iterator | `Iterator.from`: devolve iteradores que já herdam de `Iterator.prototype` e embrulha os demais. |
| `concat(...iterables)` | Iterator | `Iterator.concat` (ES2026): cada argumento é verificado na hora e aberto só quando chega a vez dele. |
| `install()` | string[] | Adiciona só os globais e métodos que faltam. Retorna os nomes adicionados. |

`source` pode ser um iterável (seu `[Symbol.iterator]()` é chamado) ou um iterador. Strings são percorridas por code point.

## Notas de comportamento

Seguem a ECMA-262 2025, seção 27.1, e a proposta Iterator Sequencing para `concat`:

- **Preguiça.** Os helpers que retornam iteradores não fazem nada até `next()` ser chamado. `next` é lido uma única vez, quando o helper é criado (GetIteratorDirect).
- **Validação de argumentos.** Um callback que não é função gera `TypeError`. `take` e `drop` convertem o limite com ToNumber e lançam `RangeError` para `NaN` ou valores negativos (27.1.4.3, 27.1.4.11). Em todos os casos o iterador de origem é fechado antes, como o ES2025 exige.
- **Fechamento.** `return()` é chamado na fonte em saídas antecipadas (`take` chegando ao limite, `some`, `every`, `find`, `return()` num helper) e quando um callback lança erro. Não é chamado quando a fonte se esgota, nem quando o próprio `next()` da fonte lança erro.
- **Objetos helper.** Os iteradores retornados herdam de `Iterator.prototype`, têm um `return()` que fecha a fonte mesmo antes do primeiro `next()` e lançam `TypeError` em chamadas reentrantes de `next()`, como `%IteratorHelperPrototype%`.
- **flatMap.** O resultado do mapper precisa ser um objeto iterável ou iterador; uma string primitiva gera `TypeError` (GetIteratorFlattenable com reject-primitives).
- **concat.** Cada argumento precisa ser um objeto com `[Symbol.iterator]` chamável, verificado quando `concat` é chamado; strings são rejeitadas. Os iteráveis são abertos um de cada vez, e `return()` fecha apenas o que está aberto.
- **Nativo primeiro.** Ao carregar, cada helper nativo é testado uma vez com um argumento que precisa lançar erro depois de fechar o receptor (a ordem do ES2025). Se ele se comporta assim, é chamado diretamente; motores antigos que não fechavam recebem o código da especificação.

## Benchmarks

Operações por segundo sobre 10.000 números, mediana de sete execuções após aquecimento, em relação aos helpers nativos. AMD Ryzen 7 7800X3D, Windows x64, Node v24.16.0. Rode `npm run bench` para reproduzir (defina `ITERMOTH_ALTS` com uma pasta onde as alternativas estejam instaladas para incluí-las).

| Cadeia | loop simples | nativo | itermoth | itermoth (especificação) | core-js-pure 3.51.0 | es-iterator-helpers 1.4.0 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| map + filter + take + reduce | 118,290 (34.9x) | 3,391 | 3,342 (0.99x) | 2,083 (0.61x) | 1,426 (0.42x) | 123 (0.04x) |
| map + toArray | 41,788 (10.5x) | 3,992 | 4,318 (1.08x) | 3,087 (0.77x) | 1,840 (0.46x) | 223 (0.06x) |
| flatMap + toArray | 8,360 (8.0x) | 1,048 | 991 (0.95x) | 999 (0.95x) | 715 (0.68x) | 38 (0.04x) |
| find near the end | 171,064 (21.6x) | 7,910 | 8,333 (1.05x) | 10,141 (1.28x) | 3,629 (0.46x) | 1,194 (0.15x) |

"itermoth (especificação)" é o que roda em motores sem helpers nativos (Node 18 e 20, navegadores antigos). Um `for` simples continua muito mais rápido que qualquer iterator helper, inclusive os nativos: use helpers pela preguiça e pela leitura, e loops nos trechos críticos.

## Tamanho

As treze funções mais `install()`, minificadas com terser e com gzip (`npm run size`):

| Pacote | min | min + gzip |
| --- | ---: | ---: |
| itermoth 0.1.0 | 8.8 kB | **2.6 kB** |
| core-js-pure 3.51.0 (os pontos de entrada equivalentes, 228 módulos) | 76.1 kB | 18.4 kB |
| es-iterator-helpers 1.4.0 (os pontos de entrada equivalentes, 180 módulos) | 89.0 kB | 22.6 kB |

## Compatibilidade

| Ambiente | Helpers usados | Situação |
| --- | --- | --- |
| Node 18, 20 | código da especificação | testado na CI |
| Node 22, 24 | nativos | testado na CI e localmente |
| Bun 1.3 | nativos | testado na CI e localmente |
| Deno 2 | nativos | testado na CI |
| Navegadores | nativos nas versões atuais, código da especificação nas antigas | |

`Iterator.concat` só é nativo onde o motor já o oferece; nos demais lugares o itermoth roda o código da especificação. O pacote precisa de sintaxe ES2022 (campos privados de classe).

## Por que não X

As duas alternativas abaixo foram instaladas e medidas para esta comparação.

| | itermoth | core-js-pure 3.51.0 | es-iterator-helpers 1.4.0 |
| --- | :---: | :---: | :---: |
| Uma função independente por helper | sim | sim | sim |
| Usa os helpers do motor quando são conformes | sim | não | sim |
| `Iterator.concat` | sim | sim | sim |
| Dependências diretas em tempo de execução | 0 | 0 | 16 |
| Todos os helpers, min + gzip | 2.6 kB | 18.4 kB | 22.6 kB |
| Velocidade em relação ao nativo (map, filter, take, reduce) | 0.99x | 0.42x | 0.04x |

- **core-js** é a coleção de polyfills de referência e cobre muito mais do que iteradores. A versão pure sempre usa a própria implementação, por isso fica mais lenta que o nativo em motores que já têm os helpers.
- **es-iterator-helpers** segue a especificação de perto e usa os helpers nativos quando são conformes, mas traz 16 dependências diretas (92 no total).
- **Escrever seus próprios geradores** funciona para `map` e `filter`, mas as regras de fechamento (`return()` em saídas antecipadas e em erros de callback, nunca no esgotamento, erros de argumento fechando antes) são fáceis de errar em detalhes.

## Perguntas frequentes

**Por que funções em vez de um polyfill?** Uma biblioteca não deveria alterar globais que pertencem à aplicação. Funções permitem tree shaking e se comportam igual em qualquer ambiente. Aplicações que querem os métodos podem chamar `install()` uma vez.

**O comportamento muda quando existem helpers nativos?** Não. Em motores com helpers conformes o método nativo é chamado com o seu iterador, então você recebe o objeto helper do próprio motor. A suíte de testes repete 4.400 cenários aleatórios com semente fixa contra o motor e verifica que o código da especificação produz exatamente as mesmas leituras de propriedades, chamadas e resultados.

**E os async iterator helpers?** Não estão incluídos. A proposta Async Iterator Helpers está no estágio 2, então ainda não existe um texto final para seguir à risca.

**Por que faltam `Iterator.zip` e chunking?** Esta versão cobre os helpers do ES2025 e `Iterator.concat`. Joint iteration e chunking chegaram ao estágio 4 depois e podem vir numa versão futura.

**Por que `flatMap` rejeita strings?** Porque a especificação rejeita: um mapper que retorna uma string primitiva gera `TypeError`, para que um texto nunca seja quebrado em caracteres por acidente. Retorne `[...str]` ou `[str]`.

**É mais rápido que um for?** Não, e os helpers nativos também não são. Cada passo passa por uma chamada a `next()` e por um objeto de resultado.

## Site

A página em `docs/` é gerada por `npm run site` a partir de `site/` e está disponível em inglês, português, espanhol e japonês. Ela usa as bibliotecas do próprio autor, [Monsoon CSS](https://github.com/kwy404/monsoon), ilhas [Voodoo.js](https://github.com/kwy404/Voodoo.js) e ícones [glyphfox](https://github.com/kwy404/glyphfox), carregadas do jsDelivr em versões fixas. O playground roda o código da biblioteca deste repositório, embutido na página.

## Licença

[MIT](../LICENSE), 2026 Alexandre Kohler.
