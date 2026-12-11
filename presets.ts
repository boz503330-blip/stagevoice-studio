import type { EventScript, HostingStyle, NotebookData, WordInfo } from '@/types/stagevoice';

export const STYLE_LABELS: Record<HostingStyle, string> = {
  summit: '商务峰会 · 沉稳专业',
  gala: '颁奖晚宴 · 大气热情',
  casual: '轻松互动 · 幽默自然',
};

export const INITIAL_SCRIPTS: EventScript[] = [
  {
    id: 'evt-tech-summit',
    title: '2026 全球 AI 创新峰会',
    segment: '开场白',
    style: 'summit',
    zhInput:
      '各位来宾、各位创新者，大家上午好！欢迎来到2026全球人工智能创新峰会。今天，我们不仅是在探讨技术的未来，更是共同见证一个全新时代的开启。在正式进入主题演讲之前，请大家把最热烈的掌声送给每一位在场的同行者。',
    updatedAt: 1765400000000,
    sentences: [
      {
        zh: '各位来宾、各位创新者，大家上午好！欢迎来到2026全球人工智能创新峰会。',
        en: 'Good morning, ladies and gentlemen, innovators, and builders! Welcome to the 2026 Global AI Innovation Summit.',
        annotated:
          'Good morning, / ladies and gentlemen, / *innovators*, and *builders*! // Welcome to the 2026 Global AI Innovation *Summit*.',
        cue: '眼神扫视全场 · 语调饱满上扬',
        tip: '美式科技峰会常用 "innovators and builders" 拉近与听众的共鸣，比直译 "dear guests" 更有硅谷现场感。',
      },
      {
        zh: '今天，我们不仅是在探讨技术的未来，更是共同见证一个全新时代的开启。',
        en: "Today, we're not just talking about the future of technology — we're witnessing the dawn of an entirely new era together.",
        annotated:
          "Today, / we're not just talking about the *future* of technology // — we're witnessing the *dawn* of an entirely new *era* together.",
        cue: '语速放慢 · 破折号前停顿 0.5 秒制造张力',
        tip: '用 "the dawn of an entirely new era"（全新时代的黎明）替代平淡的 "start of a new time"，更具舞台史诗感。',
      },
      {
        zh: '在正式进入主题演讲之前，请大家把最热烈的掌声送给每一位在场的同行者。',
        en: "Before we dive into our keynote sessions, let's give a massive round of applause to everyone in this room making it happen.",
        annotated:
          "Before we *dive* into our keynote sessions, / let's give a *massive* round of applause // to everyone in this room making it *happen*!",
        cue: '双手摊开引导掌声 · 尾音上扬',
        tip: '"dive into" 是美式主持最地道的“正式进入环节”过渡词；"a massive round of applause" 极具调动气氛的能量。',
      },
    ],
  },
  {
    id: 'evt-awards-gala',
    title: '2026 年度荣耀盛典',
    segment: '颁奖揭晓',
    style: 'gala',
    zhInput:
      '女士们先生们，欢迎回到2026年度荣耀盛典的现场！今晚最激动人心的时刻即将到来。过去一年里，正是因为有无数敢于突破的追梦人，才让不可能变成了现实。现在，让我们共同揭晓年度最具突破力团队大奖！',
    updatedAt: 1765390000000,
    sentences: [
      {
        zh: '女士们先生们，欢迎回到2026年度荣耀盛典的现场！今晚最激动人心的时刻即将到来。',
        en: 'Ladies and gentlemen, welcome back to the 2026 Annual Honors Gala! The most thrilling moment of the evening is officially here.',
        annotated:
          'Ladies and gentlemen, / welcome *back* to the 2026 Annual Honors *Gala*! // The most *thrilling* moment of the evening is officially *here*.',
        cue: '聚光灯亮起 · 声音饱满有磁性',
        tip: '"officially here" 比 "is coming soon" 更有“此刻已经降临”的仪式感。',
      },
      {
        zh: '过去一年里，正是因为有无数敢于突破的追梦人，才让不可能变成了现实。',
        en: "Over the past year, it's been the fearless dreamers and boundary-breakers who turned the impossible into our everyday reality.",
        annotated:
          "Over the past year, / it's been the *fearless* dreamers and *boundary-breakers* // who turned the *impossible* into our everyday reality.",
        cue: '深情走心 · 放慢语速',
        tip: '"boundary-breakers"（打破边界的人）地道且富有画面感，非常契合颁奖词基调。',
      },
      {
        zh: '现在，让我们共同揭晓年度最具突破力团队大奖！',
        en: 'And now, without further ado, let us reveal the winner of the Breakthrough Team of the Year Award!',
        annotated:
          'And now, / without further *ado*, // let us *reveal* the winner of the *Breakthrough* Team of the Year Award!',
        cue: '拆开信封手势 · 语调陡然拉高',
        tip: '"without further ado"（话不多说/闲言少叙）是美式颁奖礼和晚宴主持的灵魂过渡语！',
      },
    ],
  },
  {
    id: 'evt-vip-intro',
    title: '重磅嘉宾登台引荐',
    segment: '嘉宾请出',
    style: 'summit',
    zhInput:
      '接下来这位嘉宾不需要太多介绍。他在全球科技领域深耕二十年，带领团队重塑了整个行业的标准。让我们用最热烈的掌声，有请我们的特邀演讲嘉宾，陈明博士登台！',
    updatedAt: 1765380000000,
    sentences: [
      {
        zh: '接下来这位嘉宾不需要太多介绍。',
        en: 'Our next speaker truly needs no introduction.',
        annotated: 'Our next *speaker* / truly needs no *introduction*.',
        cue: '干脆利落 · 留出悬念',
        tip: '"needs no introduction" 是美式演讲介绍大咖的黄金起手式。',
      },
      {
        zh: '他在全球科技领域深耕二十年，带领团队重塑了整个行业的标准。',
        en: 'For two decades at the forefront of global tech, he has led his team in redefining the benchmark for the entire industry.',
        annotated:
          'For two *decades* at the forefront of global tech, // he has led his team in *redefining* the benchmark for the entire *industry*.',
        cue: '语速稳健 · 重读 redefining',
        tip: '用 "at the forefront of" 和 "redefining the benchmark" 精准传达权威感。',
      },
      {
        zh: '让我们用最热烈的掌声，有请我们的特邀演讲嘉宾，陈明博士登台！',
        en: 'Please join me in giving a very warm welcome to our keynote speaker, Dr. Ming Chen!',
        annotated:
          'Please join me in giving a very *warm* welcome // to our keynote speaker, / Dr. Ming *Chen*!',
        cue: '侧身伸手指向嘉宾上台方向 · 姓名清晰洪亮',
        tip: '美式请嘉宾登台最标准的模板："Please join me in giving a warm welcome to..."，念出名字前做 0.3 秒停顿！',
      },
    ],
  },
  {
    id: 'evt-casual-party',
    title: '轻松暖场与破冰互动',
    segment: '暖场互动',
    style: 'casual',
    zhInput:
      '大家晚上好！先问一个小问题，今天是第一次参加我们活动的朋友请举一下手？太棒了！别拘束，今晚没有无聊的PPT，只有好喝的饮品、有趣的人和意想不到的惊喜。祝大家玩得开心！',
    updatedAt: 1765370000000,
    sentences: [
      {
        zh: '大家晚上好！先问一个小问题，今天是第一次参加我们活动的朋友请举一下手？',
        en: 'Good evening, everybody! Quick show of hands — how many of you are joining us for the very first time tonight?',
        annotated:
          'Good evening, everybody! // Quick show of *hands* / — how many of you are joining us for the *very* first time tonight?',
        cue: '自己先举手做示范 · 微笑环顾全场',
        tip: '"Quick show of hands"（快速举手示意一下）是美式主持人破冰互动的必杀技！',
      },
      {
        zh: '太棒了！别拘束，今晚没有无聊的PPT，只有好喝的饮品、有趣的人和意想不到的惊喜。',
        en: 'Love to see it! Make yourselves at home — no boring slide decks tonight, just great drinks, awesome people, and a few surprises up our sleeve.',
        annotated:
          '*Love* to see it! / Make yourselves at *home* // — no boring slide decks tonight, / just great drinks, awesome people, / and a few *surprises* up our sleeve.',
        cue: '语带笑意 · 说到 slide decks 时略微俏皮',
        tip: '美式职场管 PPT 叫 "slide decks"；"up our sleeve"（暗藏惊喜）非常地道生动。',
      },
      {
        zh: '祝大家玩得开心！',
        en: 'So grab a drink, mingle, and have an absolute blast tonight!',
        annotated: 'So grab a *drink*, / *mingle*, // and have an absolute *blast* tonight!',
        cue: '举杯手势 · 轻松收尾',
        tip: '"mingle"（自由社交）和 "have an absolute blast"（玩得尽兴）是地道美式派对高频词。',
      },
    ],
  },
];

export const INITIAL_NOTEBOOK: NotebookData = {
  vocab: [
    {
      word: 'ado',
      ipa: '/əˈduː/',
      zh: '废话、繁文缛节（without further ado 话不多说）',
      stageTip: '美式颁奖礼和晚宴主持的灵魂过渡语，重音在 DOO。',
    },
    {
      word: 'applause',
      ipa: '/əˈplɔːz/',
      zh: '掌声、鼓掌',
      stageTip: '重音在第二音节 a-PLAUSE，说完自然停顿等待掌声。',
    },
  ],
  phrases: [
    {
      en: "Before we dive into our keynote sessions, let's give a massive round of applause to everyone in this room!",
      zh: '在正式进入主题演讲之前，请把最热烈的掌声送给在场每一位！',
      style: '商务峰会 · 沉稳专业',
    },
    {
      en: 'Please join me in giving a very warm welcome to our keynote speaker!',
      zh: '让我们用最热烈的掌声，有请我们的特邀演讲嘉宾登台！',
      style: '嘉宾请出',
    },
  ],
};

export const LOCAL_DICT: Record<string, Omit<WordInfo, 'word'>> = {
  innovators: {
    ipa: '/ˈɪnəveɪtərz/',
    pos: 'n.',
    zh: '创新者、革新者',
    stageTip: '重音在第一音节 IN-no-va-tors，t 在美式发音中轻弹（flap T），听起来接近轻快的 d。',
    collocations: ['global innovators', 'visionary innovators'],
  },
  builders: {
    ipa: '/ˈbɪldərz/',
    pos: 'n.',
    zh: '建设者、实干家（科技圈高频）',
    stageTip: '硅谷科技峰会超爱用 builders 指代真正把想法落地的人，比 workers 高级得多。',
    collocations: ['founders and builders', 'future builders'],
  },
  summit: {
    ipa: '/ˈsʌmɪt/',
    pos: 'n.',
    zh: '峰会、最高级会议',
    stageTip: '双音节重读第一音节 SUM-mit，收尾 t 轻收不重爆破，保持流畅感。',
    collocations: ['Global Innovation Summit', 'annual summit'],
  },
  witnessing: {
    ipa: '/ˈwɪtnəsɪŋ/',
    pos: 'v.',
    zh: '见证、亲眼目睹',
    stageTip: '在舞台上说 witnessing 时稍微放慢，能营造历史感与庄重氛围。',
    collocations: ['witnessing history', 'witnessing the dawn of'],
  },
  dawn: {
    ipa: '/dɔːn/',
    pos: 'n.',
    zh: '开端、黎明、曙光',
    stageTip: '元音 /ɔː/ 口腔打开、音长略拖长，搭配 new era 极具演讲感染力。',
    collocations: ['the dawn of a new era', 'at the dawn of AI'],
  },
  era: {
    ipa: '/ˈɪrə/',
    pos: 'n.',
    zh: '时代、纪元',
    stageTip: '美式发音常读作 /ˈɪrə/ 或 /ˈerə/，重音在首音节，舞台上可略作停顿以强调分量。',
    collocations: ['a brand-new era', 'an entirely new era'],
  },
  dive: {
    ipa: '/daɪv/',
    pos: 'v.',
    zh: '（口语/主持）正式切入、深入展开',
    stageTip: '"dive into" 是美式主持衔接环节的万能动词，比 "let us begin" 更自然鲜活。',
    collocations: ['dive into our keynote', 'dive right in'],
  },
  keynote: {
    ipa: '/ˈkiːnoʊt/',
    pos: 'n.',
    zh: '主题演讲、主旨发言',
    stageTip: '重音在 KEY-note，注意 oʊ 双元音饱满圆润。',
    collocations: ['keynote speaker', 'keynote session'],
  },
  massive: {
    ipa: '/ˈmæsɪv/',
    pos: 'adj.',
    zh: '热烈的、巨大的、空前的',
    stageTip: '美式主持人调动掌声时极爱用 massive 替代 big，发音时重读 MASS- 更有能量。',
    collocations: ['a massive round of applause', 'massive impact'],
  },
  applause: {
    ipa: '/əˈplɔːz/',
    pos: 'n.',
    zh: '掌声、鼓掌',
    stageTip: '重音在第二音节 a-PLAUSE，元音饱满拉长，尾音 /z/ 浊化，说完自然停顿等掌声。',
    collocations: ['a round of applause', 'a warm round of applause'],
  },
  thrilling: {
    ipa: '/ˈθrɪlɪŋ/',
    pos: 'adj.',
    zh: '激动人心的、扣人心弦的',
    stageTip: '注意咬舌音 /θ/，语调微微上扬制造悬念感。',
    collocations: ['the most thrilling moment', 'a thrilling evening'],
  },
  gala: {
    ipa: '/ˈɡeɪlə/',
    pos: 'n.',
    zh: '盛典、大型晚宴、庆典',
    stageTip: '美式英语中 /ˈɡeɪlə/（重音 GAY-la）在高端晚宴主持中非常常见且优雅。',
    collocations: ['Annual Honors Gala', 'charity gala'],
  },
  fearless: {
    ipa: '/ˈfɪrləs/',
    pos: 'adj.',
    zh: '无畏的、敢于突破的',
    stageTip: '美式卷舌音 /r/ 清晰，语气坚定有力。',
    collocations: ['fearless dreamers', 'fearless leaders'],
  },
  ado: {
    ipa: '/əˈduː/',
    pos: 'n.',
    zh: '废话、繁文缛节（固定搭配）',
    stageTip: '几乎只出现在 "without further ado"（话不多说）中，重音在 DOO，美式主持必背！',
    collocations: ['without further ado'],
  },
  reveal: {
    ipa: '/rɪˈviːl/',
    pos: 'v.',
    zh: '揭晓、公布',
    stageTip: '第二音节 VEAL 清晰拉长，用于揭晓获奖名单前制造高潮。',
    collocations: ['reveal the winner', 'grand reveal'],
  },
  breakthrough: {
    ipa: '/ˈbreɪkθruː/',
    pos: 'n./adj.',
    zh: '突破性的、重大突破',
    stageTip: '重音在 BREAK-through，注意 th 咬舌清晰。',
    collocations: ['Breakthrough Team of the Year', 'major breakthrough'],
  },
  redefining: {
    ipa: '/ˌriːdɪˈfaɪnɪŋ/',
    pos: 'v.',
    zh: '重新定义、重塑',
    stageTip: '重音在 FINE，用于介绍行业领袖成就时非常有分量。',
    collocations: ['redefining the benchmark', 'redefining the future'],
  },
  benchmark: {
    ipa: '/ˈbentʃmɑːrk/',
    pos: 'n.',
    zh: '行业标杆、基准',
    stageTip: '商务与科技峰会高频词，重音在 BENCH-mark。',
    collocations: ['set a new benchmark', 'industry benchmark'],
  },
  mingle: {
    ipa: '/ˈmɪŋɡəl/',
    pos: 'v.',
    zh: '自由交谈、穿梭社交',
    stageTip: '美式酒会、派对主持最高频的互动动词，鼓励大家走动认识新朋友。',
    collocations: ['mix and mingle', 'grab a drink and mingle'],
  },
  blast: {
    ipa: '/blæst/',
    pos: 'n.',
    zh: '（口语）极愉快的时光、玩得超尽兴',
    stageTip: '美式元音 /æ/ 扁平打开，"have an absolute blast" 比 "have fun" 热情得多。',
    collocations: ['have an absolute blast', 'having a blast tonight'],
  },
  sleeve: {
    ipa: '/sliːv/',
    pos: 'n.',
    zh: '袖子（引申：暗藏的惊喜/绝招）',
    stageTip: '"surprises up our sleeve" 源自魔术师从袖子里变出东西，用于预告活动彩蛋极佳。',
    collocations: ['a few surprises up our sleeve'],
  },
  introduction: {
    ipa: '/ˌɪntrəˈdʌkʃən/',
    pos: 'n.',
    zh: '介绍、引荐',
    stageTip: '重音在 DUC，"needs no introduction" 是请出大咖的经典铺垫。',
    collocations: ['needs no introduction', 'brief introduction'],
  },
};
