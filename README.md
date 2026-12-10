# Frank-Wu 教學遊戲

本專案收錄金融資訊與國際貿易實務教學遊戲。

## 遊戲入口

[瀏覽遊戲擂台總覽](https://familywudazhi-ops.github.io/Frank-Wu/games/)

網站根網址會導向遊戲擂台總覽。

## 線上課堂遊戲

支援線上課堂同步的遊戲會在首頁提示 Worker API Base 設定。需部署本專案的 `worker.js`，並使用 Cloudflare D1 binding `DB`。學生與教師需在各自遊戲中使用相同 Worker URL。

## Cloudflare D1 設定

1. 建立 D1 database。
2. 執行 `schema.sql`。
3. 若沿用舊版資料庫並需要語言同步，執行 `migrate-language.sql`。
4. 部署 `worker.js`，並將 D1 binding 名稱設為 `DB`。
5. 在需要線上同步的遊戲中設定 Worker URL。

