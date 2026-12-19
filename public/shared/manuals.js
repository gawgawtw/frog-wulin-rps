// 《青蛙武林野球拳》共用資料定義：6 大青蛙門派、24 種金庸經典武學秘笈、猜拳牌組
// 前後端（瀏覽器 / Node WebSocket / Cloudflare Workers DO）100% 共用

export const GAME_TITLE = '青蛙武林野球拳';

export const SUITS = {
  scissors: { id: 'scissors', name: '剪刀', emoji: '✌️', icon: '✂️', beats: 'paper', color: '#22d3ee' },
  rock:     { id: 'rock',     name: '石頭', emoji: '✊', icon: '🪨', beats: 'scissors', color: '#f59e0b' },
  paper:    { id: 'paper',    name: '布',   emoji: '🖐️', icon: '📜', beats: 'rock', color: '#f43f5e' },
  joker:    { id: 'joker',    name: '蛙皇鬼牌', emoji: '🐸', icon: '👑', beats: null, color: '#a855f7' },
};

export const POLARITIES = {
  yang: { id: 'yang', name: '陽', label: '陽・白', emoji: '☀️', color: '#f8fafc', badgeBg: 'rgba(248,250,252,0.18)', border: '#e2e8f0' },
  yin:  { id: 'yin',  name: '陰', label: '陰・黑', emoji: '🌑', color: '#94a3b8', badgeBg: 'rgba(15,23,42,0.85)', border: '#6366f1' },
};

export const FACTIONS = [
  {
    id: 'shaolin',
    name: '少林鐵蛙堂',
    emoji: '🛡️',
    accent: '#f59e0b',
    skillName: '護體禪功',
    desc: '開局最大命數 +1；打出「石頭」時攻擊力 +1。',
  },
  {
    id: 'wudang',
    name: '武當太極蛙',
    emoji: '☯️',
    accent: '#38bdf8',
    skillName: '陰陽調和',
    desc: '出拳陰陽與「執金球人」宣告一致時，攻擊力 +2。',
  },
  {
    id: 'beggar',
    name: '丐幫降龍蛙',
    emoji: '🐉',
    accent: '#fb7185',
    skillName: '義氣長虹',
    desc: '打出「布」獲勝時，額外多抽 1 張秘笈牌。',
  },
  {
    id: 'huashan',
    name: '華山劍氣蛙',
    emoji: '⚔️',
    accent: '#22d3ee',
    skillName: '唯快不破',
    desc: '打出「剪刀」時攻擊力 +1；用「虛招」獲勝時再 +1 攻勢抽牌。',
  },
  {
    id: 'xiaoyao',
    name: '逍遙凌波蛙',
    emoji: '🌀',
    accent: '#a78bfa',
    skillName: '凌波身法',
    desc: '開局多抽 1 張秘笈；遭遇「雙鬼相撞」時免受反噬扣命。',
  },
  {
    id: 'mingjiao',
    name: '明教金球使',
    emoji: '🟡',
    accent: '#facc15',
    skillName: '聖火奪令',
    desc: '擔任「執金球人」並贏得回合時，額外 +1 武林令。',
  },
];

export const FACTION_MAP = Object.fromEntries(FACTIONS.map((f) => [f.id, f]));

export const MANUAL_CATEGORIES = {
  reverse: { id: 'reverse', name: '逆轉變招', emoji: '⚡', color: '#22d3ee' },
  defense: { id: 'defense', name: '護體反制', emoji: '🛡️', color: '#34d399' },
  attack:  { id: 'attack',  name: '暴擊奪令', emoji: '🗡️', color: '#fb7185' },
  trick:   { id: 'trick',   name: '詭計干擾', emoji: '🎭', color: '#c084fc' },
};

// 24 種金庸原著武學秘笈：名稱與效果完全契合原著設定
// priority 結算順序：0 封印 -> 1 改拳/改陰陽 -> 2 改攻擊力 -> 3 勝負逆轉 -> 4 護體閃避/反傷 -> 5 暴擊/奪令/回復/種符
export const MANUALS = [
  // === ⚡ 逆轉變招系（6張）===
  {
    id: 'douzhuan',
    name: '斗轉星移',
    origin: '姑蘇慕容',
    category: 'reverse',
    emoji: '🌌',
    color: '#38bdf8',
    priority: 3,
    tier: 1,
    quote: '「以彼之道，還施彼身！」',
    shortDesc: '本回合拳面勝負全面反轉',
    desc: '以慕容家絕學借力反打：本回合拳面原本獲勝者改判落敗、落敗者改判獲勝！（若同時有偶數張斗轉星移則互相抵銷）',
  },
  {
    id: 'qiankun',
    name: '乾坤大挪移',
    origin: '明教聖功',
    category: 'reverse',
    emoji: '☯️',
    color: '#818cf8',
    priority: 1,
    tier: 1,
    quote: '「乾坤顛倒，陰陽易位！」',
    shortDesc: '翻轉本回合陰陽令，且攻擊力 +2',
    desc: '牽引挪移全場內勁：強制將執金球人宣告的「陰／陽」判定對調，並使自身本回合攻擊力 +2。',
  },
  {
    id: 'zuoyou',
    name: '左右互搏',
    origin: '老頑童周伯通',
    category: 'reverse',
    emoji: '👐',
    color: '#22d3ee',
    priority: 1,
    tier: 2,
    quote: '「左手畫圓、右手畫方，雙拳齊發！」',
    shortDesc: '自動切換成最有利拳種，攻擊力 +1',
    desc: '一心二用同時出兩招：亮拳後自動檢視全場，切換成最能剋制對手的拳種，並附加攻擊力 +1。',
  },
  {
    id: 'taiji',
    name: '太極拳',
    origin: '武當張三丰',
    category: 'reverse',
    emoji: '🌀',
    color: '#67e8f9',
    priority: 4,
    tier: 1,
    quote: '「以柔克剛，四兩撥千斤！」',
    shortDesc: '若落敗則免扣命，並反彈 1 命給最強贏家',
    desc: '借力打力化勁於無形：若本回合原本落敗，免疫扣命並將 1 點傷害反彈給本回合攻擊力最高的一名贏家。',
  },
  {
    id: 'dugu',
    name: '獨孤九劍',
    origin: '劍魔獨孤求敗',
    category: 'reverse',
    emoji: '🗡️',
    color: '#06b6d4',
    priority: 3,
    tier: 2,
    quote: '「料敵機先，有招皆可破！」',
    shortDesc: '場上有他家真秘笈時破招奪勝；原已勝則 +1 令',
    desc: '無招勝有招：只要本回合有其他玩家翻出真秘笈，立刻看破破綻強制加入勝者行列；若原本就贏則額外 +1 武林令。',
  },
  {
    id: 'zhemei',
    name: '天山折梅手',
    origin: '逍遙派童姥',
    category: 'reverse',
    emoji: '🌸',
    color: '#f472b6',
    priority: 1,
    tier: 3,
    quote: '「化繁為簡，隨手擒拿！」',
    shortDesc: '變招改出剋制執金球人的拳種（攻 +1）',
    desc: '天下武學皆可化入三路掌法：亮拳後自動將自身拳種改為剋制執金球人的招式（若自己即執金球人則改為剋制場上最多人之拳）。',
  },

  // === 🛡️ 護體反制系（6張）===
  {
    id: 'jinzhong',
    name: '金鐘罩',
    origin: '少林護體神功',
    category: 'defense',
    emoji: '🔔',
    color: '#fbbf24',
    priority: 4,
    tier: 1,
    quote: '「金鐘護體，刀槍不入！」',
    shortDesc: '本回合完全免疫一切扣命傷害',
    desc: '渾身真氣凝如金鐘：本回合無論拳敗、暴擊、反彈或生死符，皆完全免疫扣命！',
  },
  {
    id: 'lingbo',
    name: '凌波微步',
    origin: '逍遙派段譽',
    category: 'defense',
    emoji: '💨',
    color: '#34d399',
    priority: 4,
    tier: 1,
    quote: '「羅襪生塵，轉瞬千里！」',
    shortDesc: '免疫本回合傷害，再額外抽 1 張秘笈',
    desc: '腳踏伏羲六十四卦絕頂輕功：完美閃避本回合所有扣命傷害，並趁隙額外抽取 1 張武學秘笈。',
  },
  {
    id: 'shenxing',
    name: '神行百變',
    origin: '鐵劍門韋小寶',
    category: 'defense',
    emoji: '🏃',
    color: '#4ade80',
    priority: 4,
    tier: 3,
    quote: '「好漢不吃眼前虧，溜之大吉！」',
    shortDesc: '脫離勝負免傷，立刻回復 1 條命',
    desc: '打不過就撤的絕世保命輕功：退出本回合傷害與搶令結算（必不扣命），並趁機調息回復 1 條命。',
  },
  {
    id: 'yijin',
    name: '易筋經',
    origin: '少林鎮寺至寶',
    category: 'defense',
    emoji: '✨',
    color: '#10b981',
    priority: 5,
    tier: 2,
    quote: '「洗髓伐毛，脫胎換骨！」',
    shortDesc: '立刻回 1 命；若殘血（1命）再 +1 武林令',
    desc: '佛門無上內功心法：立即回復 1 條命；若發動前處於殘血危機（剩 1 命），更激發潛能額外 +1 武林令。',
  },
  {
    id: 'huagong',
    name: '化功大法',
    origin: '星宿老怪丁春秋',
    category: 'defense',
    emoji: '🧪',
    color: '#a3e635',
    priority: 0,
    tier: 1,
    quote: '「化盡天下內力，通通歸零！」',
    shortDesc: '封印本回合其他所有玩家的秘笈效果',
    desc: '毒掌化散各路高手真氣：最優先發動，使本回合所有其他玩家翻出的秘笈全數失效，強制回歸純拳面決戰！',
  },
  {
    id: 'xixing',
    name: '吸星大法',
    origin: '日月神教任我行',
    category: 'defense',
    emoji: '🕳️',
    color: '#2dd4bf',
    priority: 5,
    tier: 3,
    quote: '「海納百川，諸君內力歸我所用！」',
    shortDesc: '場上只要有對手扣命，你就回 1 命＋抽 1 秘笈',
    desc: '吸取戰場逸散真氣：本回合只要有任何其他玩家失去命數，你便吸收其內力回復 1 條命並補抽 1 張秘笈。',
  },

  // === 🗡️ 暴擊奪令系（6張）===
  {
    id: 'xianglong',
    name: '降龍十八掌',
    origin: '丐幫喬峰',
    category: 'attack',
    emoji: '🐉',
    color: '#fb7185',
    priority: 2,
    tier: 1,
    quote: '「亢龍有悔，掌震江湖！」',
    shortDesc: '攻擊力 +3；勝出時所有敗者額外多扣 1 命',
    desc: '天下第一陽剛外功：自身攻擊力 +3；若本回合勝出，強橫掌勁震傷全場敗者，使其額外多扣 1 條命（共 -2 命）。',
  },
  {
    id: 'liumai',
    name: '六脈神劍',
    origin: '大理段氏',
    category: 'attack',
    emoji: '⚡',
    color: '#f43f5e',
    priority: 5,
    tier: 2,
    quote: '「無形劍氣，六脈齊發！」',
    shortDesc: '勝出時對全場最高分對手隔空再射 1 劍（-1命）',
    desc: '以指代劍隔空連發：若本回合獲勝，除了正常得令，再鎖定全場武林令最高的一名對手隔空重創 -1 命。',
  },
  {
    id: 'anran',
    name: '黯然銷魂掌',
    origin: '神鵰大俠楊過',
    category: 'attack',
    emoji: '💔',
    color: '#e879f9',
    priority: 2,
    tier: 2,
    quote: '「心傷越深，掌力越是驚天動地！」',
    shortDesc: '每少 1 命攻 +2；殘血（1命）勝出直接 +2 令',
    desc: '唯深情悲愴方能催動：目前每缺少 1 條命，本回合攻擊力 +2；若於僅剩 1 命時逆境取勝，直接狂奪 +2 武林令！',
  },
  {
    id: 'dagou',
    name: '打狗棒法',
    origin: '丐幫幫主絕學',
    category: 'attack',
    emoji: '🎋',
    color: '#fb923c',
    priority: 2,
    tier: 1,
    quote: '「絆劈纏戳挑引封轉，令旗拿來！」',
    shortDesc: '攻擊力 +2；勝出時額外再 +1 武林令',
    desc: '丐幫鎮幫八字訣招式精妙：攻擊力 +2；若本回合獲勝，順勢多奪 1 枚武林令（單局共拿 +2 令）。',
  },
  {
    id: 'jiuyang',
    name: '九陽神功',
    origin: '明教教主張無忌',
    category: 'attack',
    emoji: '☀️',
    color: '#facc15',
    priority: 2,
    tier: 3,
    quote: '「他強由他強，清風拂山岡！」',
    shortDesc: '化為純陽（白）且攻 +2，免疫反傷與生死符',
    desc: '至陽護體生生不息：強制將出牌化為「陽（白）」屬性並攻擊力 +2，且本回合完全免疫太極反傷與生死符。',
  },
  {
    id: 'jiuyin',
    name: '九陰白骨爪',
    origin: '桃花島梅超風',
    category: 'attack',
    emoji: '💀',
    color: '#f43f5e',
    priority: 2,
    tier: 3,
    quote: '「五指破顱，秘笈全毀！」',
    shortDesc: '化為極陰（黑）且攻 +2；勝出時撕毀敗者 1 秘笈',
    desc: '至陰狠辣爪法：強制將出牌化為「陰（黑）」屬性並攻擊力 +2；若獲勝，隨機撕毀一名敗者手中 1 張秘笈。',
  },

  // === 🎭 詭計干擾系（6張）===
  {
    id: 'kuihua',
    name: '葵花寶典',
    origin: '東方不敗',
    category: 'trick',
    emoji: '🌺',
    color: '#ec4899',
    priority: 5,
    tier: 1,
    quote: '「欲練神功，必先自宮——天下武功唯快不破！」',
    shortDesc: '自損 1 命，不論勝負強奪 +2 武林令',
    desc: '殘酷換取極速神威：發動即自損 1 條命，但無論本回合拳面輸贏，硬是靠極速強搶 +2 枚武林令！',
  },
  {
    id: 'beiming',
    name: '北冥神功',
    origin: '逍遙派虛竹',
    category: 'trick',
    emoji: '🌊',
    color: '#a855f7',
    priority: 5,
    tier: 1,
    quote: '「北冥有魚，化敵為己！」',
    shortDesc: '勝出時從最高分對手偷走 1 枚武林令',
    desc: '逆運真氣掠奪功力：若本回合獲勝，直接從全場武林令最高的一名對手身上偷走 1 枚武林令（無可偷則自己 +1 令並抽 1 牌）。',
  },
  {
    id: 'bihai',
    name: '碧海潮生曲',
    origin: '東邪黃藥師',
    category: 'trick',
    emoji: '🪈',
    color: '#c084fc',
    priority: 2,
    tier: 2,
    quote: '「玉簫一響，眾人內力盡散！」',
    shortDesc: '讓全場其他玩家本回合攻擊力歸零（變 0）',
    desc: '桃花島內功音律奇術：笛聲惑亂敵人心神，使本回合所有其他玩家的拳牌攻擊力強制歸零，唯獨你保留完整戰力。',
  },
  {
    id: 'shengsifu',
    name: '生死符',
    origin: '靈鷲宮天山童姥',
    category: 'trick',
    emoji: '❄️',
    color: '#60a5fa',
    priority: 5,
    tier: 2,
    quote: '「寒冰入體，求生不得！」',
    shortDesc: '暗算本回合攻擊力最強對手，強制 -1 命',
    desc: '薄冰暗器化水入脈：不論勝負，直接對本回合攻擊力最高的一名對手種下生死符使其強制扣 1 條命（金鐘罩／凌波微步／九陽可擋）。',
  },
  {
    id: 'hamagong',
    name: '蛤蟆功',
    origin: '西毒歐陽鋒・青蛙本命',
    category: 'trick',
    emoji: '🐸',
    color: '#84cc16',
    priority: 2,
    tier: 1,
    quote: '「呱——！！蓄力蹲伏，一掌轟天！」',
    shortDesc: '青蛙本命神功！自身攻 ×2；任執金球人勝再 +1 令',
    desc: '《青蛙武林野球拳》招牌絕學！自身拳牌攻擊力直接翻倍（×2）；若你正是本回合「執金球人」且獲勝，再額外 +1 武林令！',
  },
  {
    id: 'yiyangzhi',
    name: '一陽指',
    origin: '南帝一燈大師',
    category: 'trick',
    emoji: '☝️',
    color: '#fbbf24',
    priority: 5,
    tier: 3,
    quote: '「點穴定身，止戈為武！」',
    shortDesc: '未勝時點穴讓贏家無法得令；勝出則額外回 1 命',
    desc: '大理段氏正宗指法：若你本回合未獲勝，隔空點穴讓其他贏家無法拿到回合武林令；若你獲勝則同時回復 1 條命！',
  },
];

export const MANUAL_MAP = Object.fromEntries(MANUALS.map((m) => [m.id, m]));

export const FEINT_CARD = {
  id: 'FEINT',
  name: '虛招・空城計',
  origin: '心理博弈',
  category: 'feint',
  emoji: '🎭',
  color: '#94a3b8',
  shortDesc: '不耗真秘笈；單靠拳法勝出可抽 1 秘笈＋額外 +1 令！',
  desc: '虛張聲勢蓋下空牌！對手完全看不出你有沒有藏大招。若單靠拳法照樣拿下勝利，觸發【空城計大成】：額外 +1 武林令並補抽 1 張秘笈！',
};

// 依據玩家指定的秘笈數量（0..24），自動挑出最平衡的預設秘笈 IDs（依 tier 1 -> 2 -> 3 交錯四大系）
export function getDefaultEnabledManualIds(count = 16) {
  const n = Math.max(0, Math.min(MANUALS.length, Math.round(count)));
  const sorted = [...MANUALS].sort((a, b) => a.tier - b.tier);
  return sorted.slice(0, n).map((m) => m.id);
}

// 建立一組完整的拳牌牌庫（54 張陰陽拳牌 + 6 張蛙皇鬼牌 = 60 張）
export function createFistDeck() {
  const deck = [];
  let seq = 1;
  const powerDist = [1, 2, 2, 3, 3, 3, 4, 4, 5]; // 9張/每拳每陰陽 -> 3*2*9 = 54
  for (const suit of ['scissors', 'rock', 'paper']) {
    for (const polarity of ['yang', 'yin']) {
      for (const power of powerDist) {
        deck.push({
          uid: `f_${seq++}`,
          suit,
          polarity,
          power,
          isJoker: false,
        });
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    deck.push({
      uid: `f_joker_${i + 1}`,
      suit: 'joker',
      polarity: i % 2 === 0 ? 'yang' : 'yin',
      power: 4,
      isJoker: true,
    });
  }
  return deck;
}

// 依勾選的秘笈池建立秘笈牌庫（每種秘笈放 2 份，確保 2~6 人抽牌充裕）
export function createManualDeck(enabledManualIds) {
  const ids = (enabledManualIds && enabledManualIds.length > 0)
    ? enabledManualIds.filter((id) => MANUAL_MAP[id])
    : [];
  const deck = [];
  let seq = 1;
  for (const id of ids) {
    for (let copy = 0; copy < 2; copy++) {
      deck.push({
        uid: `m_${id}_${seq++}`,
        manualId: id,
      });
    }
  }
  return deck;
}

export const AI_PERSONALITIES = [
  { id: 'bold', name: '莽夫暴龍蛙', emoji: '🔥', desc: '熱愛高攻與暴擊秘笈' },
  { id: 'schemer', name: '陰險軍師蛙', emoji: '🦊', desc: '擅長虛招騙招與反轉局勢' },
  { id: 'balanced', name: '禪定大師蛙', emoji: '🧘', desc: '穩紮穩打兼顧護體與奪令' },
];

export const DEFAULT_CONFIG = {
  gameMode: 'wulin', // 'wulin' (完整猜心武林) | 'beginner' (初入江湖快打)
  manualCount: 16,   // 0..24 秘笈規模
  enabledManualIds: getDefaultEnabledManualIds(16),
  maxHp: 3,          // 每人初始命數 3..5
  targetTokens: 5,   // 目標武林令 4..10
  koRule: 'respawn', // 'respawn' (選A：破功奪令原地復活) | 'eliminate' (經典淘汰)
  turnSeconds: 30,   // 線上回合思考秒數
};
