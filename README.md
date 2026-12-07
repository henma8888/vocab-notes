# 詞卡筆記

翻卡自測五十個漫畫、日劇常用日語。正面是日文，背面是讀音、詞性同繁體中文意思。複製詞語或讀音，貼去翻譯 App 聽。冇登入，也冇網頁讀音。

網址：<https://henma8888.github.io/vocab-notes/>

## 用 GitHub Pages 打開

Repo 已經包含建置好嘅 `docs/`。喺 GitHub：

1. 打開 **Settings → Pages**
2. **Build and deployment** 揀 **Deploy from a branch**
3. Branch 揀 `main`，folder 揀 `/docs`
4. 儲存之後，用上面個網址打開

呢個專案唔用 GitHub Actions 部署。更新網站就係改完再行 `npm run build`，將 `docs/` 一併提交去 `main`。`vite.config.ts` 嘅 `base` 係 `/vocab-notes/`，對應上面個 Pages 網址。

## 點用

- 頂部分頁可以去「段落影片教學」。而家有一課：跟住 Instagram 原片嘅時間，分段睇日文歌詞、讀音、解釋同文法。歌詞可以選取同複製。片留喺 Todaii 原帖，呢度唔存放影片。
- 右上角可以喺「卡片」同「列表」之間轉。列表一次顯示而家篩選出嚟嘅詞、讀音、詞性同意思。
- 每次重新打開會檢查一次有冇新版本。也可以撳「重新整理」。匯入嘅詞唔會因此被清走。
- 點卡片翻面。左右箭咀換卡，空白鍵也可以翻面。列表每一行有「詞」「音」可以複製。
- 頂部可以按詞性篩選：全部、い形容詞、な形容詞、動詞、名詞、副詞／口語。
- 「隨機」打亂而家呢組；「還原」返翻原本順序。
- 「複製詞語」「複製讀音」複製文字本身。
- 「匯入」可以加一份 JSON 詞表。匯入嘅詞留喺這個瀏覽器，清網站資料就會冇。內置五十個詞不受影響。

Safari：分享 → 加入主畫面。Chrome：選安裝或加到主畫面。

## 匯入 JSON

`date` 同 `theme` 可省略。

```json
{
  "date": "2026-12-03",
  "theme": "便利店",
  "words": [
    { "word": "見る", "reading": "みる", "type": "動詞", "meaning": "睇" }
  ]
}
```

`type` 可以用：い形容詞、な形容詞、動詞、名詞、副詞、口語、副詞／口語。副詞同口語會歸入「副詞／口語」篩選。任一筆不合法，整份不會加入。完全相同的詞語、讀音、詞性、意思會略過。例子檔在 `public/example-import.json`。

## 本地開發

```bash
npm install
npm run dev
npm test
npm run build
```

`npm run dev` 會喺 <http://localhost:5173/vocab-notes/> 開預覽。`npm run build` 會將靜態網站輸出去 `docs/`。
