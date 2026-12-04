[English](../README.md) | [Português](README.pt.md) | [Español](README.es.md) | **日本語**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/banner-dark.svg">
  <img alt="itermoth: 仕様どおりのイテレーターヘルパーを、今すぐ。" src="../assets/banner-light.svg" width="100%">
</picture>

[![npm](https://img.shields.io/npm/v/itermoth.svg)](https://www.npmjs.com/package/itermoth)
[![CI](https://github.com/kwy404/itermoth/actions/workflows/ci.yml/badge.svg)](https://github.com/kwy404/itermoth/actions/workflows/ci.yml)
[![min+gzip](https://img.shields.io/badge/min%2Bgzip-2.6%20kB-7c5cff.svg)](#サイズ)
[![依存関係](https://img.shields.io/badge/dependencies-0-3ddc97.svg)](../package.json)
[![ライセンス](https://img.shields.io/badge/license-MIT-blue.svg)](../LICENSE)

**itermoth は、JavaScript のイテレーターヘルパーを仕様どおりに実装したポリフィル兼ポニーフィルです。** ES2025 の `Iterator.prototype` のメソッド (`map`、`filter`、`take`、`drop`、`flatMap`、`reduce`、`toArray`、`forEach`、`some`、`every`、`find`) に加えて `Iterator.from` と `Iterator.concat` を、あらゆる iterable やイテレーターに使える小さな単独関数として提供します。Node 18 以降、Bun、Deno、すべてのブラウザーで動きます。エンジンが仕様に適合したヘルパーを持っていればそれをそのまま使い、なければ仕様のアルゴリズムを一歩ずつ実行します。依存関係ゼロ、minify と gzip 後で 2.6 kB です。

Web サイトとライブ playground: **https://kwy404.github.io/itermoth/ja/**

## インストール

```sh
npm i itermoth
```

ESM と CommonJS の両方を含み、手書きの TypeScript 型定義も付属します。

## クイックスタート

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

どの関数もソースを最初の引数に取ります。配列、Set、Map、文字列、ジェネレーター、`{ next() }` を持つ普通のオブジェクトがそのまま使え、ラップやパッチは一切行いません。

アプリケーションでメソッドチェーンを使いたい場合は、`install()` を一度呼びます。

```js
import { install } from 'itermoth';

install(); // the names it added, for example ['Iterator.concat'] on Node 24
new Set([1, 2, 3]).values().map((x) => x * 10).toArray(); // [10, 20, 30]
```

## API

| 関数 | 戻り値 | 説明 |
| --- | --- | --- |
| `map(source, mapper)` | Iterator | 各値に `mapper(value, index)` を適用します。 |
| `filter(source, predicate)` | Iterator | `predicate(value, index)` が truthy の値だけを残します。 |
| `take(source, limit)` | Iterator | 最大 `limit` 個の値を返し、その後ソースを閉じます。 |
| `drop(source, limit)` | Iterator | 最初の `limit` 個を読み飛ばします。 |
| `flatMap(source, mapper)` | Iterator | iterable やイテレーターを一段だけ平坦化します。文字列の結果は TypeError です。 |
| `reduce(source, reducer, initial?)` | any | 初期値がなければ最初の値を使います。空のソースは TypeError です。 |
| `toArray(source)` | Array | すべての値を集めます。 |
| `forEach(source, fn)` | undefined | 各値について `fn(value, index)` を呼びます。 |
| `some(source, predicate)` | boolean | 最初の truthy な結果で止まり、ソースを閉じます。 |
| `every(source, predicate)` | boolean | 最初の falsy な結果で止まり、ソースを閉じます。 |
| `find(source, predicate)` | 値または undefined | 最初に一致した値を返し、ソースを閉じます。 |
| `from(value)` | Iterator | `Iterator.from`: すでに `Iterator.prototype` を継承しているイテレーターはそのまま返し、それ以外はラップします。 |
| `concat(...iterables)` | Iterator | `Iterator.concat` (ES2026): 引数はすぐに検査され、順番が来たときに初めて開かれます。 |
| `install()` | string[] | 足りないグローバルとメソッドだけを追加し、追加した名前を返します。 |

`source` には iterable (その `[Symbol.iterator]()` が呼ばれます) かイテレーターを渡せます。文字列はコードポイント単位で走査されます。

## 動作の詳細

ECMA-262 2025 の 27.1 節と、`concat` については Iterator Sequencing プロポーザルに従います。

- **遅延評価。** イテレーターを返すヘルパーは、`next()` が呼ばれるまで何もしません。`next` はヘルパーの作成時に一度だけ読み取られます (GetIteratorDirect)。
- **引数の検査。** 呼び出し可能でないコールバックは `TypeError` です。`take` と `drop` は上限を ToNumber で変換し、`NaN` や負の値には `RangeError` を投げます (27.1.4.3、27.1.4.11)。どの場合も、ES2025 の定めどおり先にソースのイテレーターを閉じます。
- **クローズ。** 途中で終了したとき (`take` が上限に達したとき、`some`、`every`、`find`、ヘルパーの `return()`) と、コールバックが例外を投げたときに、ソースの `return()` を呼びます。ソースが最後まで消費されたときや、ソース自身の `next()` が例外を投げたときには呼びません。
- **ヘルパーオブジェクト。** 返されるイテレーターは `Iterator.prototype` を継承し、最初の `next()` の前でもソースを閉じる `return()` を持ち、`%IteratorHelperPrototype%` と同じく再入した `next()` 呼び出しには `TypeError` を投げます。
- **flatMap。** mapper の結果は iterable かイテレーターのオブジェクトである必要があり、文字列プリミティブは `TypeError` です (reject-primitives の GetIteratorFlattenable)。
- **concat。** 各引数は呼び出し可能な `[Symbol.iterator]` を持つオブジェクトでなければならず、`concat` を呼んだ時点で検査されます。文字列は拒否されます。iterable は一つずつ開かれ、`return()` は開いているものだけを閉じます。
- **ネイティブ優先。** 読み込み時に、各ネイティブヘルパーを一度だけ、レシーバーを閉じてから例外を投げるはずの引数で試します (ES2025 の順序)。その通りに動けば直接呼び出し、閉じなかった古いエンジンでは仕様実装を使います。

## ベンチマーク

10,000 個の数値に対する 1 秒あたりの操作回数です。ウォームアップ後 7 回実行した中央値で、ネイティブヘルパーとの比率を示します。AMD Ryzen 7 7800X3D、Windows x64、Node v24.16.0。`npm run bench` で再現できます (比較対象を含めるには、それらをインストールしたディレクトリを `ITERMOTH_ALTS` に指定します)。

| チェーン | 素の for ループ | ネイティブ | itermoth | itermoth (仕様実装) | core-js-pure 3.51.0 | es-iterator-helpers 1.4.0 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| map + filter + take + reduce | 118,290 (34.9x) | 3,391 | 3,342 (0.99x) | 2,083 (0.61x) | 1,426 (0.42x) | 123 (0.04x) |
| map + toArray | 41,788 (10.5x) | 3,992 | 4,318 (1.08x) | 3,087 (0.77x) | 1,840 (0.46x) | 223 (0.06x) |
| flatMap + toArray | 8,360 (8.0x) | 1,048 | 991 (0.95x) | 999 (0.95x) | 715 (0.68x) | 38 (0.04x) |
| find near the end | 171,064 (21.6x) | 7,910 | 8,333 (1.05x) | 10,141 (1.28x) | 3,629 (0.46x) | 1,194 (0.15x) |

「itermoth (仕様実装)」は、ネイティブヘルパーのないエンジン (Node 18 と 20、古いブラウザー) で動くコードです。素の `for` ループは、ネイティブを含むどのイテレーターヘルパーよりもずっと速いままです。遅延評価と読みやすさにはヘルパーを、最も負荷の高い箇所にはループを使ってください。

## サイズ

13 個の関数と `install()` のすべてを terser で minify し、gzip したサイズです (`npm run size`)。

| パッケージ | min | min + gzip |
| --- | ---: | ---: |
| itermoth 0.1.0 | 8.8 kB | **2.6 kB** |
| core-js-pure 3.51.0 (対応するエントリーポイント、228 モジュール) | 76.1 kB | 18.4 kB |
| es-iterator-helpers 1.4.0 (対応するエントリーポイント、180 モジュール) | 89.0 kB | 22.6 kB |

## 互換性

| 実行環境 | 使われるヘルパー | 状況 |
| --- | --- | --- |
| Node 18, 20 | 仕様実装 | CI でテスト済み |
| Node 22, 24 | ネイティブ | CI とローカルでテスト済み |
| Bun 1.3 | ネイティブ | CI とローカルでテスト済み |
| Deno 2 | ネイティブ | CI でテスト済み |
| ブラウザー | 現行版はネイティブ、古い版は仕様実装 | |

`Iterator.concat` は、エンジンが搭載している場合にだけネイティブを使い、それ以外では仕様実装を使います。パッケージには ES2022 の構文 (クラスのプライベートフィールド) が必要です。

## 他の選択肢と比べて

以下の二つは、この比較のために実際にインストールして測定しました。

| | itermoth | core-js-pure 3.51.0 | es-iterator-helpers 1.4.0 |
| --- | :---: | :---: | :---: |
| ヘルパーごとの独立した関数 | あり | あり | あり |
| 適合するエンジンのヘルパーを使う | あり | なし | あり |
| `Iterator.concat` | あり | あり | あり |
| 実行時の直接依存 | 0 | 0 | 16 |
| 全ヘルパー、min + gzip | 2.6 kB | 18.4 kB | 22.6 kB |
| ネイティブ比の速度 (map, filter, take, reduce) | 0.99x | 0.42x | 0.04x |

- **core-js** は定番のポリフィル集で、イテレーター以外も幅広くカバーしています。pure 版は常に独自の実装を使うため、ネイティブヘルパーを持つエンジンではネイティブより遅くなります。
- **es-iterator-helpers** は仕様に忠実で、適合していればネイティブヘルパーを使いますが、直接依存が 16 個 (推移的には 92 個) あります。
- **自分でジェネレーターを書く** のは `map` や `filter` なら十分ですが、クローズの規則 (途中終了時とコールバックの例外時には `return()` を呼び、消費し切ったときには呼ばず、引数エラーでは先に閉じる) は細部で間違えやすいものです。

## よくある質問

**なぜポリフィルではなく関数なのですか?** ライブラリが、アプリケーションの持ち物であるグローバルを書き換えるべきではないからです。関数なら tree shaking でき、どの環境でも同じように動きます。メソッドが欲しいアプリケーションは `install()` を一度呼べば済みます。

**ネイティブヘルパーがあると動作が変わりますか?** 変わりません。適合したヘルパーを持つエンジンでは、渡したイテレーターでネイティブメソッドを呼ぶので、エンジン自身のヘルパーオブジェクトが返ります。テストでは、固定シードの 4,400 個のランダムなシナリオをエンジンに対して再生し、仕様実装がプロパティの読み取り、呼び出し、結果のすべてで完全に一致することを確認しています。

**非同期イテレーターヘルパーは?** 含まれていません。Async Iterator Helpers プロポーザルはステージ 2 で、厳密に従える最終的な仕様文がまだないためです。

**`Iterator.zip` や chunking がないのはなぜですか?** このリリースは ES2025 のヘルパーと `Iterator.concat` を対象にしています。Joint iteration と chunking はその後でステージ 4 に達したため、将来のバージョンで追加するかもしれません。

**`flatMap` が文字列を拒否するのはなぜですか?** 仕様がそう定めているからです。mapper が文字列プリミティブを返すと `TypeError` になり、テキストが誤って一文字ずつに分割されることを防ぎます。代わりに `[...str]` か `[str]` を返してください。

**for ループより速いですか?** いいえ。ネイティブヘルパーも同じです。各ステップで `next()` の呼び出しと結果オブジェクトが発生します。

## Web サイト

`docs/` のページは `npm run site` で `site/` から生成され、英語、ポルトガル語、スペイン語、日本語で読めます。作者自身のライブラリである [Monsoon CSS](https://github.com/kwy404/monsoon)、[Voodoo.js](https://github.com/kwy404/Voodoo.js) のアイランド、[glyphfox](https://github.com/kwy404/glyphfox) のアイコンを、バージョンを固定して jsDelivr から読み込んでいます。playground はこのリポジトリのライブラリコードをページに埋め込んで実行します。

## ライセンス

[MIT](../LICENSE)、2026 Alexandre Kohler。
