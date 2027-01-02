import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { BUILTIN_CARDS } from "../src/data/deck";
import { parseImport, takeNewWords } from "../src/lib/import-deck";
import { posGroup } from "../src/lib/vocab";

const EXPECTED: Array<[string, string, string, string]> = [
  ["面白い", "おもしろい", "い形容詞", "有趣"],
  ["嬉しい", "うれしい", "い形容詞", "高興"],
  ["忙しい", "いそがしい", "い形容詞", "忙"],
  ["悪い", "わるい", "い形容詞", "壞，亦常講「對不起」"],
  ["暑い", "あつい", "い形容詞", "熱"],
  ["寒い", "さむい", "い形容詞", "凍"],
  ["怖い", "こわい", "い形容詞", "可怕"],
  ["欲しい", "ほしい", "い形容詞", "想要"],
  ["高い", "たかい", "い形容詞", "貴／高"],
  ["安い", "やすい", "い形容詞", "平"],
  ["新しい", "あたらしい", "い形容詞", "新"],
  ["多い", "おおい", "い形容詞", "多"],
  ["きれい", "きれい", "な形容詞", "漂亮／乾淨"],
  ["好き", "すき", "な形容詞", "喜歡"],
  ["嫌い", "きらい", "な形容詞", "討厭"],
  ["静か", "しずか", "な形容詞", "安靜"],
  ["便利", "べんり", "な形容詞", "方便"],
  ["簡単", "かんたん", "な形容詞", "簡單"],
  ["大変", "たいへん", "な形容詞", "辛苦／不得了"],
  ["元気", "げんき", "な形容詞", "精神好"],
  ["見る", "みる", "動詞", "睇"],
  ["行く", "いく", "動詞", "去"],
  ["来る", "くる", "動詞", "來"],
  ["する", "する", "動詞", "做"],
  ["言う", "いう", "動詞", "講"],
  ["思う", "おもう", "動詞", "覺得"],
  ["分かる", "わかる", "動詞", "明白"],
  ["知る", "しる", "動詞", "知道"],
  ["待つ", "まつ", "動詞", "等"],
  ["聞く", "きく", "動詞", "聽／問"],
  ["食べる", "たべる", "動詞", "食"],
  ["飲む", "のむ", "動詞", "飲"],
  ["帰る", "かえる", "動詞", "返去"],
  ["できる", "できる", "動詞", "做到"],
  ["やる", "やる", "動詞", "搞／做（口語）"],
  ["なる", "なる", "動詞", "變成"],
  ["今", "いま", "名詞", "而家"],
  ["人", "ひと", "名詞", "人"],
  ["時間", "じかん", "名詞", "時間"],
  ["話", "はなし", "名詞", "說話／故事"],
  ["自分", "じぶん", "名詞", "自己"],
  ["気", "き", "名詞", "心情／意識，如 気にする"],
  ["こと", "こと", "名詞", "事"],
  ["明日", "あした", "名詞", "聽日"],
  ["ちょっと", "ちょっと", "副詞／口語", "有啲／等陣"],
  ["もう", "もう", "副詞／口語", "已經／再"],
  ["まだ", "まだ", "副詞／口語", "仲未／仍然"],
  ["別に", "べつに", "副詞／口語", "都唔係特別"],
  ["全然", "ぜんぜん", "副詞／口語", "完全（常配否定）"],
  ["やっぱり", "やっぱり", "副詞／口語", "果然／始終都係"],
];

const PACK_2026_12_04: Array<[string, string, string, string]> = [
  ["悲しい", "かなしい", "い形容詞", "難過／傷心"],
  ["楽しい", "たのしい", "い形容詞", "開心／好玩"],
  ["心配", "しんぱい", "な形容詞", "擔心"],
  ["大丈夫", "だいじょうぶ", "な形容詞", "冇事／冇問題"],
  ["忘れる", "わすれる", "動詞", "唔記得"],
  ["笑う", "わらう", "動詞", "笑"],
  ["気持ち", "きもち", "名詞", "心情／感覺"],
  ["嘘", "うそ", "名詞", "謊話；口語亦常講「唔係掛」"],
  ["実は", "じつは", "副詞／口語", "其實"],
  ["まさか", "まさか", "副詞／口語", "唔通／點會（難以置信）"],
];

const PACK_2026_12_04_OP: Array<[string, string, string, string]> = [
  ["帽子", "ぼうし", "名詞", "帽"],
  ["預ける", "あずける", "動詞", "託俾人保管"],
  ["お前", "おまえ", "副詞／口語", "你（男對熟人，口語）"],
  ["いつか", "いつか", "副詞／口語", "終有一日"],
  ["きっと", "きっと", "副詞／口語", "一定"],
  ["返す", "かえす", "動詞", "還"],
  ["立派", "りっぱ", "な形容詞", "出色／像樣"],
  ["海賊", "かいぞく", "名詞", "海賊"],
  ["そっくり", "そっくり", "な形容詞", "一模一樣"],
  ["出発", "しゅっぱつ", "名詞", "出發"],
];
const PACK_2026_12_05: Array<[string, string, string, string]> = [
  ["遅い", "おそい", "い形容詞", "遲"],
  ["早い", "はやい", "い形容詞", "早；亦指快"],
  ["無理", "むり", "な形容詞", "唔得／做唔到"],
  ["本気", "ほんき", "な形容詞", "認真"],
  ["会う", "あう", "動詞", "見面"],
  ["断る", "ことわる", "動詞", "拒絕"],
  ["約束", "やくそく", "名詞", "約定"],
  ["予定", "よてい", "名詞", "預定／行程"],
  ["せっかく", "せっかく", "副詞／口語", "難得"],
  ["とりあえず", "とりあえず", "副詞／口語", "總之先／暫時先"],
];
const PACK_2026_12_06: Array<[string, string, string, string]> = [
  ["うるさい", "うるさい", "い形容詞", "嘈；叫人收聲時亦常用"],
  ["悔しい", "くやしい", "い形容詞", "不甘心／好唔抵"],
  ["変", "へん", "な形容詞", "古怪／唔妥"],
  ["最悪", "さいあく", "な形容詞", "糟透了"],
  ["怒る", "おこる", "動詞", "發脾氣"],
  ["逃げる", "にげる", "動詞", "逃走／避開"],
  ["相手", "あいて", "名詞", "對方／對手"],
  ["理由", "りゆう", "名詞", "理由"],
  ["絶対", "ぜったい", "副詞／口語", "絕對"],
  ["なぜ", "なぜ", "副詞／口語", "點解"],
];
const PACK_2026_12_07: Array<[string, string, string, string]> = [
  ["怪しい", "あやしい", "い形容詞", "可疑"],
  ["まずい", "まずい", "い形容詞", "不妙（情況）"],
  ["正直", "しょうじき", "な形容詞", "誠實／坦白"],
  ["素直", "すなお", "な形容詞", "率直、唔拐彎抹角"],
  ["隠す", "かくす", "動詞", "隱藏"],
  ["バレる", "ばれる", "動詞", "被揭穿／穿煲"],
  ["秘密", "ひみつ", "名詞", "秘密"],
  ["本当", "ほんとう", "名詞", "真嘅／事實；口語常講「真係？」"],
  ["たぶん", "たぶん", "副詞／口語", "大概"],
  ["どうせ", "どうせ", "副詞／口語", "橫豎／反正"],
];

const PACK_2026_12_14: Array<[string, string, string, string]> = [
  ["恥ずかしい", "はずかしい", "い形容詞", "尷尬／害羞"],
  ["寂しい", "さびしい", "い形容詞", "寂寞"],
  ["迷惑", "めいわく", "な形容詞", "麻煩／打擾"],
  ["必要", "ひつよう", "な形容詞", "必要"],
  ["頼む", "たのむ", "動詞", "拜託"],
  ["謝る", "あやまる", "動詞", "道歉"],
  ["返事", "へんじ", "名詞", "回覆"],
  ["お願い", "おねがい", "名詞", "請求／拜託"],
  ["ごめん", "ごめん", "副詞／口語", "對唔住"],
  ["よろしく", "よろしく", "副詞／口語", "請多關照"],
];

const PACK_2026_12_15: Array<[string, string, string, string]> = [
  ["すごい", "すごい", "い形容詞", "好勁／厲害"],
  ["危ない", "あぶない", "い形容詞", "危險"],
  ["大事", "だいじ", "な形容詞", "重要"],
  ["安心", "あんしん", "な形容詞", "放心"],
  ["頑張る", "がんばる", "動詞", "努力／加油"],
  ["諦める", "あきらめる", "動詞", "放棄"],
  ["夢", "ゆめ", "名詞", "夢想"],
  ["仲間", "なかま", "名詞", "同伴"],
  ["もちろん", "もちろん", "副詞／口語", "當然"],
  ["やっと", "やっと", "副詞／口語", "終於"],
];


const PACK_2026_12_16: Array<[string, string, string, string]> = [
  ["強い", "つよい", "い形容詞", "強／厲害"],
  ["優しい", "やさしい", "い形容詞", "溫柔／好心"],
  ["幸せ", "しあわせ", "な形容詞", "幸福"],
  ["苦手", "にがて", "な形容詞", "唔擅長／頭痛"],
  ["信じる", "しんじる", "動詞", "相信"],
  ["守る", "まもる", "動詞", "保護／遵守"],
  ["助ける", "たすける", "動詞", "救／幫手"],
  ["覚悟", "かくご", "名詞", "覺悟／心理準備"],
  ["さすが", "さすが", "副詞／口語", "不愧係／果然厲害"],
  ["ずっと", "ずっと", "副詞／口語", "一直"],
];

const PACK_2026_12_17: Array<[string, string, string, string]> = [
  ["難しい", "むずかしい", "い形容詞", "難"],
  ["羨ましい", "うらやましい", "い形容詞", "羨慕"],
  ["残念", "ざんねん", "な形容詞", "可惜／遺憾"],
  ["不安", "ふあん", "な形容詞", "不安／唔安心"],
  ["決める", "きめる", "動詞", "決定"],
  ["驚く", "おどろく", "動詞", "嚇親／驚訝"],
  ["困る", "こまる", "動詞", "為難／頭痛"],
  ["後悔", "こうかい", "名詞", "後悔"],
  ["急に", "きゅうに", "副詞／口語", "突然"],
  ["ついに", "ついに", "副詞／口語", "終於"],
];

const PACK_2026_12_18: Array<[string, string, string, string]> = [
  ["痛い", "いたい", "い形容詞", "痛"],
  ["眠い", "ねむい", "い形容詞", "眼瞓"],
  ["平気", "へいき", "な形容詞", "冇所謂／頂得住"],
  ["邪魔", "じゃま", "な形容詞", "阻住／阻礙"],
  ["探す", "さがす", "動詞", "搵"],
  ["見つける", "みつける", "動詞", "搵到"],
  ["確かめる", "たしかめる", "動詞", "確認"],
  ["敵", "てき", "名詞", "敵人"],
  ["すぐ", "すぐ", "副詞／口語", "即刻"],
  ["なるほど", "なるほど", "副詞／口語", "原來如此"],
];

const PACK_2026_12_19: Array<[string, string, string, string]> = [
  ["遠い", "とおい", "い形容詞", "遠"],
  ["近い", "ちかい", "い形容詞", "近"],
  ["自由", "じゆう", "な形容詞", "自由"],
  ["普通", "ふつう", "な形容詞", "普通"],
  ["向かう", "むかう", "動詞", "前往"],
  ["追う", "おう", "動詞", "追"],
  ["止まる", "とまる", "動詞", "停低"],
  ["場所", "ばしょ", "名詞", "地方"],
  ["どこ", "どこ", "副詞／口語", "邊度"],
  ["どうして", "どうして", "副詞／口語", "點解"],
];


const PACK_2026_12_21: Array<[string, string, string, string]> = [
  ["懐かしい", "なつかしい", "い形容詞", "懷念"],
  ["長い", "ながい", "い形容詞", "長"],
  ["大切", "たいせつ", "な形容詞", "重要／珍惜"],
  ["素敵", "すてき", "な形容詞", "好正／好吸引"],
  ["思い出す", "おもいだす", "動詞", "記起"],
  ["見送る", "みおくる", "動詞", "送行"],
  ["伝える", "つたえる", "動詞", "轉告／講俾人聽"],
  ["思い出", "おもいで", "名詞", "回憶"],
  ["最後", "さいご", "名詞", "最後"],
  ["そろそろ", "そろそろ", "副詞／口語", "差唔多要"],
];


const PACK_2026_12_21_COLLOQUIAL: Array<[string, string, string, string]> = [
  ["あのさ", "あのさ", "副詞／口語", "我同你講"],
  ["エモい", "えもい", "い形容詞", "好有感覺／好有氣氛"],
  ["いいね", "いいね", "副詞／口語", "唔錯喎"],
  ["ガチで", "がちで", "副詞／口語", "真係／認真講"],
  ["うざい", "うざい", "い形容詞", "好煩"],
  ["お疲れ様", "おつかれさま", "副詞／口語", "辛苦晒"],
  ["どうしたの", "どうしたの", "副詞／口語", "點樣呀／做咩事"],
  ["めっちゃ", "めっちゃ", "副詞／口語", "超級"],
  ["食べよう", "たべよう", "動詞", "嚟食啦"],
  ["マジで", "まじで", "副詞／口語", "真係假㗎"],
  ["確かに", "たしかに", "副詞／口語", "的確係"],
  ["ううん", "ううん", "副詞／口語", "唔係／冇"],
  ["やばい", "やばい", "い形容詞", "大鑊／勁（睇情境）"],
  ["えっと", "えっと", "副詞／口語", "即係……"],
  ["かわいい", "かわいい", "い形容詞", "好可愛"],
  ["どうしよう", "どうしよう", "副詞／口語", "點算好"],
  ["しまった", "しまった", "副詞／口語", "糟喇"],
  ["なんか", "なんか", "副詞／口語", "總覺得／有啲"],
  ["おめでとう", "おめでとう", "副詞／口語", "恭喜"],
  ["じゃあね", "じゃあね", "副詞／口語", "拜拜"],
  ["行こう", "いこう", "動詞", "走啦"],
  ["あー、疲れた", "あー、つかれた", "副詞／口語", "唉，好攰呀"],
  ["よし", "よし", "副詞／口語", "好，決定咗"],
  ["つーか", "つーか", "副詞／口語", "應該話／換句話講"],
  ["いただきます", "いただきます", "副詞／口語", "我要開動喇"],
  ["わかった", "わかった", "動詞", "明白喇"],
  ["何で", "なんで", "副詞／口語", "點解"],
  ["ばか", "ばか", "名詞", "白痴"],
  ["あれれ", "あれれ", "副詞／口語", "咦？"],
  ["ダメ", "だめ", "な形容詞", "唔得"],
  ["まじ卍", "まじまんじ", "副詞／口語", "超正／好誇張（年輕用語）"],
  ["それな", "それな", "副詞／口語", "就係咁／超認同"],
  ["ありえない", "ありえない", "い形容詞", "太誇張喇"],
  ["神すぎ", "かみすぎ", "副詞／口語", "勁到誇張"],
  ["普通に", "ふつうに", "副詞／口語", "其實就……／好正常咁"],
  ["お腹すいた", "おなかすいた", "副詞／口語", "好肚餓"],
  ["うん", "うん", "副詞／口語", "嗯"],
  ["お先に", "おさきに", "副詞／口語", "我行先"],
]


const PACK_2026_12_22: Array<[string, string, string, string]> = [
  ["ひどい", "ひどい", "い形容詞", "好過分／好差"],
  ["ずるい", "ずるい", "い形容詞", "奸詐／唔公平"],
  ["特別", "とくべつ", "な形容詞", "特別"],
  ["真剣", "しんけん", "な形容詞", "認真"],
  ["付き合う", "つきあう", "動詞", "拍拖／交往"],
  ["照れる", "てれる", "動詞", "怕醜"],
  ["振る", "ふる", "動詞", "拒絕（告白）"],
  ["告白", "こくはく", "名詞", "告白"],
  ["彼女", "かのじょ", "名詞", "女朋友／佢（女）"],
  ["ちゃんと", "ちゃんと", "副詞／口語", "好好咁／認真咁"],
];

const PACK_2026_12_23: Array<[string, string, string, string]> = [
  ["弱い", "よわい", "い形容詞", "弱"],
  ["おかしい", "おかしい", "い形容詞", "奇怪／不對勁"],
  ["危険", "きけん", "な形容詞", "危險"],
  ["最高", "さいこう", "な形容詞", "最正／最棒"],
  ["勝つ", "かつ", "動詞", "贏"],
  ["負ける", "まける", "動詞", "輸"],
  ["戦う", "たたかう", "動詞", "戰鬥／打"],
  ["力", "ちから", "名詞", "力量"],
  ["命", "いのち", "名詞", "性命"],
  ["いきなり", "いきなり", "副詞／口語", "突然"],
];

const PACK_2026_12_24: Array<[string, string, string, string]> = [
  ["ありがたい", "ありがたい", "い形容詞", "令人感激／難得"],
  ["もったいない", "もったいない", "い形容詞", "可惜／浪費"],
  ["丁寧", "ていねい", "な形容詞", "有禮貌／細心"],
  ["満足", "まんぞく", "な形容詞", "滿意"],
  ["贈る", "おくる", "動詞", "送（禮物）"],
  ["喜ぶ", "よろこぶ", "動詞", "高興／開心"],
  ["プレゼント", "ぷれぜんと", "名詞", "禮物"],
  ["お礼", "おれい", "名詞", "道謝／謝禮"],
  ["ありがとう", "ありがとう", "副詞／口語", "多謝"],
  ["わざわざ", "わざわざ", "副詞／口語", "特地"],
];

const PACK_2026_12_25: Array<[string, string, string, string]> = [
  ["甘い", "あまい", "い形容詞", "甜"],
  ["賑やか", "にぎやか", "な形容詞", "熱鬧"],
  ["祝う", "いわう", "動詞", "慶祝"],
  ["誘う", "さそう", "動詞", "邀請"],
  ["集まる", "あつまる", "動詞", "聚集／集合"],
  ["クリスマス", "くりすます", "名詞", "聖誕節"],
  ["雪", "ゆき", "名詞", "雪"],
  ["家族", "かぞく", "名詞", "屋企人"],
  ["久しぶり", "ひさしぶり", "副詞／口語", "好久不見"],
  ["一緒に", "いっしょに", "副詞／口語", "一齊"],
];

const PACK_2026_12_26: Array<[string, string, string, string]> = [
  ["正しい", "ただしい", "い形容詞", "啱／正確"],
  ["面倒", "めんどう", "な形容詞", "麻煩"],
  ["失礼", "しつれい", "な形容詞", "失禮"],
  ["違う", "ちがう", "動詞", "唔係／唔同"],
  ["説明する", "せつめいする", "動詞", "解釋"],
  ["気づく", "きづく", "動詞", "察覺／發現"],
  ["勘違い", "かんちがい", "名詞", "誤會／搞錯"],
  ["誤解", "ごかい", "名詞", "誤解"],
  ["つまり", "つまり", "副詞／口語", "即係"],
  ["とにかく", "とにかく", "副詞／口語", "總之"],
];

const PACK_2026_12_27: Array<[string, string, string, string]> = [
  ["心強い", "こころづよい", "い形容詞", "有人撐、覺得安心"],
  ["頼もしい", "たのもしい", "い形容詞", "可靠"],
  ["得意", "とくい", "な形容詞", "擅長／拿手"],
  ["助かる", "たすかる", "動詞", "得救／幫到手"],
  ["頼る", "たよる", "動詞", "依靠"],
  ["任せる", "まかせる", "動詞", "交俾／放心交託"],
  ["味方", "みかた", "名詞", "自己人／盟友"],
  ["相談", "そうだん", "名詞", "商量"],
  ["ぜひ", "ぜひ", "副詞／口語", "務必／一定要"],
  ["どうか", "どうか", "副詞／口語", "拜託（懇求）"],
];

const PACK_2026_12_28: Array<[string, string, string, string]> = [
  ["仕方ない", "しかたない", "い形容詞", "冇辦法"],
  ["冷静", "れいせい", "な形容詞", "冷靜"],
  ["必死", "ひっし", "な形容詞", "拼命"],
  ["焦る", "あせる", "動詞", "心急"],
  ["迷う", "まよう", "動詞", "猶豫"],
  ["慌てる", "あわてる", "動詞", "慌張"],
  ["悩む", "なやむ", "動詞", "煩惱"],
  ["余裕", "よゆう", "名詞", "餘裕"],
  ["決心", "けっしん", "名詞", "決心"],
  ["結局", "けっきょく", "副詞／口語", "到頭來"],
];

const PACK_2026_12_29: Array<[string, string, string, string]> = [
  ["冷たい", "つめたい", "い形容詞", "冷淡；亦指凍"],
  ["苦しい", "くるしい", "い形容詞", "難受／辛苦"],
  ["嫌", "いや", "な形容詞", "唔願意／唔要"],
  ["許す", "ゆるす", "動詞", "原諒"],
  ["泣く", "なく", "動詞", "喊／哭"],
  ["戻る", "もどる", "動詞", "返回／返嚟"],
  ["仲直り", "なかなおり", "名詞", "和好"],
  ["涙", "なみだ", "名詞", "眼淚"],
  ["二度と", "にどと", "副詞／口語", "再也（不）"],
  ["わざと", "わざと", "副詞／口語", "故意"],
];

const PACK_2026_12_30: Array<[string, string, string, string]> = [
  ["厳しい", "きびしい", "い形容詞", "嚴格"],
  ["しつこい", "しつこい", "い形容詞", "纏住唔放"],
  ["わがまま", "わがまま", "な形容詞", "任性"],
  ["真面目", "まじめ", "な形容詞", "認真"],
  ["認める", "みとめる", "動詞", "承認"],
  ["従う", "したがう", "動詞", "聽從"],
  ["逆らう", "さからう", "動詞", "反抗"],
  ["我慢", "がまん", "名詞", "忍耐"],
  ["あくまで", "あくまで", "副詞／口語", "始終／純粹"],
  ["むしろ", "むしろ", "副詞／口語", "反而"],
];

const PACK_2026_12_31: Array<[string, string, string, string]> = [
  ["めでたい", "めでたい", "い形容詞", "可喜可賀"],
  ["惜しい", "おしい", "い形容詞", "可惜"],
  ["無事", "ぶじ", "な形容詞", "平安無事"],
  ["幸運", "こううん", "な形容詞", "幸運"],
  ["終わる", "おわる", "動詞", "結束"],
  ["迎える", "むかえる", "動詞", "迎接"],
  ["願う", "ねがう", "動詞", "許願／祈求"],
  ["今年", "ことし", "名詞", "今年"],
  ["来年", "らいねん", "名詞", "來年"],
  ["いよいよ", "いよいよ", "副詞／口語", "終於／就快"],
];

const PACK_2027_01_01: Array<[string, string, string, string]> = [
  ["素晴らしい", "すばらしい", "い形容詞", "好極／精彩"],
  ["珍しい", "めずらしい", "い形容詞", "少見／難得"],
  ["上手", "じょうず", "な形容詞", "叻／擅長"],
  ["完璧", "かんぺき", "な形容詞", "完美"],
  ["始める", "はじめる", "動詞", "開始"],
  ["続ける", "つづける", "動詞", "繼續"],
  ["選ぶ", "えらぶ", "動詞", "揀"],
  ["目標", "もくひょう", "名詞", "目標"],
  ["始まり", "はじまり", "名詞", "開始／開端"],
  ["これから", "これから", "副詞／口語", "由而家開始／之後"],
];

const PACK_2027_01_02: Array<[string, string, string, string]> = [
  ["恐ろしい", "おそろしい", "い形容詞", "恐怖、嚇人"],
  ["憎い", "にくい", "い形容詞", "可恨"],
  ["当然", "とうぜん", "な形容詞", "理所當然"],
  ["意外", "いがい", "な形容詞", "出乎意料"],
  ["疑う", "うたがう", "動詞", "懷疑"],
  ["裏切る", "うらぎる", "動詞", "背叛"],
  ["隠れる", "かくれる", "動詞", "躲起來"],
  ["犯人", "はんにん", "名詞", "犯人"],
  ["証拠", "しょうこ", "名詞", "證據"],
  ["必ず", "かならず", "副詞／口語", "一定"],
];


describe("built-in deck", () => {
  it("keeps the original 50 words with the given glosses", () => {
    assert.deepEqual(
      BUILTIN_CARDS.slice(0, 50).map((card) => [card.word, card.reading, card.type, card.meaning]),
      EXPECTED,
    );
  });

  it("includes the 2026-12-04 心情同反應 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "心情同反應");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-04" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_04,
    );
  });

  it("includes the 2026-12-04 海賊王・託帽 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "海賊王・託帽");
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-04" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_04_OP,
    );
  });

  it("includes the 2026-12-05 約定同見面 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "約定同見面");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-05" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_05,
    );
  });

  it("includes the 2026-12-06 生氣同衝突 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "生氣同衝突");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-06" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_06,
    );
  });

it("includes the 2026-12-07 秘密同坦白 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "秘密同坦白");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-07" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_07,
    );
  });

  it("includes the 2026-12-14 拜託同道歉 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "拜託同道歉");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-14" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_14,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("恥ずかしい")?.example, "恥ずかしいよ。");
    assert.equal(byWord.get("頼む")?.example, "頼む、助けて。");
    assert.equal(byWord.get("ごめん")?.exampleMeaning, "對唔住，遲咗。");
    assert.equal(byWord.get("よろしく")?.example, "これからよろしく。");
  });

  it("includes the 2026-12-15 鼓勵同努力 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "鼓勵同努力");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-15" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_15,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("すごい")?.example, "すごい、できた！");
    assert.equal(byWord.get("頑張る")?.example, "一緒に頑張ろう。");
    assert.equal(byWord.get("諦める")?.exampleMeaning, "唔好放棄。");
    assert.equal(byWord.get("やっと")?.example, "やっと会えた。");
  });

  it("includes the 2026-12-16 相信同保護 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "相信同保護");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-16" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_16,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("強い")?.example, "お前、強いな。");
    assert.equal(byWord.get("信じる")?.example, "俺を信じろ。");
    assert.equal(byWord.get("助ける")?.exampleMeaning, "救我。");
    assert.equal(byWord.get("ずっと")?.example, "ずっと待ってた。");
  });

  it("includes the 2026-12-17 驚訝同決定 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "驚訝同決定");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-17" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_17,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("難しい")?.example, "これは難しい。");
    assert.equal(byWord.get("決める")?.example, "俺が決める。");
    assert.equal(byWord.get("困る")?.exampleMeaning, "咁就麻煩喇。");
    assert.equal(byWord.get("ついに")?.example, "ついに来た。");
  });


  it("includes the 2026-12-18 身體狀況同追查 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "身體狀況同追查");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-18" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_18,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("痛い")?.example, "足、痛いよ。");
    assert.equal(byWord.get("探す")?.example, "どこを探す？");
    assert.equal(byWord.get("確かめる")?.exampleMeaning, "我再確認一次。");
    assert.equal(byWord.get("なるほど")?.example, "なるほど、そうか。");
  });

  it("includes the 2026-12-19 去向同追問 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "去向同追問");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-19" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_19,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("遠い")?.example, "駅まで遠いよ。");
    assert.equal(byWord.get("追う")?.example, "あいつを追え。");
    assert.equal(byWord.get("場所")?.exampleMeaning, "你識唔識呢個地方？");
    assert.equal(byWord.get("どうして")?.example, "どうして来たの？");
  });


  it("includes the 2026-12-21 回憶同告別 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "回憶同告別");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-21" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_21,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("懐かしい")?.example, "懐かしいね。");
    assert.equal(byWord.get("見送る")?.example, "駅まで見送る。");
    assert.equal(byWord.get("思い出")?.exampleMeaning, "係一段美好回憶。");
    assert.equal(byWord.get("そろそろ")?.example, "そろそろ行くね。");
  });

  it("includes the 2026-12-21 日常口語 pack and keeps 回憶同告別", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "日常口語");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 38);
    assert.ok(pack.every((card) => card.date === "2026-12-21" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_21_COLLOQUIAL,
    );
    assert.equal(BUILTIN_CARDS.filter((card) => card.theme === "回憶同告別").length, 10);
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("あのさ")?.example, "あのさ、聞いてよ。");
    assert.equal(byWord.get("しまった")?.reading, "しまった");
    assert.equal(byWord.get("お先に")?.exampleMeaning, "我行先喇。");
  });

  it("includes the 2026-12-22 戀愛同告白 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "戀愛同告白");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-22" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_22,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("ひどい")?.example, "ひどいよ、それ。");
    assert.equal(byWord.get("付き合う")?.example, "俺と付き合って。");
    assert.equal(byWord.get("振る")?.exampleMeaning, "我俾人拒絕咗。");
    assert.equal(byWord.get("ちゃんと")?.example, "ちゃんと聞いて。");
  });

  it("includes the 2026-12-23 戰鬥同勝負 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "戰鬥同勝負");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-23" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_23,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("弱い")?.example, "俺はまだ弱い。");
    assert.equal(byWord.get("勝つ")?.example, "絶対に勝つ。");
    assert.equal(byWord.get("戦う")?.exampleMeaning, "一齊戰鬥啦。");
    assert.equal(byWord.get("いきなり")?.example, "いきなり何だよ。");
  });
  it("includes the 2026-12-24 感謝同送禮 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "感謝同送禮");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-24" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_24,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("ありがたい")?.example, "それはありがたい。");
    assert.equal(byWord.get("贈る")?.example, "これを贈るよ。");
    assert.equal(byWord.get("お礼")?.exampleMeaning, "我想同你道謝。");
    assert.equal(byWord.get("わざわざ")?.example, "わざわざ来てくれて。");
  });

  it("includes the 2026-12-25 聖誕同相聚 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "聖誕同相聚");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-25" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_25,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("甘い")?.example, "このケーキ、甘いね。");
    assert.equal(byWord.get("誘う")?.example, "パーティーに誘われた。");
    assert.equal(byWord.get("クリスマス")?.exampleMeaning, "聖誕快樂！");
    assert.equal(byWord.get("久しぶり")?.example, "久しぶりだね。");
  });

  it("includes the 2026-12-26 誤會同澄清 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "誤會同澄清");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-26" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_26,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("正しい")?.example, "それが正しいの？");
    assert.equal(byWord.get("違う")?.example, "違う、そうじゃない。");
    assert.equal(byWord.get("勘違い")?.exampleMeaning, "嗰個係你誤會。");
    assert.equal(byWord.get("とにかく")?.example, "とにかく、聞いてくれ。");
  });


  it("includes the 2026-12-27 幫忙同依靠 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "幫忙同依靠");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-27" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_27,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("心強い")?.example, "君がいると心強い。");
    assert.equal(byWord.get("助かる")?.example, "来てくれて助かる。");
    assert.equal(byWord.get("相談")?.exampleMeaning, "我想同你商量吓。");
    assert.equal(byWord.get("どうか")?.example, "どうか、助けて。");
  });

  it("includes the 2026-12-28 猶豫同心急 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "猶豫同心急");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-28" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_28,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("仕方ない")?.example, "仕方ない、俺が行く。");
    assert.equal(byWord.get("焦る")?.example, "焦るな、まだ早い。");
    assert.equal(byWord.get("余裕")?.exampleMeaning, "仲有餘裕。");
    assert.equal(byWord.get("結局")?.example, "結局、そうなった。");
  });

  it("includes the 2026-12-29 原諒同和好 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "原諒同和好");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-29" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_29,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("冷たい")?.example, "そんなに冷たいな。");
    assert.equal(byWord.get("許す")?.example, "今度だけ許す。");
    assert.equal(byWord.get("仲直り")?.exampleMeaning, "我哋和好啦。");
    assert.equal(byWord.get("わざと")?.example, "わざとじゃない。");
  });

  it("includes the 2026-12-30 性格同態度 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "性格同態度");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-30" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_30,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("厳しい")?.example, "先生、厳しすぎるよ。");
    assert.equal(byWord.get("認める")?.example, "負けは認めるよ。");
    assert.equal(byWord.get("我慢")?.exampleMeaning, "我忍唔住喇。");
    assert.equal(byWord.get("むしろ")?.example, "むしろ君のせいだ。");
  });

  it("includes the 2027-01-02 懷疑同背叛 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "懷疑同背叛");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2027-01-02" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2027_01_02,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("恐ろしい")?.example, "恐ろしい話だね。");
    assert.equal(byWord.get("疑う")?.example, "俺を疑うのか？");
    assert.equal(byWord.get("証拠")?.exampleMeaning, "有冇證據？");
    assert.equal(byWord.get("必ず")?.example, "必ず戻ってくる。");
  });

  it("includes the 2027-01-01 新開始同目標 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "新開始同目標");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2027-01-01" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2027_01_01,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("素晴らしい")?.example, "今日は素晴らしい日だ。");
    assert.equal(byWord.get("始める")?.example, "さあ、始めよう。");
    assert.equal(byWord.get("目標")?.exampleMeaning, "今年目標係咩？");
    assert.equal(byWord.get("これから")?.example, "これからどうする？");
  });

  it("includes the 2026-12-31 年尾同新年 pack", () => {
    const pack = BUILTIN_CARDS.filter((card) => card.theme === "年尾同新年");
    assert.equal(BUILTIN_CARDS.length, 328);
    assert.equal(pack.length, 10);
    assert.ok(pack.every((card) => card.date === "2026-12-31" && card.source === "builtin"));
    assert.deepEqual(
      pack.map((card) => [card.word, card.reading, card.type, card.meaning]),
      PACK_2026_12_31,
    );
    const byWord = new Map(pack.map((card) => [card.word, card]));
    assert.equal(byWord.get("めでたい")?.example, "今年もめでたいね。");
    assert.equal(byWord.get("迎える")?.example, "新年を一緒に迎えよう。");
    assert.equal(byWord.get("今年")?.exampleMeaning, "今年發生咗好多事。");
    assert.equal(byWord.get("いよいよ")?.example, "いよいよ年が明ける。");
  });




  it("gives every builtin word a short example and a Chinese gloss", () => {
    const examples = new Set<string>();
    for (const card of BUILTIN_CARDS) {
      const example = card.example ?? "";
      const gloss = card.exampleMeaning ?? "";
      assert.ok(example.length > 0, `${card.word} is missing an example`);
      assert.ok(gloss.length > 0, `${card.word} is missing an example gloss`);
      assert.equal(example, example.trim(), card.word);
      assert.equal(gloss, gloss.trim(), card.word);
      assert.ok([...example].length <= 18, `${card.word} example is too long: ${example}`);
      assert.ok([...gloss].length <= 16, `${card.word} gloss is too long: ${gloss}`);
      assert.match(example, /[ぁ-んァ-ン]/, card.word);
      assert.match(gloss, /[\u4e00-\u9fff]/, card.word);
      assert.equal(examples.has(example), false, `duplicate example: ${example}`);
      examples.add(example);
    }
    assert.equal(examples.size, BUILTIN_CARDS.length);
  });

  it("keeps sample example sentences", () => {
    const byWord = new Map(BUILTIN_CARDS.map((card) => [card.word, card]));
    assert.equal(byWord.get("面白い")?.example, "この話、面白いね。");
    assert.equal(byWord.get("面白い")?.exampleMeaning, "呢個故事好有趣。");
    assert.equal(byWord.get("見る")?.example, "このアニメ、見る？");
    assert.equal(byWord.get("嘘")?.example, "嘘でしょ。");
    assert.equal(byWord.get("嘘")?.exampleMeaning, "唔係掛。");
    assert.equal(byWord.get("お前")?.example, "お前ならできる。");
    assert.equal(byWord.get("お前")?.type, "副詞／口語");
    assert.equal(byWord.get("約束")?.example, "約束だろ。");
    assert.equal(byWord.get("なぜ")?.example, "なぜ言わないの？");
    assert.equal(byWord.get("なぜ")?.exampleMeaning, "點解唔講？");
    assert.equal(byWord.get("秘密")?.example, "これは秘密だ。");
    assert.equal(byWord.get("バレる")?.exampleMeaning, "已經穿煲喇。");
  });

  it("keeps the part-of-speech counts", () => {
    const tally = new Map<string, number>();
    for (const card of BUILTIN_CARDS) tally.set(card.type, (tally.get(card.type) ?? 0) + 1);
    assert.equal(tally.get("い形容詞"), 60);
    assert.equal(tally.get("な形容詞"), 54);
    assert.equal(tally.get("動詞"), 84);
    assert.equal(tally.get("名詞"), 54);
    assert.equal(tally.get("副詞／口語"), 76);
  });
});

describe("part-of-speech groups", () => {
  it("files 副詞 and 口語 with 副詞／口語", () => {
    assert.equal(posGroup("副詞"), "副詞／口語");
    assert.equal(posGroup("口語"), "副詞／口語");
    assert.equal(posGroup("副詞／口語"), "副詞／口語");
    assert.equal(posGroup("動詞"), "動詞");
  });
});

describe("JSON import", () => {
  it("accepts the suggested object, including the example file", () => {
    const sample = readFileSync("public/example-import.json", "utf8");
    const parsed = parseImport(sample);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.date, "2026-12-03");
    assert.equal(parsed.theme, "便利店");
    assert.deepEqual(parsed.words[0], { word: "見る", reading: "みる", type: "動詞", meaning: "睇" });
  });

  it("accepts a bare array and every allowed type", () => {
    const parsed = parseImport(
      JSON.stringify([
        { word: "速い", reading: "はやい", type: "い形容詞", meaning: "快" },
        { word: "好き", reading: "すき", type: "な形容詞", meaning: "中意" },
        { word: "走る", reading: "はしる", type: "動詞", meaning: "跑" },
        { word: "駅", reading: "えき", type: "名詞", meaning: "車站" },
        { word: "すぐ", reading: "すぐ", type: "副詞", meaning: "即刻" },
        { word: "やっぱ", reading: "やっぱ", type: "口語", meaning: "果然" },
        { word: "別に", reading: "べつに", type: "副詞/口語", meaning: "都唔係" },
      ]),
    );
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.date, undefined);
    assert.deepEqual(
      parsed.words.map((word) => word.type),
      ["い形容詞", "な形容詞", "動詞", "名詞", "副詞", "口語", "副詞／口語"],
    );
  });

  it("keeps a different gloss and skips an exact duplicate", () => {
    const parsed = parseImport(
      JSON.stringify({
        words: [
          { word: "見る", reading: "みる", type: "動詞", meaning: "着" },
          { word: "見る", reading: "みる", type: "動詞", meaning: "睇" },
        ],
      }),
    );
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const { fresh, skipped } = takeNewWords(
      BUILTIN_CARDS.map((card) => ({
        word: card.word,
        reading: card.reading,
        type: card.type,
        meaning: card.meaning,
      })),
      parsed.words,
    );
    assert.equal(skipped, 1);
    assert.deepEqual(fresh, [{ word: "見る", reading: "みる", type: "動詞", meaning: "着" }]);
  });

  it("rejects invalid files with a specific reason", () => {
    const broken = parseImport("{");
    assert.equal(broken.ok, false);
    if (!broken.ok) assert.match(broken.errors[0] ?? "", /JSON/);

    const badType = parseImport(JSON.stringify({ words: [{ word: "駅", reading: "えき", type: "形容詞", meaning: "車站" }] }));
    assert.equal(badType.ok, false);
    if (!badType.ok) assert.match(badType.errors[0] ?? "", /type/);

    const missing = parseImport(JSON.stringify({ words: [{ word: "駅", type: "名詞", meaning: "車站" }] }));
    assert.equal(missing.ok, false);
    if (!missing.ok) assert.match(missing.errors.join(" "), /reading/);

    const badDate = parseImport(JSON.stringify({ date: "2026-02-31", words: [{ word: "駅", reading: "えき", type: "名詞", meaning: "車站" }] }));
    assert.equal(badDate.ok, false);
    if (!badDate.ok) assert.match(badDate.errors[0] ?? "", /date/);

    const several = parseImport(
      JSON.stringify({ date: "2026-13-01", words: [{ word: "駅", type: "場所", meaning: "車站" }] }),
    );
    assert.equal(several.ok, false);
    if (!several.ok) {
      const joined = several.errors.join(" ");
      assert.match(joined, /date/);
      assert.match(joined, /reading/);
      assert.match(joined, /場所/);
    }

    const empty = parseImport(JSON.stringify({ theme: "空", words: [] }));
    assert.equal(empty.ok, false);
    if (!empty.ok) assert.match(empty.errors[0] ?? "", /空/);
  });

  it("strips a byte-order mark and ignores extra fields", () => {
    const parsed = parseImport(
      `\uFEFF{"theme":"學校","note":"ignore","words":[{"word":"授業","reading":"じゅぎょう","type":"名詞","meaning":"堂","extra":1}]}`,
    );
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.theme, "學校");
    assert.deepEqual(parsed.words, [{ word: "授業", reading: "じゅぎょう", type: "名詞", meaning: "堂" }]);
  });
});
