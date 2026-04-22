# 立院廣場（ivod-square）

歐噴 Data Hub 面向一般公民的 IVOD 前端。

> 規劃與設計文件：`../docs/`
> 原型（設計發想階段的 Claude Design 產物）：`../prototype/`
> 專案背景：`../docs/00-CONTEXT.md`

## 技術棧

- **Vite** + **SCSS**（dev server + build tool；輸出純靜態）
- **Bootstrap 5**（grid、元件、utility）
- **重度自訂 CSS**（SCSS 覆蓋 Bootstrap 變數還原原型視覺）
- **Alpine.js**（輕量互動、不強制 build step 也能用）
- **資料來源**：LYAPI `https://v2.ly.govapi.tw`（CORS 可直連，免代理）

## 開發

```bash
npm install
npm run dev
```

開啟 http://localhost:5173

## 建置

```bash
npm run build
```

輸出到 `dist/`，純靜態檔案，可丟任何 CDN。

## 部署

計畫部署到 openfun testenv（與其他歐噴產品慣例一致）。詳細流程 MVP 完成後整理。
