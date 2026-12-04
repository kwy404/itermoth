[English](../README.md) | [Português](README.pt.md) | **Español** | [日本語](README.ja.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/banner-dark.svg">
  <img alt="itermoth: Iterator helpers hoy, exactamente como los define la especificación." src="../assets/banner-light.svg" width="100%">
</picture>

[![npm](https://img.shields.io/npm/v/itermoth.svg)](https://www.npmjs.com/package/itermoth)
[![CI](https://github.com/kwy404/itermoth/actions/workflows/ci.yml/badge.svg)](https://github.com/kwy404/itermoth/actions/workflows/ci.yml)
[![min+gzip](https://img.shields.io/badge/min%2Bgzip-2.6%20kB-7c5cff.svg)](#tamaño)
[![dependencias](https://img.shields.io/badge/dependencies-0-3ddc97.svg)](../package.json)
[![licencia](https://img.shields.io/badge/license-MIT-blue.svg)](../LICENSE)

**itermoth es un polyfill y ponyfill de los iterator helpers de JavaScript, fiel a la especificación.** Ofrece los métodos de `Iterator.prototype` de ES2025 (`map`, `filter`, `take`, `drop`, `flatMap`, `reduce`, `toArray`, `forEach`, `some`, `every`, `find`), además de `Iterator.from` e `Iterator.concat`, como funciones sueltas y diminutas que funcionan con cualquier iterable o iterador, en Node 18 o posterior, Bun, Deno y cualquier navegador. Si el motor ya trae helpers que cumplen la especificación, se usan directamente; si no, los algoritmos de la especificación se ejecutan paso a paso. Cero dependencias, 2,6 kB minificado y con gzip.

Sitio web y playground en vivo: **https://kwy404.github.io/itermoth/es/**

## Instalación

```sh
npm i itermoth
```

Incluye ESM y CommonJS, con declaraciones de TypeScript escritas a mano.

## Inicio rápido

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

Todas las funciones reciben primero la fuente. Funcionan arrays, Sets, Maps, strings, generadores y objetos simples con `{ next() }`, y nada se envuelve ni se modifica.

¿Prefieres encadenar métodos en una aplicación? Llama a `install()` una vez:

```js
import { install } from 'itermoth';

install(); // the names it added, for example ['Iterator.concat'] on Node 24
new Set([1, 2, 3]).values().map((x) => x * 10).toArray(); // [10, 20, 30]
```

## API

| Función | Devuelve | Notas |
| --- | --- | --- |
| `map(source, mapper)` | Iterator | Aplica `mapper(value, index)` a cada valor. |
| `filter(source, predicate)` | Iterator | Conserva los valores en los que `predicate(value, index)` es verdadero. |
| `take(source, limit)` | Iterator | Como mucho `limit` valores; después cierra la fuente. |
| `drop(source, limit)` | Iterator | Se salta `limit` valores. |
| `flatMap(source, mapper)` | Iterator | Aplana un nivel de iterables o iteradores. Un resultado string es un TypeError. |
| `reduce(source, reducer, initial?)` | any | Sin valor inicial usa el primer valor; una fuente vacía es un TypeError. |
| `toArray(source)` | Array | Reúne todos los valores. |
| `forEach(source, fn)` | undefined | Llama a `fn(value, index)` por cada valor. |
| `some(source, predicate)` | boolean | Se detiene y cierra en el primer resultado verdadero. |
| `every(source, predicate)` | boolean | Se detiene y cierra en el primer resultado falso. |
| `find(source, predicate)` | valor o undefined | El primer valor que coincide; después cierra. |
| `from(value)` | Iterator | `Iterator.from`: devuelve tal cual los iteradores que ya heredan de `Iterator.prototype` y envuelve el resto. |
| `concat(...iterables)` | Iterator | `Iterator.concat` (ES2026): cada argumento se comprueba de inmediato y se abre solo cuando le toca. |
| `install()` | string[] | Añade solo los globales y métodos que faltan. Devuelve los nombres añadidos. |

`source` puede ser un iterable (se llama a su `[Symbol.iterator]()`) o un iterador. Los strings se recorren por code point.

## Notas de comportamiento

Siguen ECMA-262 2025, sección 27.1, y la propuesta Iterator Sequencing para `concat`:

- **Pereza.** Los helpers que devuelven iteradores no hacen nada hasta que se llama a `next()`. `next` se lee una sola vez, al crear el helper (GetIteratorDirect).
- **Validación de argumentos.** Un callback que no es una función es un `TypeError`. `take` y `drop` convierten el límite con ToNumber y lanzan `RangeError` con `NaN` o valores negativos (27.1.4.3, 27.1.4.11). En todos los casos el iterador de origen se cierra antes, como exige ES2025.
- **Cierre.** Se llama a `return()` en la fuente cuando se sale antes de tiempo (`take` al llegar al límite, `some`, `every`, `find`, `return()` sobre un helper) y cuando un callback lanza un error. No se llama cuando la fuente se agota, ni cuando el propio `next()` de la fuente lanza un error.
- **Objetos helper.** Los iteradores devueltos heredan de `Iterator.prototype`, tienen un `return()` que cierra la fuente incluso antes del primer `next()` y lanzan `TypeError` ante llamadas reentrantes a `next()`, como `%IteratorHelperPrototype%`.
- **flatMap.** El resultado del mapper debe ser un objeto iterable o iterador; un string primitivo es un `TypeError` (GetIteratorFlattenable con reject-primitives).
- **concat.** Cada argumento debe ser un objeto con un `[Symbol.iterator]` invocable, y se comprueba al llamar a `concat`; los strings se rechazan. Los iterables se abren de uno en uno y `return()` solo cierra el que está abierto.
- **Primero lo nativo.** Al cargar, cada helper nativo se prueba una vez con un argumento que debe lanzar un error después de cerrar el receptor (el orden de ES2025). Si se comporta así, se llama directamente; los motores antiguos que no cerraban usan el código de la especificación.

## Benchmarks

Operaciones por segundo sobre 10.000 números, mediana de siete ejecuciones tras el calentamiento, en relación con los helpers nativos. AMD Ryzen 7 7800X3D, Windows x64, Node v24.16.0. Ejecuta `npm run bench` para reproducirlo (define `ITERMOTH_ALTS` con una carpeta donde estén instaladas las alternativas para incluirlas).

| Cadena | bucle simple | nativo | itermoth | itermoth (especificación) | core-js-pure 3.51.0 | es-iterator-helpers 1.4.0 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| map + filter + take + reduce | 118,290 (34.9x) | 3,391 | 3,342 (0.99x) | 2,083 (0.61x) | 1,426 (0.42x) | 123 (0.04x) |
| map + toArray | 41,788 (10.5x) | 3,992 | 4,318 (1.08x) | 3,087 (0.77x) | 1,840 (0.46x) | 223 (0.06x) |
| flatMap + toArray | 8,360 (8.0x) | 1,048 | 991 (0.95x) | 999 (0.95x) | 715 (0.68x) | 38 (0.04x) |
| find near the end | 171,064 (21.6x) | 7,910 | 8,333 (1.05x) | 10,141 (1.28x) | 3,629 (0.46x) | 1,194 (0.15x) |

"itermoth (especificación)" es lo que se ejecuta en motores sin helpers nativos (Node 18 y 20, navegadores antiguos). Un bucle `for` sigue siendo mucho más rápido que cualquier iterator helper, nativos incluidos: usa helpers por la pereza y la legibilidad, y bucles en el código más caliente.

## Tamaño

Las trece funciones más `install()`, minificadas con terser y con gzip (`npm run size`):

| Paquete | min | min + gzip |
| --- | ---: | ---: |
| itermoth 0.1.0 | 8.8 kB | **2.6 kB** |
| core-js-pure 3.51.0 (los puntos de entrada equivalentes, 228 módulos) | 76.1 kB | 18.4 kB |
| es-iterator-helpers 1.4.0 (los puntos de entrada equivalentes, 180 módulos) | 89.0 kB | 22.6 kB |

## Compatibilidad

| Entorno | Helpers usados | Estado |
| --- | --- | --- |
| Node 18, 20 | código de la especificación | probado en CI |
| Node 22, 24 | nativos | probado en CI y en local |
| Bun 1.3 | nativos | probado en CI y en local |
| Deno 2 | nativos | probado en CI |
| Navegadores | nativos en las versiones actuales, código de la especificación en las antiguas | |

`Iterator.concat` solo es nativo donde el motor ya lo incluye; en el resto itermoth ejecuta el código de la especificación. El paquete necesita sintaxis ES2022 (campos privados de clase).

## Por qué no X

Las dos alternativas siguientes se instalaron y midieron para esta comparación.

| | itermoth | core-js-pure 3.51.0 | es-iterator-helpers 1.4.0 |
| --- | :---: | :---: | :---: |
| Una función independiente por helper | sí | sí | sí |
| Usa los helpers del motor cuando cumplen la especificación | sí | no | sí |
| `Iterator.concat` | sí | sí | sí |
| Dependencias directas en tiempo de ejecución | 0 | 0 | 16 |
| Todos los helpers, min + gzip | 2.6 kB | 18.4 kB | 22.6 kB |
| Velocidad frente al nativo (map, filter, take, reduce) | 0.99x | 0.42x | 0.04x |

- **core-js** es la colección de polyfills de referencia y cubre mucho más que iteradores. Su versión pure siempre usa su propia implementación, por eso es más lenta que la nativa en motores que ya tienen los helpers.
- **es-iterator-helpers** sigue la especificación de cerca y usa los helpers nativos cuando cumplen, pero trae 16 dependencias directas (92 en total).
- **Escribir tus propios generadores** sirve para `map` y `filter`, pero las reglas de cierre (`return()` al salir antes de tiempo y ante errores del callback, nunca al agotarse, los errores de argumentos cerrando primero) son fáciles de equivocar en los detalles.

## Preguntas frecuentes

**¿Por qué funciones en lugar de un polyfill?** Una biblioteca no debería modificar globales que pertenecen a la aplicación. Las funciones admiten tree shaking y se comportan igual en cualquier entorno. Las aplicaciones que quieran los métodos pueden llamar a `install()` una vez.

**¿Cambia el comportamiento cuando hay helpers nativos?** No. En motores con helpers que cumplen la especificación se llama al método nativo con tu iterador, así que obtienes el objeto helper del propio motor. La batería de pruebas repite 4.400 escenarios aleatorios con semilla fija contra el motor y comprueba que el código de la especificación produce exactamente las mismas lecturas de propiedades, llamadas y resultados.

**¿Y los async iterator helpers?** No se incluyen. La propuesta Async Iterator Helpers está en la etapa 2, así que todavía no hay un texto final que seguir al pie de la letra.

**¿Por qué faltan `Iterator.zip` y chunking?** Esta versión cubre los helpers de ES2025 e `Iterator.concat`. Joint iteration y chunking llegaron a la etapa 4 más tarde y pueden llegar en una versión futura.

**¿Por qué `flatMap` rechaza los strings?** Porque la especificación lo hace: un mapper que devuelve un string primitivo es un `TypeError`, para que un texto nunca se parta en caracteres por accidente. Devuelve `[...str]` o `[str]`.

**¿Es más rápido que un bucle for?** No, y los helpers nativos tampoco. Cada paso pasa por una llamada a `next()` y un objeto de resultado.

## Sitio web

La página de `docs/` se genera con `npm run site` a partir de `site/` y está disponible en inglés, portugués, español y japonés. Usa las bibliotecas del propio autor, [Monsoon CSS](https://github.com/kwy404/monsoon), islas de [Voodoo.js](https://github.com/kwy404/Voodoo.js) e iconos de [glyphfox](https://github.com/kwy404/glyphfox), cargadas desde jsDelivr en versiones fijas. El playground ejecuta el código de la biblioteca de este repositorio, incrustado en la página.

## Licencia

[MIT](../LICENSE), 2026 Alexandre Kohler.
