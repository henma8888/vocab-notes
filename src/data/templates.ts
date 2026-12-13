/** Visible copy of the vocab JSON the 詞卡「匯入」 button accepts. example fields are optional. */
export const VOCAB_TEMPLATE_JSON = `{
  "date": "2026-12-03",
  "theme": "便利店",
  "words": [
    {
      "word": "見る",
      "reading": "みる",
      "type": "動詞",
      "meaning": "睇",
      "example": "このアニメ、見る？",
      "exampleMeaning": "睇唔睇呢套動畫？"
    }
  ]
}`;

/** Short lesson JSON. Decorative fields can be omitted; the uploader fills them in. */
export const LESSON_TEMPLATE_JSON = `{
  "title": "見る",
  "gloss": "睇",
  "listLabel": "睇",
  "sourceUrl": "https://example.com/video",
  "sections": [
    {
      "title": "開頭",
      "chip": "開頭",
      "startSec": 0,
      "endSec": 8,
      "lines": [
        {
          "jp": "これ、見る？",
          "reading": "これ みる",
          "gloss": "睇唔睇呢個？",
          "note": "見る 係「睇」。"
        }
      ]
    }
  ],
  "grammar": [
    {
      "title": "見る",
      "detail": "睇。辞書形。"
    }
  ]
}`;
