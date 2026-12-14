# MCP Output Budget

[English](README.md) · Node.js 22以上 · ESM · MIT · 外部依存なし

MCPツールの検索結果が大きすぎる場合に、応答のサイズを制御する小さなライブラリです。文章のプレビューには `clipText` を使います。JSONを途中で切りたくない場合は `compactToolResult` を使うと、上限を超えた際に元のサイズを示すエラーを返せます。

## 試し方

GitHubでソースを配布します。npmへの公開は行っていません。MCPサーバー、モデル、APIキー、依存パッケージのインストールは不要です。

```sh
git clone https://github.com/poppyshopping-poppy/mcp-output-budget.git
cd mcp-output-budget
node examples/basic.mjs
node --test
```

リポジトリ直下のモジュールからの使用例です。

```js
import { clipText, compactToolResult, measureText } from "./src/index.mjs";

console.log(measureText("MCP日本語"));
// { chars: 6, bytes: 12, estimatedTokens: 6 }

const preview = clipText("検索結果 ".repeat(100), {
  maxChars: 80, maxBytes: 120, maxEstimatedTokens: 50,
});
console.log(preview.truncated, preview.estimatedTokens); // true 50

const result = compactToolResult({ rows: ["日".repeat(2500)] });
console.log(result.isError); // true
console.log(JSON.parse(result.content[0].text).original_chars); // 2513
```

## API

| 関数 | 動作 |
| --- | --- |
| `measureText(value)` | String変換後の文字数、UTF-8バイト数、推定トークン数を返します。 |
| `fitsTextBudget(value, budget = OUTPUT_BUDGET)` | 計測値と判定結果 `fits` を返します。3つの上限と等しい値は許容します。 |
| `clipText(value, budget = CONTEXT_BUDGET)` | 省略表示も含めて収まる最長の先頭部分を返します。結果は `text`、`truncated` と出力の計測値です。省略表示も入らない場合は空文字になります。 |
| `compactToolResult(value, isError = false)` | JSON化した本文をOUTPUT_BUDGETで検査し、MCPのテキスト応答を返します。配列、null、プリミティブは `{ value }` に包みます。超過時はエラーのJSONを返し、isErrorがtrueになります。 |

| 定数 | maxChars | maxBytes | maxEstimatedTokens |
| --- | ---: | ---: | ---: |
| OUTPUT_BUDGET | 12000 | 30000 | 3000 |
| CONTEXT_BUDGET | 8000 | 24000 | 2400 |

独自の上限は `{ ...OUTPUT_BUDGET, maxBytes: 4096 }` のように指定します。3項目とも0以上の安全な整数が必要です。不正な上限はRangeErrorになります。

## 制約

- 推定値は「ASCII文字数÷4＋非ASCII文字数×1.5」の切上げです。実際のトークン数はモデルや内容によって異なります。厳密な制限には対象モデルのトークナイザーが必要です。
- 文字はUnicodeコードポイント単位です。結合文字や複数の絵文字の組が分かれることがあります。
- 通常のJSONデータが対象です。JSON.stringifyの仕様に従い、undefinedのプロパティは省略され、循環参照やBigIntは例外になり得ます。構造化出力が必須のツールにはそのまま使えません。JSON-RPC全体や通信時のエスケープ分は計測に含みません。
- 入力全体をメモリ上で扱います。入力サイズの制限やページ分割は呼出し側で行ってください。秘密情報の除去機能はありません。

## 保守方針

不具合は架空データの最小再現例で報告してください。認証情報や非公開ログは添付しないでください。個別の導入支援や機能追加はお約束していません。[MITライセンス](LICENSE)で提供します。
