/**
 * Hanyu Pinyin for every Chinese word and line shown in the journey. Tone marks follow the spoken form in context
 * (一 yí before a 4th tone: 一次 yí cì, 一个 yí ge, 一定 yídìng; yì elsewhere: 一根 yì gēn, 一圈 yì quān;
 * neutral tones: 谢谢 xièxie, 这个 zhège, 饺子 jiǎozi). Add a line here when new Chinese text is added; ZhText
 * renders unknown Chinese without pinyin and warns in development.
 */
export const pinyin: Record<string, string> = {
  // Greetings and ordering (breakfast shop, dumpling shop)
  "老板，早上好！": "Lǎobǎn, zǎoshang hǎo!",
  "我要饺子。": "Wǒ yào jiǎozi.",
  "谢谢老板。": "Xièxie lǎobǎn.",
  "谢谢老板，再见！": "Xièxie lǎobǎn, zàijiàn!",
  "这个，来一根。": "Zhège, lái yì gēn.",
  "这个，来两根。": "Zhège, lái liǎng gēn.",
  "要几根？": "Yào jǐ gēn?",
  "想吃什么？": "Xiǎng chī shénme?",
  "要什么馅儿的？": "Yào shénme xiànr de?",
  "慢慢吃。": "Màn man chī.",
  "我想自己点餐。": "Wǒ xiǎng zìjǐ diǎncān.",
  "想自己点一次…": "Xiǎng zìjǐ diǎn yí cì…",
  "想自己包一次饺子…": "Xiǎng zìjǐ bāo yí cì jiǎozi…",
  "饺子包好了！": "Jiǎozi bāo hǎo le!",
  "诶？这是什么味道？": "Éi? Zhè shì shénme wèidào?",
  "好嘞！": "Hǎo lei!",
  "你知道吗？": "Nǐ zhīdào ma?",
  "妈，我在北京挺好的。": "Mā, wǒ zài Běijīng tǐng hǎo de.",
  老板: "lǎobǎn",
  早上好: "zǎoshang hǎo",
  你好: "nǐ hǎo",
  谢谢: "xièxie",
  这个: "zhège",
  那个: "nàge",
  来: "lái",
  来一根: "lái yì gēn",
  要饺子: "yào jiǎozi",
  要: "yào",
  我: "wǒ",
  到: "dào",
  一根: "yì gēn",
  两根: "liǎng gēn",
  三根: "sān gēn",
  饺子: "jiǎozi",
  元宝: "yuánbǎo",
  跟着北京人吃: "gēnzhe Běijīng rén chī",
  // Temple
  "听说转一圈，愿望就会实现。": "Tīngshuō zhuàn yì quān, yuànwàng jiù huì shíxiàn.",
  "我要许什么愿呢？": "Wǒ yào xǔ shénme yuàn ne?",
  "心里有个愿望…": "Xīnli yǒu ge yuànwàng…",
  "先了解，再参与。": "Xiān liǎojiě, zài cānyù.",
  选一个愿望: "xuǎn yí ge yuànwàng",
  先看说明: "xiān kàn shuōmíng",
  先试试看: "xiān shìshi kàn",
  换一个试试: "huàn yí ge shìshi",
  一定要写: "yídìng yào xiě",
  尊重: "zūnzhòng",
  尊重选择: "zūnzhòng xuǎnzé",
  自愿: "zìyuàn",
  学业: "xuéyè",
  雍和宫: "Yōnghé Gōng",
  // Places
  北京: "Běijīng",
  王府井: "Wángfǔjǐng",
  颐和园: "Yíhé Yuán",
  南锣鼓巷: "Nánluógǔ Xiàng",
  清华大学: "Qīnghuá Dàxué",
  什刹海: "Shíchàhǎi",
  // Ingredients
  猪肉: "zhūròu",
  卷心菜: "juǎnxīncài",
  鸡肉: "jīròu",
  牛肉: "niúròu",
  香菇: "xiānggū",
  巧克力: "qiǎokèlì",
  小熊软糖: "xiǎoxióng ruǎntáng",
  草莓: "cǎoméi",
  玉米: "yùmǐ",
  // Dumpling steps
  放馅: "fàng xiàn",
  对折: "duìzhé",
  捏褶: "niē zhě",
  包好: "bāohǎo",
  切开看看: "qiēkāi kànkan",
  看馅: "kàn xiàn",
  // Card seals and titles
  言: "yán",
  愿: "yuàn",
  味: "wèi",
  译: "yì",
  熟人: "shúrén",
  过客: "guòkè",
  "我想要一份饺子。": "Wǒ xiǎng yào yí fèn jiǎozi.",
  新客: "xīnkè",
  老顾客: "lǎo gùkè",
  // Trip title seals on the tassel badges (ป้ายพู่)
  探: "tàn",
  食: "shí",
};

const marks = /[，。！？、…,.!?\s]/g;
/** Pinyin for a Chinese run, ignoring punctuation differences. */
export function pinyinFor(zh: string) {
  if (pinyin[zh]) return pinyin[zh];
  const bare = zh.replace(marks, "");
  const hit = Object.keys(pinyin).find((k) => k.replace(marks, "") === bare);
  return hit ? pinyin[hit] : undefined;
}
