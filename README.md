# Fudar Eats

百人一首の一字決まり「むすめふさほせ」七枚を、取り札から決まり字で答えて覚えるMVP。

## 公開版

GitHub Pages で `docs/` を配信する設定です（Settings → Pages → Deploy from a branch → `main` / `/docs`）。

- `docs/index.html` — 単一HTML版。外部依存ゼロ（インラインCSS/JS、システムフォントのみ）。

## 構成

```
src/
  app/page.tsx                  トップページ
  components/FudarEats.tsx      本体（React + TypeScript / スタイル同梱）
docs/index.html                 公開用の単一HTML版
preview/index.html              ローカル確認用（docs/ と同内容）
```

`FudarEats.tsx` はスタイルを末尾の `CSS` 定数に持ち、`<style>` で流し込む自己完結型です。
クラス名は `fe-` プレフィックスで、外部CSSへの依存はありません。

`src/` は Next.js App Router 構成を前提に配置しています。テンプレートが Pages Router の場合は
`src/app/page.tsx` を `src/pages/index.tsx` に移してください。

## 札データ

`FUDA` 配列と決まり字（`ORDER`）は検証済みのため変更しないこと。

取り札の縦2行表示は、`lines`（3行分割）を連結してから下句の七七で割り直す派生処理
（`toriLines`）で行っています。データ自体は加工していません。

## 開発

Next.js テンプレートに組み込んだ状態で動かすには Node.js が必要です。

```bash
npm install
npm run dev
```

単一HTML版だけを確認する場合は Node 不要です。

```bash
python -m http.server 5500 --directory docs
```
