/* ==========================================================================
   1. Web Audio API 音效與爵士八音盒引擎
   ========================================================================== */
const AudioEngine = {
  ctx: null,
  isPlaying: false,
  bgmTimer: null,
  step: 0,

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) this.ctx = new AudioContext();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  toggle() {
    this.init();
    this.isPlaying ? this.stopBGM() : this.startBGM();
  },

  startBGM() {
    this.init();
    if (this.isPlaying || !this.ctx) return;
    this.isPlaying = true;
    const icon = document.getElementById('bgm-icon');
    if (icon) icon.textContent = '🎷';

    const bassLine = [
      130.81, 164.81, 196.00, 220.00,
      146.83, 174.61, 220.00, 246.94,
      196.00, 246.94, 293.66, 329.63,
      130.81, 196.00, 164.81, 146.83
    ];

    this.bgmTimer = setInterval(() => {
      if (!this.isPlaying || !this.ctx) return;
      const now = this.ctx.currentTime;
      const idx = this.step % bassLine.length;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bassLine[idx], now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
      this.step++;
    }, 420);
  },

  stopBGM() {
    this.isPlaying = false;
    clearInterval(this.bgmTimer);
    const icon = document.getElementById('bgm-icon');
    if (icon) icon.textContent = '🔇';
  },

  playSFX(type) {
    if (!this.isPlaying || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    if (type === 'coin') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, now);
      osc.frequency.setValueAtTime(1318.51, now + 0.07);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.06);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    }
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }
};

function toggleAudio() { AudioEngine.toggle(); }
function startGameWithAudio() {
  closeModal('tutorial-modal');
  AudioEngine.startBGM();
}

/* ==========================================================================
   2. 遊戲狀態與資料
   ========================================================================== */
const GameState = {
  money: 130,
  rep: 80,
  brush: 10,
  maxBrush: 10,
  canvas: 3,
  rankLevel: 1,
  gallerySlots: [
    { id: 0, title: '自然藤蔓習作', style: '工藝美術運動', income: 18, color: '#527A70' },
    { id: 1, title: null, style: null, income: 0, color: null },
    { id: 2, title: null, style: null, income: 0, color: null }
  ]
};

const RANK_NAMES = [
  '階級 I・破舊小巷畫攤',
  '階級 II・霧都轉角畫室',
  '階級 III・黃銅沙龍藝廊',
  '階級 IV・皇家蒸氣美術館'
];

const ALL_DESIGNERS = [
  { id: 'morris', name: '威廉·莫里斯', era: '工藝美術運動', eraYear: '1880s 英國', tags: ['自然花卉', '復古手作'], accentHex: '#527A70', unlocked: true, quote: '「拒絕粗製濫造的蒸氣量產，讓自然藤蔓重回工藝靈魂！」', historyFact: '提倡回歸中世紀手工藝精神與自然植物紋樣，反對粗劣的機器製品。' },
  { id: 'mucha', name: '阿爾豐斯·慕夏', era: '新藝術運動', eraYear: '1890s 法國', tags: ['優雅曲線', '浪漫光環'], accentHex: '#B38B4D', unlocked: true, quote: '「以黃銅齒輪光環與流動花蔓，為日常注入永恆的詩意。」', historyFact: '善用流暢優美的植物藤蔓曲線、溫潤色調與拜占庭式光環構圖。' },
  { id: 'gropius', name: '華特·格羅佩斯', era: '包豪斯學派', eraYear: '1919 德國', tags: ['幾何機能', '現代主義'], accentHex: '#5A7285', unlocked: true, quote: '「形式追隨機能！精密齒輪與幾何秩序才是工業美學的解答。」', historyFact: '創立包豪斯（Bauhaus），奠定現代建築與產品設計的幾何簡潔與機能主義。' },
  { id: 'warhol', name: '安迪·沃荷', era: '普普藝術', eraYear: '1960s 美國', tags: ['高彩撞色', '大眾文化'], accentHex: '#A65341', unlocked: true, quote: '「轉動印刷滾筒吧！每個人都能在海報上成名十五分鐘！」', historyFact: '以絹印版畫、大膽撞色與康寶濃湯罐頭等大眾符號打破藝術與商業的界線。' },
  { id: 'dali', name: '薩爾瓦多·達利', era: '超現實主義', eraYear: '1930s 西班牙', tags: ['夢境幻想', '時間扭曲'], accentHex: '#7A5C7E', unlocked: false, price: 85, quote: '「齒輪懷錶正在融化！這不是故障，而是潛意識的傑作。」', historyFact: '將夢境與潛意識具象化，《記憶的永恆》中軟化的懷錶是經典符號。' },
  { id: 'brunel', name: '伊桑巴德·布魯內爾', era: '工業革命', eraYear: '1830s 英國', tags: ['蒸汽機械', '鑄鐵結構'], accentHex: '#5C4934', unlocked: false, price: 90, quote: '「讓巨大的蒸氣汽缸與鐵橋跨越這個時代！」', historyFact: '英國維多利亞時代最偉大的工程師，以宏偉的鐵路橋樑、蒸氣輪船與鑄鐵建築聞名。' },
  { id: 'bernini', name: '濟安·貝尼尼', era: '巴洛克', eraYear: '1620s 義大利', tags: ['強烈光影', '動態宏偉'], accentHex: '#6E4E42', unlocked: false, price: 95, quote: '「凝固戲劇性的張力，讓石雕與光影在空間中舞動！」', historyFact: '巴洛克藝術代表大師，擅長戲劇化光影、動態曲線與宏偉壯麗的雕塑及建築空間。' }
];

const ALL_STYLE_CARDS = [
  { id: 'bold_outlines', name: '粗線條輪廓', tags: ['粗線條', '強烈張力'], accentHex: '#B38B4D', unlocked: true, desc: '強化銅版畫外輪廓粗線條，大幅提升視覺張力。' },
  { id: 'high_chroma', name: '高彩度撞色', tags: ['高彩撞色', '鮮明活潑'], accentHex: '#A65341', unlocked: true, desc: '注入互補礦物顏料對比，營造普普版畫般躍動感。' },
  { id: 'flowing_curves', name: '流動曲線設計', tags: ['優雅曲線', '植物韻律'], accentHex: '#527A70', unlocked: true, desc: '以新藝術派有機藤蔓長曲線串聯畫面韻律。' },
  { id: 'geometric_grid', name: '理性幾何網格', tags: ['幾何機能', '理性結構'], accentHex: '#5A7285', unlocked: true, desc: '以黃金比例製圖網格與基礎幾何形塊重構秩序。' },
  { id: 'industrial_rev', name: '工業革命', tags: ['蒸汽機械', '鑄鐵結構'], accentHex: '#5C4934', unlocked: false, desc: '注入蒸汽齒輪、鉚釘與鑄鐵結構的厚重工業機械美學。' },
  { id: 'surreal_collage', name: '超現實拼貼重組', tags: ['夢境幻想', '時間扭曲'], accentHex: '#7A5C7E', unlocked: false, desc: '打破透視法則，將齒輪、懷錶與奇幻意象重組。' },
  { id: 'baroque', name: '巴洛克風格', tags: ['強烈光影', '動態宏偉'], accentHex: '#6E4E42', unlocked: false, desc: '運用劇烈的明暗對比與斜線動態構圖，營造戲劇性的皇家宏偉感。' }
];

const MUSEUM_EXHIBITS = [
  { title: '維多利亞花卉壁畫', era: '工藝美術運動', year: '1884', color: '#527A70', unlockType: 'designer', unlockId: 'morris', desc: '強調誠實工藝與自然植物紋樣，反對粗製濫造的機器大量生產。' },
  { title: '四季黃銅海報', era: '新藝術運動', year: '1896', color: '#B38B4D', unlockType: 'designer', unlockId: 'mucha', desc: '以柔美有機的曲線、花卉與金色光環描繪現代女性與詩意自然。' },
  { title: '包豪斯構成圖表', era: '包豪斯學派', year: '1923', color: '#5A7285', unlockType: 'designer', unlockId: 'gropius', desc: '透過紅黃藍三原色與圓、方、三角，探索「形式追隨機能」的理性秩序。' },
  { title: '康寶罐頭絹印', era: '普普藝術', year: '1962', color: '#A65341', unlockType: 'designer', unlockId: 'warhol', desc: '將日常消費商品放大為高彩度藝術符號，擁抱大眾文化與複製美學。' },
  { title: '融化的齒輪懷錶', era: '超現實主義', year: '1931', color: '#7A5C7E', unlockType: 'style', unlockId: 'surreal_collage', desc: '打破現實邏輯與線性時間，呈現潛意識與夢境中的奇異意象。點擊研習可解鎖「超現實拼貼重組」與大師「達利」！' },
  { title: '水晶宮鑄鐵藍圖', era: '工業革命', year: '1851', color: '#5C4934', unlockType: 'style', unlockId: 'industrial_rev', desc: '蒸氣動力、鋼鐵桁架與鉚釘結構，象徵工業時代的技術飛躍。點擊研習可解鎖「工業革命」與大師「布魯內爾」！' },
  { title: '聖彼得廣場光影', era: '巴洛克風格', year: '1656', color: '#6E4E42', unlockType: 'style', unlockId: 'baroque', desc: '以戲劇性的明暗法、動態斜線與華麗雕飾營造莊嚴宏偉的空間感。點擊研習可解鎖「巴洛克風格」與大師「貝尼尼」！' }
];

// 學習新風格時同步解鎖的對應設計師／藝術家
const STYLE_TO_DESIGNER = {
  surreal_collage: 'dali',
  industrial_rev: 'brunel',
  baroque: 'bernini'
};

// 學習特定新風格後，才會加入街頭隨機抽取池的專屬顧客
const UNLOCKABLE_CUSTOMERS = {
  industrial_rev: {
    name: '查爾斯爵士', job: '皇家鐵道投資人', mood: '豪爽', color: '#5C4934',
    targetEra: '工業革命',
    targetTags: ['蒸汽機械', '鑄鐵結構'],
    reward: 95, rep: 9,
    dialogues: [
      {
        line: '「新的蒸氣車站需要展現<span class="clue-hint">鋼鐵桁架與齒輪鉚釘</span>的厚重工業力量！」',
        clue: '偏好：蒸汽機械、鑄鐵結構',
        options: [
          { text: '「交給布魯內爾風格的工業革命建築美學吧！」', ok: true },
          { text: '「改用輕盈的粉彩花卉裝飾如何？」', ok: false }
        ]
      },
      {
        line: '「色彩上我希望是<span class="clue-hint">深古銅與煙燻鑄鐵</span>的沉穩感。」',
        clue: '色系：深古銅、鑄鐵灰',
        options: [
          { text: '「沒問題！我將以黃銅與鑄鐵色澤展現鋼鐵氣勢。」', ok: true },
          { text: '「全部改成螢光撞色海報吧。」', ok: false }
        ]
      },
      {
        line: '「整張設計要讓人感受到<span class="clue-hint">蒸氣時代的技術突破與野心</span>。」',
        clue: '氛圍：技術變革、宏偉機械',
        options: [
          { text: '「這正是工業革命最令人熱血的地方！」', ok: true },
          { text: '「那做成極簡全白的說明書吧。」', ok: false }
        ]
      }
    ]
  },
  surreal_collage: {
    name: '夢遊者馬克西姆', job: '午夜馬戲團團長', mood: '神祕', color: '#7A5C7E',
    targetEra: '超現實主義',
    targetTags: ['夢境幻想', '時間扭曲'],
    reward: 100, rep: 10,
    dialogues: [
      {
        line: '「我要一張像<span class="clue-hint">夢境一樣打破物理與時間法則</span>的馬戲團海報！」',
        clue: '偏好：夢境幻想、時間扭曲',
        options: [
          { text: '「用超現實拼貼把漂浮的懷錶與齒輪重組！」', ok: true },
          { text: '「嚴格遵守理性幾何網格來排版。」', ok: false }
        ]
      },
      {
        line: '「我希望觀眾看了會覺得<span class="clue-hint">奇幻、怪誕卻又著迷</span>。」',
        clue: '氛圍：奇幻怪誕、潛意識',
        options: [
          { text: '「打破透視法則，讓潛意識躍然紙上！」', ok: true },
          { text: '「畫成規規矩矩的植物學標本圖。」', ok: false }
        ]
      },
      {
        line: '「別忘了加上一點<span class="clue-hint">蒸氣紫霧與融化的鐘錶</span>元素。」',
        clue: '細節：紫霧、融化懷錶',
        options: [
          { text: '「馬上為您調配夢境般的紫銅色調！」', ok: true },
          { text: '「我只打算用黑白直線條。」', ok: false }
        ]
      }
    ]
  },
  baroque: {
    name: '羅倫佐樞機主教', job: '大教堂藝術贊助人', mood: '莊嚴', color: '#6E4E42',
    targetEra: '巴洛克風格',
    targetTags: ['奢華張揚', '明顯光影對比', '強烈光影', '動態宏偉'],
    reward: 105, rep: 10,
    dialogues: [
      {
        line: '「大教堂的慶典掛畫需要<span class="clue-hint">奢華張揚的氣勢</span>，並帶有<span class="clue-hint">明顯的光影對比</span>與動態張力！」',
        clue: '偏好：奢華張揚、明顯光影對比',
        options: [
          { text: '「明白！用戲劇性的斜線動態與強烈明暗對比來呈現！」', ok: true },
          { text: '「改成安靜平淡的網格表格吧。」', ok: false }
        ]
      },
      {
        line: '「我希望觀眾抬頭時能感受到<span class="clue-hint">震撼人心的神聖、宏偉與繁複雕飾</span>。」',
        clue: '氛圍：宏偉華麗、戲劇張力',
        options: [
          { text: '「強化聚光燈般的焦點，讓空間充滿動態與華麗感！」', ok: true },
          { text: '「把背景全部留白什麼都不畫。」', ok: false }
        ]
      },
      {
        line: '「別忘了以<span class="clue-hint">深褐暗影襯托璀璨金銅</span>，讓奢華感躍然紙上。」',
        clue: '色系：深褐暗影、金銅光輝',
        options: [
          { text: '「收到，我將以極致的明暗對比刻畫金銅光輝！」', ok: true },
          { text: '「全部用粉紅與亮黃撞色如何？」', ok: false }
        ]
      }
    ]
  }
};

// 基礎街頭行人池（學習新風格後會自動加入 UNLOCKABLE_CUSTOMERS 中的專屬顧客）
const STREET_POOL = [
  {
    name: '奧利弗紳士', job: '鐘錶行老闆', mood: '期待', color: '#527A70',
    targetEra: '工藝美術運動',
    targetTags: ['自然花卉', '復古手作'],
    reward: 65, rep: 6,
    dialogues: [
      {
        line: '「我受夠冰冷粗糙的機器量產貨了，我想找回<span class="clue-hint">手作溫度與自然植物藤蔓</span>！」',
        clue: '偏好：手作工藝、自然花卉',
        options: [
          { text: '「莫里斯的工藝美術運動正是您的首選！」', ok: true },
          { text: '「來點高彩度普普撞色海報如何？」', ok: false }
        ]
      },
      {
        line: '「店裡的櫥窗需要<span class="clue-hint">溫潤的復古紋樣</span>來襯托黃銅懷錶。」',
        clue: '氛圍：復古紋樣、溫潤手作',
        options: [
          { text: '「我將以細膩植物曲線雕琢出古典質感。」', ok: true },
          { text: '「用冰冷的工業幾何網格排版吧。」', ok: false }
        ]
      },
      {
        line: '「希望作品像中世紀職人一樣<span class="clue-hint">誠實且充滿生命力</span>。」',
        clue: '核心：誠實工藝、自然生命力',
        options: [
          { text: '「沒問題！每一筆都會注入職人靈魂。」', ok: true },
          { text: '「直接影印大量罐頭圖案最省事！」', ok: false }
        ]
      }
    ]
  },
  {
    name: '克拉拉小姐', job: '皇家植物園畫師', mood: '浪漫', color: '#B38B4D',
    targetEra: '新藝術運動',
    targetTags: ['優雅曲線', '浪漫光環'],
    reward: 70, rep: 7,
    dialogues: [
      {
        line: '「我想替春季花展設計一張充滿<span class="clue-hint">流動曲線與金色光環</span>的海報。」',
        clue: '偏好：流動曲線、浪漫光環',
        options: [
          { text: '「慕夏風格的新藝術海報最能襯托這份詩意！」', ok: true },
          { text: '「全部改成直線條的方格表格吧。」', ok: false }
        ]
      },
      {
        line: '「人物周圍如果能有<span class="clue-hint">柔美花蔓與拜占庭式裝飾</span>就太好了。」',
        clue: '細節：花蔓裝飾、柔美優雅',
        options: [
          { text: '「交給我！用黃銅光環與有機曲線串聯畫面。」', ok: true },
          { text: '「把背景全部留白什麼都不畫。」', ok: false }
        ]
      },
      {
        line: '「整體色調希望能呈現<span class="clue-hint">溫潤典雅的羊皮紙金</span>。」',
        clue: '色系：溫潤典雅、黃銅金',
        options: [
          { text: '「這正是新藝術運動最經典的魅力！」', ok: true },
          { text: '「改成高對比螢光霓虹色吧。」', ok: false }
        ]
      }
    ]
  },
  {
    name: '亞瑟工程師', job: '蒸氣鐵道總監', mood: '務實', color: '#5A7285',
    targetEra: '包豪斯學派',
    targetTags: ['幾何機能', '現代主義'],
    reward: 75, rep: 7,
    dialogues: [
      {
        line: '「車站時刻表需要<span class="clue-hint">絕對理性與清晰的幾何秩序</span>，別搞多餘花邊！」',
        clue: '偏好：幾何機能、理性秩序',
        options: [
          { text: '「形式追隨機能！包豪斯網格最適合您。」', ok: true },
          { text: '「多加幾朵玫瑰藤蔓會更漂亮。」', ok: false }
        ]
      },
      {
        line: '「我希望乘客一眼就能看出資訊，<span class="clue-hint">簡潔就是最高效率</span>。」',
        clue: '核心：簡潔高效、現代主義',
        options: [
          { text: '「以基礎幾何形塊與理性排版重構視覺！」', ok: true },
          { text: '「加上融化的懷錶營造夢境感吧。」', ok: false }
        ]
      },
      {
        line: '「色彩上偏好<span class="clue-hint">沉穩克制的工業藍與深古銅</span>。」',
        clue: '色系：石板藍、克制理性',
        options: [
          { text: '「收到！馬上為您繪製精密的現代主義圖表。」', ok: true },
          { text: '「改用大面積粉紅與高彩撞色如何？」', ok: false }
        ]
      }
    ]
  },
  {
    name: '艾薇編輯', job: '霧都潮流週報', mood: '活潑', color: '#A65341',
    targetEra: '普普藝術',
    targetTags: ['高彩撞色', '大眾文化'],
    reward: 80, rep: 8,
    dialogues: [
      {
        line: '「這一期的週報封面要夠大膽，最好有<span class="clue-hint">強烈的高彩度撞色與漫畫張力</span>！」',
        clue: '偏好：高彩撞色、強烈張力',
        options: [
          { text: '「用普普藝術與粗線條輪廓引爆話題吧！」', ok: true },
          { text: '「保持安靜克制的留白極簡風。」', ok: false }
        ]
      },
      {
        line: '「我希望融入<span class="clue-hint">街頭大眾文化與印刷海報感</span>，年輕人一定愛。」',
        clue: '元素：大眾文化、潮流拼貼',
        options: [
          { text: '「轉動印刷滾筒，讓每個細節都鮮明躍動！」', ok: true },
          { text: '「畫成嚴肅的中世紀宗教壁畫。」', ok: false }
        ]
      },
      {
        line: '「記住，要讓讀者在報攤前<span class="clue-hint">第一眼就被吸引住</span>！」',
        clue: '目標：鮮明活潑、視覺焦點',
        options: [
          { text: '「包在我身上，這就是普普藝術的魔法！」', ok: true },
          { text: '「全部用淡淡的米白與淺灰就好。」', ok: false }
        ]
      }
    ]
  },
  {
    name: '巴納比子爵', job: '自稱靈感評論家', mood: '挑剔', color: '#8C3B32',
    isTroublemaker: true,
    targetEra: '混沌拼貼（奧客）',
    targetTags: ['五彩斑斕的黑', '奢華的極簡', '會動的靜物'],
    reward: 0, rep: 0,
    dialogues: [
      {
        line: '「我要一張<span class="clue-hint">極簡留白但每個角落都要塞滿黃銅雕花</span>的海報，聽懂了嗎？」',
        clue: '邏輯混亂：極簡 × 塞滿雕花',
        options: [
          { text: '「這……聽起來完全矛盾啊！」', ok: false },
          { text: '「我盡量幫您保留……一半空一半滿？」', ok: false }
        ]
      },
      {
        line: '「顏色嘛，一定要那種<span class="clue-hint">五彩斑斕的黑</span>，最好還要帶點<span class="clue-hint">低調的螢光金</span>！」',
        clue: '風格混雜：五彩斑斕的黑',
        options: [
          { text: '「子爵，物理上不太可能畫出五彩斑斕的黑……」', ok: false },
          { text: '「我試著把所有顏色混在一起看看。」', ok: false }
        ]
      },
      {
        line: '「反正你先免費畫一張給我看看，<span class="clue-hint">滿意了我才考慮給你一個讚</span>！」',
        clue: '危險警訊：疑似不付錢的奧客！',
        options: [
          { text: '「這根本是白嫖吧？！」', ok: false },
          { text: '「還是先忍耐畫畫看……」', ok: false }
        ]
      }
    ]
  },
  {
    name: '薇薇安夫人', job: '無端挑剔的貴婦', mood: '暴躁', color: '#6E3B4A',
    isTroublemaker: true,
    targetEra: '前後矛盾（奧客）',
    targetTags: ['溫柔的強烈對比', '復古的未來', '看不見的線條'],
    reward: 0, rep: 0,
    dialogues: [
      {
        line: '「幫我畫出<span class="clue-hint">像巴洛克一樣張揚、但又像極簡一樣完全沒東西</span>的肖像！」',
        clue: '邏輯混亂：張揚華麗 × 完全沒東西',
        options: [
          { text: '「夫人，這兩個風格完全相反耶……」', ok: false },
          { text: '「那我把畫框畫得很華麗，裡面留白？」', ok: false }
        ]
      },
      {
        line: '「我希望線條要<span class="clue-hint">粗獷豪邁到像大砲，但又溫柔到幾乎看不見</span>！」',
        clue: '風格混雜：粗獷 × 看不見',
        options: [
          { text: '「這到底要我怎麼下筆……」', ok: false },
          { text: '「我先隨便撇幾筆看看？」', ok: false }
        ]
      },
      {
        line: '「對了，我的貓昨天心情不好，所以就算你畫到 <span class="clue-hint">100% 我也可能一毛錢都不付</span>喔！」',
        clue: '危險警訊：完成 100% 也會拒付！',
        options: [
          { text: '「既然這樣還來委託什麼？！」', ok: false },
          { text: '「忍氣吞聲接下試試……」', ok: false }
        ]
      }
    ]
  }
];

let currentVisitors = STREET_POOL.slice(0, 3);

/* ==========================================================================
   2.5 蒸氣龐克日系 SVG 角色頭貼與半身立繪產生器
   (以使用者提供之蒸氣工程師角色設計為視覺標準：微捲髮、護目鏡、領巾、紅褐背心、翻領大衣)
   ========================================================================== */

let activeVisitor = null;
let dialogueIndex = 0;

function updateHUD() {
  document.getElementById('hud-money').textContent = `$${GameState.money}`;
  document.getElementById('hud-rep').textContent = `${GameState.rep}/100`;
  document.getElementById('hud-brush').textContent = `${GameState.brush}/${GameState.maxBrush}`;
  document.getElementById('hud-canvas').textContent = `${GameState.canvas}張`;
  document.getElementById('gallery-rank-label').textContent = RANK_NAMES[GameState.rankLevel - 1];
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('hidden');
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add('hidden');
}

function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'steam-panel px-3 py-2 text-xs font-bold';
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 2600);
}

function switchTab(tab) {
  document.querySelectorAll('.nav-tab').forEach(button => button.classList.remove('active'));
  const activeButton = document.getElementById(`tab-${tab}`);
  if (activeButton) activeButton.classList.add('active');
  const renderers = { museum: renderMuseum, studio: renderStudio, gallery: renderGallery, shop: renderShop, backpack: renderBackpack };
  if (renderers[tab]) renderers[tab]();
}

function renderMuseum() {
  document.getElementById('main-view').innerHTML = `<section>
    <div class="flex items-center justify-between mb-3"><h2 class="font-serif-tc font-black text-lg">常設設計史展覽</h2><span class="text-xs">點擊展品研習解鎖</span></div>
    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">${MUSEUM_EXHIBITS.map((item, index) => `
      <button onclick="openExhibit(${index})" class="tech-card text-left p-4">
        <div class="h-24 mb-3 flex items-center justify-center border-2 border-[#3D3124] text-2xl font-mono-brass" style="background:${item.color}22">${item.year}</div>
        <h3 class="font-serif-tc font-black">${item.title}</h3><p class="text-xs mt-1">${item.era}</p>
      </button>`).join('')}</div></section>`;
}

function openExhibit(index) {
  const exhibit = MUSEUM_EXHIBITS[index];
  const content = document.getElementById('card-detail-content');
  content.innerHTML = `<h2 class="font-serif-tc font-black text-lg">${exhibit.title}</h2><p class="text-xs my-2">${exhibit.era}・${exhibit.year}</p>
    <p class="text-sm leading-relaxed mb-4">${exhibit.desc}</p>${exhibit.unlockType === 'style' ? '<button id="study-exhibit" class="steam-btn btn-brass px-3 py-2 text-xs font-bold">研習展品並解鎖</button>' : ''}`;
  openModal('card-detail-modal');
  const button = document.getElementById('study-exhibit');
  if (button) button.onclick = () => unlockExhibit(exhibit);
}

function unlockExhibit(exhibit) {
  if (exhibit.unlockType !== 'style') return;
  const style = ALL_STYLE_CARDS.find(card => card.id === exhibit.unlockId);
  if (style && !style.unlocked) {
    style.unlocked = true;
    const designer = ALL_DESIGNERS.find(item => item.id === STYLE_TO_DESIGNER[exhibit.unlockId]);
    if (designer) designer.unlocked = true;
    showToast(`已解鎖「${style.name}」與大師作品`);
  } else {
    showToast('已研習過此展品');
  }
  closeModal('card-detail-modal');
}

function availableCustomers() {
  const customers = STREET_POOL.slice();
  Object.entries(UNLOCKABLE_CUSTOMERS).forEach(([styleId, customer]) => {
    const style = ALL_STYLE_CARDS.find(item => item.id === styleId);
    if (style && style.unlocked) customers.push(customer);
  });
  return customers;
}

function renderStudio() {
  const pool = availableCustomers();
  if (!activeVisitor) activeVisitor = pool[0];
  document.getElementById('main-view').innerHTML = `<section><h2 class="font-serif-tc font-black text-lg mb-3">街頭招攬</h2>
    <div class="grid grid-cols-1 lg:grid-cols-[250px_1fr] gap-3">
      <div class="steam-panel p-3">${pool.map((visitor, index) => `<button onclick="selectVisitor(${index})" class="w-full text-left px-3 py-2 mb-2 border border-[#3D3124] rounded-md ${activeVisitor === visitor ? 'bg-[#D6C9B0]' : 'bg-[#E8DEC9]'}"><strong class="text-sm">${visitor.name}</strong><div class="text-xs">${visitor.job}</div></button>`).join('')}</div>
      <div id="dialogue-panel" class="steam-panel p-4"></div>
    </div></section>`;
  renderDialogue();
}

function selectVisitor(index) {
  activeVisitor = availableCustomers()[index];
  dialogueIndex = 0;
  renderStudio();
}

function renderDialogue() {
  const panel = document.getElementById('dialogue-panel');
  if (!panel || !activeVisitor) return;
  const dialogue = activeVisitor.dialogues[dialogueIndex];
  panel.innerHTML = `<h3 class="font-serif-tc font-black">${activeVisitor.name}</h3><p class="text-xs mb-3">${activeVisitor.job}・${activeVisitor.mood}</p>
    <p class="text-sm leading-relaxed mb-2">${dialogue.line}</p><p class="text-xs text-[#A65341] mb-3">${dialogue.clue}</p>
    <div class="grid gap-2">${dialogue.options.map((option, index) => `<button onclick="answerDialogue(${index})" class="steam-btn btn-parchment px-3 py-2 text-xs text-left">${option.text}</button>`).join('')}</div>`;
}

function answerDialogue(optionIndex) {
  if (!activeVisitor) return;
  const dialogue = activeVisitor.dialogues[dialogueIndex];
  if (!dialogue.options[optionIndex].ok) return showToast('說服失敗，請重新聆聽線索');
  if (dialogueIndex < activeVisitor.dialogues.length - 1) {
    dialogueIndex++;
    renderDialogue();
  } else {
    GameState.money += activeVisitor.reward;
    GameState.rep = Math.min(100, GameState.rep + activeVisitor.rep);
    showToast(`簽約成功！賞金 $${activeVisitor.reward}，聲望 +${activeVisitor.rep}`);
    activeVisitor = null;
    dialogueIndex = 0;
    updateHUD();
    renderStudio();
  }
}

function renderGallery() {
  document.getElementById('main-view').innerHTML = `<section><h2 class="font-serif-tc font-black text-lg mb-3">畫廊布置</h2><div class="grid grid-cols-1 md:grid-cols-3 gap-3">${GameState.gallerySlots.map((slot, index) => `<div class="steam-panel p-4 min-h-40">${slot.title ? `<h3 class="font-serif-tc font-black">${slot.title}</h3><p class="text-xs mt-1">${slot.style}・收入 ${slot.income}</p><button onclick="collectRent(${index})" class="steam-btn btn-brass px-3 py-2 text-xs mt-4">收取租金</button>` : `<p class="text-sm">空置展位</p><button onclick="hangArtwork(${index})" class="steam-btn btn-verdigris px-3 py-2 text-xs mt-4">懸掛作品</button>`}</div>`).join('')}</div></section>`;
}

function hangArtwork(index) {
  if (GameState.canvas < 1) return showToast('空白畫布不足');
  Object.assign(GameState.gallerySlots[index], { title: '霧都新作', style: '維多利亞蒸氣美學', income: 24, color: '#527A70' });
  GameState.canvas--;
  updateHUD();
  renderGallery();
  showToast('作品已懸掛');
}

function collectRent(index) {
  const slot = GameState.gallerySlots[index];
  const income = slot.income;
  GameState.money += income;
  Object.assign(slot, { title: null, style: null, income: 0, color: null });
  updateHUD();
  renderGallery();
  showToast(`收取租金 $${income}`);
}

function renderShop() {
  document.getElementById('main-view').innerHTML = `<section><h2 class="font-serif-tc font-black text-lg mb-3">齒輪商會</h2><div class="grid grid-cols-1 md:grid-cols-3 gap-3">
    <div class="steam-panel p-4"><h3 class="font-serif-tc font-black">空白畫布</h3><p class="text-xs my-2">補充 1 張畫布</p><button onclick="buyCanvas()" class="steam-btn btn-slate px-3 py-2 text-xs">購買 $20</button></div>
    <div class="steam-panel p-4"><h3 class="font-serif-tc font-black">畫筆保養</h3><p class="text-xs my-2">恢復全部耐久度</p><button onclick="repairBrush()" class="steam-btn btn-brass px-3 py-2 text-xs">保養 $15</button></div>
    <div class="steam-panel p-4"><h3 class="font-serif-tc font-black">畫廊升級</h3><p class="text-xs my-2">提升畫廊階級</p><button onclick="upgradeRank()" class="steam-btn btn-copper px-3 py-2 text-xs">升級 $120</button></div>
  </div></section>`;
}

function buyCanvas() {
  if (GameState.money < 20) return showToast('銀幣不足');
  GameState.money -= 20;
  GameState.canvas++;
  updateHUD();
  showToast('已購買空白畫布');
}

function repairBrush() {
  if (GameState.money < 15) return showToast('銀幣不足');
  GameState.money -= 15;
  GameState.brush = GameState.maxBrush;
  updateHUD();
  showToast('畫筆已保養');
}

function upgradeRank() {
  if (GameState.rankLevel >= RANK_NAMES.length) return showToast('已達最高階級');
  if (GameState.money < 120) return showToast('銀幣不足');
  GameState.money -= 120;
  GameState.rankLevel++;
  updateHUD();
  showToast('畫廊階級提升');
}

function renderBackpack() {
  document.getElementById('main-view').innerHTML = `<section><h2 class="font-serif-tc font-black text-lg mb-3">藏品圖鑑</h2><div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
    ${ALL_DESIGNERS.map(designer => `<button onclick="showDesigner('${designer.id}')" class="acg-card p-4 text-left ${designer.unlocked ? '' : 'opacity-50'}"><h3 class="font-serif-tc font-black">${designer.name}</h3><p class="text-xs">${designer.era}</p></button>`).join('')}
    ${ALL_STYLE_CARDS.map(style => `<button onclick="showStyle('${style.id}')" class="tech-card p-4 text-left ${style.unlocked ? '' : 'opacity-50'}"><h3 class="font-serif-tc font-black">${style.name}</h3><p class="text-xs">${style.desc}</p></button>`).join('')}
  </div></section>`;
}

function showDesigner(id) {
  const designer = ALL_DESIGNERS.find(item => item.id === id);
  if (!designer) return;
  document.getElementById('card-detail-content').innerHTML = `<h2 class="font-serif-tc font-black text-lg">${designer.name}</h2><p class="text-xs my-2">${designer.era}・${designer.eraYear}</p><p class="text-sm mb-3">${designer.historyFact}</p><p class="text-xs">${designer.unlocked ? designer.quote : '尚未解鎖'}</p>`;
  openModal('card-detail-modal');
}

function showStyle(id) {
  const style = ALL_STYLE_CARDS.find(item => item.id === id);
  if (!style) return;
  document.getElementById('card-detail-content').innerHTML = `<h2 class="font-serif-tc font-black text-lg">${style.name}</h2><p class="text-sm my-3">${style.desc}</p><p class="text-xs">${style.unlocked ? '已解鎖' : '尚未解鎖'}</p>`;
  openModal('card-detail-modal');
}

/* ==========================================================================
   3. 蒸氣沙龍介面與互動
   ========================================================================== */
const studioState = {
  phase: 'select',
  visitor: null,
  dialogueStep: 0,
  affection: 0,
  clues: [],
  turn: 1,
  maxTurns: 5,
  progress: 0,
  canvasDataUrl: null,
  paintTool: 'brush',
  paintColor: '#3D3124',
  brushSize: 4,
  canvasOrientation: 'landscape',
  refBookTab: 'designers'
};

function updateHUD() {
  const elements = {
    'hud-money': `$${GameState.money}`,
    'hud-rep': `${GameState.rep}/100`,
    'hud-brush': `${GameState.brush}/${GameState.maxBrush}`,
    'hud-canvas': `${GameState.canvas}張`,
    'gallery-rank-label': RANK_NAMES[Math.min(GameState.rankLevel - 1, RANK_NAMES.length - 1)]
  };
  Object.entries(elements).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  });
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const classes = {
    info: 'bg-[#E0D5BE] border-[#3D3124] text-[#3D3124]',
    success: 'bg-[#527A70] border-[#2D261E] text-[#FAF6EF]',
    warn: 'bg-[#A65341] border-[#2D261E] text-[#FAF6EF]'
  };
  const toast = document.createElement('div');
  toast.className = `px-3 py-2 rounded-lg border-2 text-xs font-bold shadow-lg ${classes[type] || classes.info}`;
  toast.textContent = message;
  container.appendChild(toast);
  window.setTimeout(() => toast.remove(), 2600);
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('hidden');
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add('hidden');
}

function getCustomerSVG(name, mode = 'bust') {
  const customer = STREET_POOL.concat(Object.values(UNLOCKABLE_CUSTOMERS)).find(item => item.name === name);
  const accent = customer ? customer.color : '#527A70';
  const avatar = mode === 'avatar';
  const viewBox = avatar ? '50 18 100 100' : '0 0 200 220';
  const body = avatar ? '' : `
    <path d="M40 220 L52 138 L82 122 L118 122 L148 138 L160 220 Z" fill="#4A3C31" stroke="#2B2118" stroke-width="3"/>
    <path d="M52 138 L78 158 L92 132 L82 122 Z M148 138 L122 158 L108 132 L118 122 Z" fill="${accent}" stroke="#2B2118" stroke-width="2"/>
    <path d="M74 134 L126 134 L122 220 L78 220 Z" fill="#8C4B3B" stroke="#2B2118" stroke-width="2"/>
    <path d="M74 118 Q100 132 126 118 L122 138 Q100 150 78 138 Z" fill="#D6C9B0" stroke="#2B2118" stroke-width="2"/>
    <circle cx="92" cy="170" r="2.5" fill="#C79F5E"/><circle cx="108" cy="170" r="2.5" fill="#C79F5E"/>
    <circle cx="92" cy="190" r="2.5" fill="#C79F5E"/><circle cx="108" cy="190" r="2.5" fill="#C79F5E"/>`;
  return `<svg viewBox="${viewBox}" class="w-full h-full block" xmlns="http://www.w3.org/2000/svg" aria-label="${name}">
    ${avatar ? `<rect x="50" y="18" width="100" height="100" fill="#E8DEC9"/>` : ''}
    <path d="M89 102 L111 102 L113 128 L87 128 Z" fill="#F2DCC8" stroke="#2B2118" stroke-width="2"/>
    ${body}
    <path d="M70 68 C70 46 130 46 130 68 C130 92 114 110 100 112 C86 110 70 92 70 68Z" fill="#F2DCC8" stroke="#2B2118" stroke-width="2.5"/>
    <path d="M60 72 C52 40 82 22 102 26 C128 22 150 44 140 72 C130 54 120 48 110 55 C95 42 78 50 60 72Z" fill="#5A3A29" stroke="#2B2118" stroke-width="2.5"/>
    <path d="M78 72 Q85 68 92 71 M108 71 Q115 68 122 72" fill="none" stroke="#3D2B20" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="85" cy="80" rx="4" ry="3.8" fill="${accent}"/><ellipse cx="115" cy="80" rx="4" ry="3.8" fill="${accent}"/>
    <path d="M100 84 L98 92 L102 93 M91 100 Q100 105 109 99" fill="none" stroke="#7A4C3C" stroke-width="2" stroke-linecap="round"/>
    <circle cx="100" cy="43" r="35" fill="none" stroke="#C79F5E" stroke-width="3" stroke-dasharray="7 5" opacity=".8"/>
    <circle cx="100" cy="140" r="4" fill="#C79F5E" stroke="#2B2118" stroke-width="1.5"/>
  </svg>`;
}

function showCardDetail(type, id) {
  const content = document.getElementById('card-detail-content');
  if (!content) return;
  let card;
  if (type === 'designer') {
    card = ALL_DESIGNERS.find(item => item.id === id);
    if (!card || !card.unlocked) return;
    content.innerHTML = `<div class="flex justify-between items-start border-b-2 border-[#B38B4D] pb-2 mb-3">
      <div><span class="text-[11px] font-bold px-2 py-0.5 rounded text-[#FAF6EF]" style="background:${card.accentHex}">${card.era}</span>
      <h3 class="font-serif-tc font-black text-xl text-[#3D3124] mt-1">${card.name}</h3><div class="text-xs text-[#5C4934]">${card.eraYear}</div></div>
      <button onclick="closeModal('card-detail-modal')" class="text-sm font-bold">✕</button></div>
      <p class="text-xs italic bg-[#CFC1A5] p-2.5 rounded border border-[#5C4934] mb-3">${card.quote}</p>
      <p class="text-xs leading-relaxed mb-3">${card.historyFact}</p>
      <div class="flex flex-wrap gap-1.5">${card.tags.map(tag => `<span class="text-[11px] px-2 py-0.5 rounded bg-[#E8DEC9] border border-[#3D3124] font-bold">#${tag}</span>`).join('')}</div>`;
  } else if (type === 'style') {
    card = ALL_STYLE_CARDS.find(item => item.id === id);
    if (!card || !card.unlocked) return;
    content.innerHTML = `<div class="flex justify-between items-start border-b-2 border-[#527A70] pb-2 mb-3">
      <div><span class="text-[11px] font-bold px-2 py-0.5 rounded text-[#FAF6EF]" style="background:${card.accentHex}">技法銘牌</span>
      <h3 class="font-serif-tc font-black text-xl mt-1">${card.name}</h3></div>
      <button onclick="closeModal('card-detail-modal')" class="text-sm font-bold">✕</button></div>
      <p class="text-xs leading-relaxed mb-3">${card.desc}</p>
      <div class="flex flex-wrap gap-1.5">${card.tags.map(tag => `<span class="text-[11px] px-2 py-0.5 rounded bg-[#E7ECEA] border border-[#527A70] font-bold">#${tag}</span>`).join('')}</div>`;
  } else if (type === 'exhibit') {
    card = MUSEUM_EXHIBITS[Number(id)];
    if (!card) return;
    const target = card.unlockType === 'style'
      ? ALL_STYLE_CARDS.find(item => item.id === card.unlockId)
      : ALL_DESIGNERS.find(item => item.id === card.unlockId);
    const canLearn = card.unlockType === 'style' && target && !target.unlocked;
    content.innerHTML = `<div class="flex justify-between items-start border-b-2 border-[#B38B4D] pb-2 mb-3">
      <div><span class="text-[11px] font-bold px-2 py-0.5 rounded text-[#FAF6EF]" style="background:${card.color}">${card.era}・${card.year}</span>
      <h3 class="font-serif-tc font-black text-xl mt-1">${card.title}</h3></div>
      <button onclick="closeModal('card-detail-modal')" class="text-sm font-bold">✕</button></div>
      <p class="text-xs leading-relaxed mb-4">${card.desc}</p>
      ${canLearn ? `<button onclick="learnStyleFromMuseum('${card.unlockId}')" class="w-full steam-btn btn-verdigris py-2.5 text-xs font-black">✨ 研習畫作・學習「${target.name}」</button>` : '<div class="text-xs font-bold text-[#527A70] text-center">✓ 已掌握此流派／風格</div>'}`;
  }
  openModal('card-detail-modal');
}

function learnStyleFromMuseum(styleId) {
  const style = ALL_STYLE_CARDS.find(item => item.id === styleId);
  if (!style || style.unlocked) return;
  style.unlocked = true;
  const designerId = STYLE_TO_DESIGNER[styleId];
  const designer = ALL_DESIGNERS.find(item => item.id === designerId);
  if (designer) designer.unlocked = true;
  closeModal('card-detail-modal');
  showToast(`學會「${style.name}」${designer ? `，同步解鎖大師「${designer.name}」` : ''}！`, 'success');
  switchTab('museum');
}

function renderMuseum(container) {
  container.innerHTML = `<section class="steam-panel p-4">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#B38B4D] pb-2 mb-3">
      <div><h2 class="font-serif-tc font-black text-lg">🏛️ 01 美術館・常設設計史特展</h2>
      <p class="text-xs text-[#5C4934]">拖曳瀏覽長廊，點擊展品閱讀背景並研習新風格。</p></div>
      <span class="text-xs font-bold px-2.5 py-1 rounded bg-[#CFC1A5] border border-[#3D3124]">已掌握風格 ${ALL_STYLE_CARDS.filter(item => item.unlocked).length} / ${ALL_STYLE_CARDS.length}</span>
    </div>
    <div id="museum-viewport" class="museum-drag-area rounded-xl bg-[#CFC1A5]/60 border-2 border-[#5C4934] p-4">
      <div class="flex gap-4 w-max">${MUSEUM_EXHIBITS.map((exhibit, index) => {
        const target = exhibit.unlockType === 'style'
          ? ALL_STYLE_CARDS.find(item => item.id === exhibit.unlockId)
          : ALL_DESIGNERS.find(item => item.id === exhibit.unlockId);
        const canLearn = exhibit.unlockType === 'style' && target && !target.unlocked;
        return `<button onclick="showCardDetail('exhibit', ${index})" class="acg-card w-60 shrink-0 p-3 text-left flex flex-col justify-between ${canLearn ? 'ring-2 ring-[#A65341]' : ''}">
          <div class="h-28 rounded-md border-2 border-[#3D3124] mb-2.5 flex items-center justify-center text-[#FAF6EF] font-serif-tc font-black text-sm" style="background:${exhibit.color}">${exhibit.era}</div>
          <div class="flex items-center justify-between"><strong class="font-serif-tc text-sm">${exhibit.title}</strong><span class="font-mono-brass text-[11px]">${exhibit.year}</span></div>
          <p class="text-xs text-[#5C4934] mt-1 line-clamp-2">${exhibit.desc}</p>
          <div class="mt-2.5 text-[11px] font-bold text-center py-1 rounded ${canLearn ? 'bg-[#527A70] text-white' : 'bg-[#E8DEC9] border border-[#5C4934]'}">${canLearn ? '點擊研習新風格' : '點擊檢視典藏'}</div>
        </button>`;
      }).join('')}</div>
    </div></section>`;
  const viewport = document.getElementById('museum-viewport');
  let down = false, startX = 0, scrollLeft = 0;
  viewport.addEventListener('pointerdown', event => {
    down = true;
    window.__museumDragging = false;
    startX = event.pageX;
    scrollLeft = viewport.scrollLeft;
  });
  viewport.addEventListener('pointermove', event => {
    if (!down) return;
    const distance = event.pageX - startX;
    if (Math.abs(distance) > 6) window.__museumDragging = true;
    viewport.scrollLeft = scrollLeft - distance;
  });
  viewport.addEventListener('pointerup', () => {
    down = false;
    window.setTimeout(() => { window.__museumDragging = false; }, 50);
  });
  viewport.addEventListener('pointercancel', () => { down = false; });
}

function renderStudio(container) {
  if (studioState.phase === 'dialogue' && studioState.visitor) return renderStudioDialogue(container);
  if (studioState.phase === 'paint' && studioState.visitor) return renderStudioPaint(container);
  container.innerHTML = `<section class="steam-panel p-4">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#B38B4D] pb-2 mb-4">
      <div><h2 class="font-serif-tc font-black text-lg">🎩 02 街頭招攬・霧都商業街</h2><p class="text-xs text-[#5C4934]">挑選客人進行 3 輪對話，推理喜好後進入繪圖工坊。</p></div>
      <button onclick="refreshVisitors()" class="steam-btn btn-parchment px-3 py-1.5 text-xs font-bold">🔄 換一批行人</button>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">${currentVisitors.map((visitor, index) => `<article class="acg-card p-3.5 flex flex-col justify-between">
      <div><div class="w-full h-44 rounded-lg border-2 border-[#3D3124] bg-gradient-to-b from-[#FAF6EF] to-[#D6C9B0] overflow-hidden mb-2.5 relative">${getCustomerSVG(visitor.name)}
        <span class="absolute top-1.5 right-1.5 text-[10px] font-bold px-2 py-0.5 rounded bg-[#3D3124]/85 text-white">${visitor.mood}</span></div>
        <div class="flex items-center gap-2.5 mb-2"><div class="w-9 h-9 rounded-full border-2 border-[#3D3124] overflow-hidden bg-[#FAF6EF] shrink-0">${getCustomerSVG(visitor.name, 'avatar')}</div>
        <div><div class="font-serif-tc font-black text-sm">${visitor.name}</div><div class="text-[11px] text-[#5C4934]">${visitor.job}</div></div></div>
        <div class="bg-[#FAF6EF]/80 border border-[#5C4934] rounded-lg p-2.5 text-xs leading-relaxed mb-3">${visitor.dialogues[0].line}</div>
        <div class="text-[11px] font-bold text-[#527A70] mb-3">基礎報酬：$${visitor.reward} / 聲望 +${visitor.rep}（需畫布 1、畫筆 1）</div></div>
      <button onclick="startDialogue(${index})" class="steam-btn btn-brass w-full py-2 text-xs font-black">💬 上前攀談（3 輪對話）</button>
    </article>`).join('')}</div></section>`;
}

function startDialogue(index) {
  const visitor = currentVisitors[index];
  if (!visitor) return;
  if (GameState.canvas <= 0) return showToast('空白畫布不足！請先至「04 齒輪商會」購買。', 'warn');
  if (GameState.brush <= 0) return showToast('畫筆耐久已歸零！請先至「04 齒輪商會」保養。', 'warn');
  Object.assign(studioState, {
    phase: 'dialogue', visitor, dialogueStep: 0, affection: 0, clues: [],
    turn: 1, progress: 0, canvasDataUrl: null, paintTool: 'brush',
    paintColor: '#3D3124', brushSize: 4, canvasOrientation: 'landscape', refBookTab: 'designers'
  });
  switchTab('studio');
}

function renderStudioDialogue(container) {
  const visitor = studioState.visitor;
  const step = studioState.dialogueStep;
  const dialogue = visitor.dialogues[step];
  container.innerHTML = `<section class="steam-panel p-4 max-w-4xl mx-auto">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#B38B4D] pb-2 mb-4">
      <div class="flex items-center gap-2.5"><div class="w-10 h-10 rounded-full border-2 border-[#3D3124] overflow-hidden bg-[#FAF6EF]">${getCustomerSVG(visitor.name, 'avatar')}</div>
        <div><h2 class="font-serif-tc font-black text-base">與 ${visitor.name} 洽談委託</h2><div class="text-[11px] text-[#5C4934]">對話進度：第 ${step + 1} / 3 輪 ｜ 好感加成：${studioState.affection * 15}%</div></div></div>
      <button onclick="cancelStudio()" class="steam-btn btn-parchment px-2.5 py-1 text-xs font-bold">禮貌請出</button>
    </div>
    <div class="flex flex-col md:flex-row gap-4 items-stretch">
      <div class="w-full md:w-56 shrink-0 rounded-xl border-2 border-[#3D3124] bg-gradient-to-b from-[#FAF6EF] to-[#CFC1A5] overflow-hidden flex items-end justify-center min-h-[220px]">${getCustomerSVG(visitor.name)}</div>
      <div class="flex-1 flex flex-col justify-between">
        <div class="bg-[#FAF6EF] border-2 border-[#3D3124] rounded-xl p-4 mb-3"><div class="text-[11px] font-bold text-[#A65341] mb-1">第 ${step + 1} 輪對話</div><p class="text-sm leading-relaxed">${dialogue.line}</p></div>
        <div class="grid gap-2 mb-3">${dialogue.options.map((option, index) => `<button onclick="answerDialogue(${option.ok})" class="steam-btn btn-parchment p-3 text-xs font-bold text-left flex justify-between"><span>${index === 0 ? 'A.' : 'B.'} ${option.text}</span><span>→</span></button>`).join('')}</div>
        <div class="bg-[#CFC1A5] border border-[#5C4934] rounded-lg p-3"><div class="text-[11px] font-bold mb-1.5">📝 已推敲出的設計線索：</div>
          <div class="flex flex-wrap gap-1.5">${studioState.clues.length ? studioState.clues.map(clue => `<span class="text-[11px] font-bold px-2 py-0.5 rounded bg-[#E8DEC9] border border-[#3D3124]">✓ ${clue}</span>`).join('') : '<span class="text-xs text-[#5C4934]">尚未取得線索，請繼續對話。</span>'}</div>
        </div>
      </div>
    </div></section>`;
}

function answerDialogue(isCorrect) {
  const visitor = studioState.visitor;
  if (!visitor) return;
  const dialogue = visitor.dialogues[studioState.dialogueStep];
  if (isCorrect) {
    studioState.affection++;
    studioState.clues.push(dialogue.clue);
    showToast('答對了！客人好感度提升，已記下線索！', 'success');
    AudioEngine.playSFX('coin');
  } else {
    showToast('客人似乎有些猶豫，但仍願意繼續聊聊。', 'warn');
    AudioEngine.playSFX('card');
  }
  if (studioState.dialogueStep < visitor.dialogues.length - 1) studioState.dialogueStep++;
  else {
    studioState.phase = 'paint';
    showToast(`洽談完成！進入繪圖工坊為 ${visitor.name} 作畫。`, 'info');
  }
  switchTab('studio');
}

function renderStudioPaint(container) {
  const visitor = studioState.visitor;
  const designers = ALL_DESIGNERS.filter(item => item.unlocked);
  const styles = ALL_STYLE_CARDS.filter(item => item.unlocked);
  const canFinish = studioState.progress >= 60;
  const palette = ['#3D3124', '#527A70', '#B38B4D', '#A65341', '#5A7285', '#7A5C7E', '#FAF6EF', '#1F1B16'];
  const portrait = studioState.canvasOrientation === 'portrait';
  container.innerHTML = `<section class="steam-panel p-4">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#B38B4D] pb-2 mb-3">
      <div><h2 class="font-serif-tc font-black text-lg">🎨 繪圖工坊・委託人：${visitor.name}</h2><p class="text-xs text-[#5C4934]">目標特色：<strong class="text-[#A65341]">${visitor.targetTags.join('、')}</strong> ｜ 畫作完成度達 <strong>60%</strong> 即可交稿。</p></div>
      <div class="flex items-center gap-2"><span class="text-xs font-mono-brass font-bold px-2.5 py-1 rounded bg-[#CFC1A5] border border-[#3D3124]">回合 ${Math.min(studioState.turn, studioState.maxTurns)}/${studioState.maxTurns}</span><button onclick="cancelStudio()" class="steam-btn btn-copper px-2.5 py-1 text-xs font-bold">🥾 取消委託</button></div>
    </div>
    <div class="bg-[#FAF6EF] border-2 border-[#3D3124] rounded-xl p-3 mb-3">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5"><span class="text-xs font-bold">🖼️ 畫作完成度</span><div class="flex items-center gap-3"><span class="font-mono-brass font-black text-sm ${canFinish ? 'text-[#527A70]' : 'text-[#A65341]'}">${studioState.progress}% ${canFinish ? '（可交稿！）' : ''}</span><button onclick="finishPainting()" class="steam-btn ${canFinish ? 'btn-verdigris' : 'btn-parchment'} px-3.5 py-1 text-xs font-black" ${canFinish ? '' : 'disabled'}>✅ 完成交稿</button></div></div>
      <div class="w-full h-3 bg-[#D6C9B0] border border-[#3D3124] rounded-full overflow-hidden"><div class="h-full" style="width:${studioState.progress}%;background:${canFinish ? '#527A70' : '#B38B4D'}"></div></div>
    </div>
    <div class="flex flex-col lg:flex-row items-stretch gap-3 bg-[#362E25] border-2 border-[#3D3124] rounded-xl p-3 min-h-[460px]">
      <aside class="w-full lg:w-52 shrink-0 bg-[#E8DEC9] border-2 border-[#3D3124] rounded-lg p-3 flex flex-col gap-2.5">
        <div class="text-xs font-serif-tc font-black border-b border-[#5C4934]/40 pb-1 text-center">🧰 繪圖工具</div>
        <div class="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
          <button onclick="setPaintTool('brush')" class="steam-btn ${studioState.paintTool === 'brush' ? 'btn-brass' : 'btn-parchment'} py-2 text-xs font-bold">🖌️ 畫筆</button>
          <button onclick="setPaintTool('eraser')" class="steam-btn ${studioState.paintTool === 'eraser' ? 'btn-brass' : 'btn-parchment'} py-2 text-xs font-bold">🧽 橡皮擦</button>
          <button onclick="toggleCanvasOrientation()" class="steam-btn btn-slate py-2 text-xs font-bold">🔄 ${portrait ? '轉橫式 4:3' : '轉直式 3:4'}</button>
          <button onclick="clearPaintCanvas()" class="steam-btn btn-copper py-2 text-xs font-bold">🗑️ 清空畫布</button>
        </div>
        <div class="border-t border-[#5C4934]/40 pt-2"><div class="text-[11px] font-bold mb-1.5 text-center">色票</div>
          <div class="grid grid-cols-4 gap-1.5 justify-items-center mb-2">${palette.map(color => `<button onclick="setPaintColor('${color}')" class="w-7 h-7 rounded-full border-2 ${studioState.paintColor === color && studioState.paintTool === 'brush' ? 'border-[#3D3124] scale-110 ring-1 ring-[#A65341]' : 'border-[#5C4934]/60'}" style="background:${color}" title="切換顏色"></button>`).join('')}</div>
          <label class="flex items-center justify-between text-[11px] font-bold bg-[#FAF6EF] border border-[#3D3124] rounded px-2 py-1"><span>自訂色</span><input type="color" value="${studioState.paintColor}" onchange="setPaintColor(this.value)" class="w-6 h-5 p-0 border-0"></label>
        </div>
        <div class="border-t border-[#5C4934]/40 pt-2 mt-auto"><div class="flex justify-between text-[11px] font-bold mb-1"><span>筆刷大小</span><span id="brush-size-label" class="font-mono-brass">${studioState.brushSize}px</span></div><input type="range" min="2" max="28" value="${studioState.brushSize}" oninput="setBrushSize(this.value)" class="w-full accent-[#B38B4D]"></div>
      </aside>
      <div class="flex-1 flex flex-col items-center justify-center p-2 min-h-[380px] overflow-hidden">
        <div class="text-[11px] font-mono-brass font-bold text-[#D6C9B0] mb-2 tracking-wider">CANVAS // ${portrait ? '3 : 4 直式' : '4 : 3 橫式'}</div>
        <div class="${portrait ? 'h-[410px] aspect-[3/4] max-w-full' : 'w-full max-w-[540px] aspect-[4/3]'} bg-[#FAF6EF] border-2 border-[#B38B4D] rounded overflow-hidden relative">
          <canvas id="studio-canvas" class="w-full h-full block cursor-crosshair touch-none"></canvas>
        </div>
      </div>
      <aside class="w-full lg:w-64 shrink-0 bg-[#5C4934] border-2 border-[#3D3124] rounded-lg p-1.5">
        <div class="bg-[#FAF6EF] border-2 border-[#B38B4D] rounded p-2.5 h-full flex flex-col max-h-[450px]">
          <div class="flex justify-between border-b-2 border-[#B38B4D] pb-1.5 mb-2"><span class="font-serif-tc font-black text-xs">📖 參考風格書</span><span class="text-[10px] font-mono-brass">REF</span></div>
          <div class="grid grid-cols-2 gap-1.5 mb-2"><button onclick="setRefBookTab('designers')" class="steam-btn ${studioState.refBookTab === 'designers' ? 'btn-brass' : 'btn-parchment'} py-1 text-[11px] font-bold">👨‍🎨 大師 (${designers.length})</button><button onclick="setRefBookTab('styles')" class="steam-btn ${studioState.refBookTab === 'styles' ? 'btn-verdigris' : 'btn-parchment'} py-1 text-[11px] font-bold">🎨 技法 (${styles.length})</button></div>
          <div class="flex-1 overflow-y-auto pr-1 space-y-2">${studioState.refBookTab === 'designers' ? designers.map(item => {
            const match = item.era === visitor.targetEra || item.tags.some(tag => visitor.targetTags.includes(tag));
            return `<button onclick="playPaintCard('designer','${item.id}')" class="acg-card w-full p-2 text-left" ${studioState.turn > studioState.maxTurns ? 'disabled' : ''}><div class="flex justify-between mb-0.5"><span class="text-[10px] font-bold px-1.5 py-0.5 rounded text-white" style="background:${item.accentHex}">${item.era}</span>${match ? '<span class="text-[10px] font-bold text-[#A65341]">★契合</span>' : ''}</div><div class="font-serif-tc font-bold text-xs">${item.name}</div><div class="text-[10px] text-[#5C4934] mt-0.5">${item.tags.join('・')} ｜ ${match ? '+32%' : '+18%'}</div></button>`;
          }).join('') : styles.map(item => {
            const match = item.tags.some(tag => visitor.targetTags.includes(tag));
            return `<button onclick="playPaintCard('style','${item.id}')" class="tech-card w-full p-2 text-left" ${studioState.turn > studioState.maxTurns ? 'disabled' : ''}><div class="flex justify-between mb-0.5"><span class="text-[10px] font-bold px-1.5 py-0.5 rounded text-white" style="background:${item.accentHex}">技法</span>${match ? '<span class="text-[10px] font-bold text-[#527A70]">★契合</span>' : ''}</div><div class="font-serif-tc font-bold text-xs">${item.name}</div><div class="text-[10px] text-[#5C4934] mt-0.5">${item.tags.join('・')} ｜ ${match ? '+26%' : '+14%'}</div></button>`;
          }).join('')}</div>
        </div>
      </aside>
    </div></section>`;
  window.setTimeout(initStudioCanvas, 0);
}

function initStudioCanvas() {
  const canvas = document.getElementById('studio-canvas');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  if (!context) {
    showToast('無法啟動畫布，請使用支援 Canvas 的瀏覽器。', 'warn');
    return;
  }
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, Math.round(rect.width || 540));
  canvas.height = Math.max(1, Math.round(rect.height || 405));
  context.fillStyle = '#FAF6EF';
  context.fillRect(0, 0, canvas.width, canvas.height);
  if (studioState.canvasDataUrl) {
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(canvas.width / image.width, canvas.height / image.height);
      const width = image.width * scale, height = image.height * scale;
      context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    };
    image.src = studioState.canvasDataUrl;
  }
  let drawing = false, lastX = 0, lastY = 0;
  const point = event => {
    const bounds = canvas.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * canvas.width / bounds.width, y: (event.clientY - bounds.top) * canvas.height / bounds.height };
  };
  canvas.addEventListener('pointerdown', event => {
    drawing = true;
    canvas.setPointerCapture(event.pointerId);
    const pos = point(event); lastX = pos.x; lastY = pos.y;
  });
  canvas.addEventListener('pointermove', event => {
    if (!drawing) return;
    const pos = point(event);
    context.beginPath();
    context.moveTo(lastX, lastY);
    context.lineTo(pos.x, pos.y);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = studioState.paintTool === 'eraser' ? studioState.brushSize * 2.5 : studioState.brushSize;
    context.strokeStyle = studioState.paintTool === 'eraser' ? '#FAF6EF' : studioState.paintColor;
    context.stroke();
    lastX = pos.x; lastY = pos.y;
  });
  const stop = () => {
    if (!drawing) return;
    drawing = false;
    studioState.canvasDataUrl = canvas.toDataURL('image/png');
  };
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);
}

function saveCanvas() {
  const canvas = document.getElementById('studio-canvas');
  if (canvas) studioState.canvasDataUrl = canvas.toDataURL('image/png');
}
function setPaintTool(tool) { saveCanvas(); studioState.paintTool = tool; switchTab('studio'); }
function toggleCanvasOrientation() {
  saveCanvas();
  studioState.canvasOrientation = studioState.canvasOrientation === 'landscape' ? 'portrait' : 'landscape';
  switchTab('studio');
}
function setRefBookTab(tab) { saveCanvas(); studioState.refBookTab = tab; switchTab('studio'); }
function setPaintColor(color) { saveCanvas(); studioState.paintTool = 'brush'; studioState.paintColor = color; switchTab('studio'); }
function setBrushSize(size) {
  studioState.brushSize = Number(size) || 4;
  const label = document.getElementById('brush-size-label');
  if (label) label.textContent = `${studioState.brushSize}px`;
}
function clearPaintCanvas() {
  const canvas = document.getElementById('studio-canvas');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  context.fillStyle = '#FAF6EF';
  context.fillRect(0, 0, canvas.width, canvas.height);
  studioState.canvasDataUrl = canvas.toDataURL('image/png');
  showToast('已清空畫布。');
}
function playPaintCard(type, id) {
  const visitor = studioState.visitor;
  if (!visitor || studioState.turn > studioState.maxTurns) return;
  saveCanvas();
  let gain, label;
  if (type === 'designer') {
    const card = ALL_DESIGNERS.find(item => item.id === id);
    if (!card || !card.unlocked) return;
    const match = card.era === visitor.targetEra || card.tags.some(tag => visitor.targetTags.includes(tag));
    gain = match ? 32 : 18; label = card.name;
  } else {
    const card = ALL_STYLE_CARDS.find(item => item.id === id);
    if (!card || !card.unlocked) return;
    const match = card.tags.some(tag => visitor.targetTags.includes(tag));
    gain = match ? 26 : 14; label = card.name;
  }
  studioState.progress = Math.min(100, studioState.progress + gain);
  studioState.turn++;
  AudioEngine.playSFX('card');
  showToast(`打出「${label}」，畫作完成度 +${gain}%！`, 'success');
  switchTab('studio');
}

function finishPainting() {
  const visitor = studioState.visitor;
  if (!visitor || studioState.progress < 60) return;
  saveCanvas();
  const artwork = studioState.canvasDataUrl;
  GameState.canvas = Math.max(0, GameState.canvas - 1);
  GameState.brush = Math.max(0, GameState.brush - 1);
  const bonus = visitor.isTroublemaker ? 0 : Math.round(visitor.reward * studioState.affection * 0.15);
  const payout = visitor.isTroublemaker ? 0 : visitor.reward + bonus;
  const repDelta = visitor.isTroublemaker ? -2 : visitor.rep;
  GameState.money += payout;
  GameState.rep = Math.max(0, Math.min(100, GameState.rep + repDelta));
  updateHUD();
  const review = visitor.isTroublemaker
    ? `「哼！這根本不是我要的『五彩斑斕的黑』！完成度 ${studioState.progress}% 也不會付半毛錢！」`
    : `「真是太令我驚喜了！${visitor.targetEra}的神韻與您親手勾勒的筆觸，正好符合我的期待。期待下次再光臨您的沙龍！」`;
  const content = document.getElementById('ai-review-content');
  if (content) {
    content.innerHTML = `<div class="flex items-center gap-2.5 border-b-2 border-[#B38B4D] pb-2 mb-3">
      <div class="w-12 h-12 rounded-full border-2 border-[#3D3124] overflow-hidden bg-[#FAF6EF] shrink-0">${getCustomerSVG(visitor.name, 'avatar')}</div>
      <div><h3 class="font-serif-tc font-black text-base">${visitor.isTroublemaker ? '💥 遭遇奧客・' : '🎉 交稿完成・'}${visitor.name} 正在賞畫</h3><div class="text-[11px] text-[#5C4934]">${visitor.job} ｜ 目標流派：${visitor.targetEra}</div></div>
    </div>
    ${artwork ? `<div class="w-full h-44 bg-[#FAF6EF] border-2 border-[#3D3124] rounded-lg overflow-hidden mb-3 flex items-center justify-center"><img src="${artwork}" alt="玩家畫作" class="max-w-full max-h-full object-contain"></div>` : ''}
    <div class="bg-[#FAF6EF] border-2 border-[#5C4934] rounded-lg p-3 mb-3"><div class="text-[11px] font-bold text-[#A65341] mb-1">💬 顧客賞畫講評：</div><p class="text-xs leading-relaxed italic">${review}</p></div>
    <div class="flex flex-wrap justify-between gap-2 bg-[#CFC1A5] border border-[#3D3124] rounded-lg px-3 py-2 mb-4 text-xs font-bold">
      <span>${visitor.isTroublemaker ? '💸 奧客拒付：$0' : `💰 獲得報酬：$${payout}（好感加成 $${bonus}）`}</span><span class="${repDelta >= 0 ? 'text-[#527A70]' : 'text-[#A65341]'}">🎖️ 聲望 ${repDelta >= 0 ? '+' : ''}${repDelta}</span>
    </div><button onclick="closeAiReviewAndContinue()" class="w-full steam-btn btn-brass py-2.5 text-xs font-black">✓ 返回霧都商業街</button>`;
  }
  openModal('ai-review-modal');
}

function closeAiReviewAndContinue() {
  closeModal('ai-review-modal');
  resetStudio();
  refreshVisitors();
}
function resetStudio() {
  Object.assign(studioState, {
    phase: 'select', visitor: null, dialogueStep: 0, affection: 0, clues: [],
    turn: 1, progress: 0, canvasDataUrl: null, paintTool: 'brush',
    paintColor: '#3D3124', brushSize: 4, canvasOrientation: 'landscape', refBookTab: 'designers'
  });
}
function cancelStudio() {
  const visitor = studioState.visitor;
  if (visitor) {
    const loss = visitor.isTroublemaker ? 5 : 15;
    GameState.rep = Math.max(0, GameState.rep - loss);
    showToast(`已中止與「${visitor.name}」的委託（聲望 -${loss}）。`, visitor.isTroublemaker ? 'success' : 'warn');
    updateHUD();
  }
  resetStudio();
  refreshVisitors();
}
function refreshVisitors() {
  const pool = availableCustomers();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  currentVisitors = pool.slice(0, Math.min(3, pool.length));
  switchTab('studio');
}

function renderGallery(container) {
  const income = GameState.gallerySlots.reduce((sum, slot) => sum + (slot.title ? slot.income : 0), 0);
  container.innerHTML = `<section class="steam-panel p-4">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#B38B4D] pb-2 mb-4"><div><h2 class="font-serif-tc font-black text-lg">🖼️ 03 畫廊布置・沙龍展廳</h2><p class="text-xs text-[#5C4934]">懸掛畫作並舉辦沙龍，賺取門票打賞與升級畫廊階級。</p></div><button onclick="collectSalonRent()" class="steam-btn btn-brass px-3.5 py-1.5 text-xs font-black">💰 舉辦沙龍收租 (+$${income})</button></div>
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">${GameState.gallerySlots.map(slot => `<article class="acg-card p-4 text-center flex flex-col items-center justify-between min-h-[180px]">
      ${slot.title ? `<div class="w-full h-24 rounded-md border-2 border-[#3D3124] flex items-center justify-center text-white font-serif-tc font-bold text-sm mb-2" style="background:${slot.color}">${slot.style}</div><div class="font-serif-tc font-bold text-sm">${slot.title}</div><div class="text-[11px] text-[#527A70] font-bold mb-2">每場收益 +$${slot.income}</div><button onclick="toggleSlot(${slot.id})" class="steam-btn btn-parchment px-3 py-1 text-xs font-bold">撤下畫作</button>` : `<div class="w-full h-24 rounded-md border-2 border-dashed border-[#5C4934] flex items-center justify-center text-xs mb-2">空置展位 #${slot.id + 1}</div><div class="text-xs mb-2">點擊掛上隨機代表作</div><button onclick="toggleSlot(${slot.id})" class="steam-btn btn-verdigris px-3 py-1.5 text-xs font-bold">＋ 懸掛畫作</button>`}
    </article>`).join('')}</div>
    <div class="bg-[#CFC1A5] border border-[#3D3124] rounded-lg p-3 flex flex-wrap items-center justify-between gap-2"><div class="text-xs font-bold">目前階級：${RANK_NAMES[Math.min(GameState.rankLevel - 1, RANK_NAMES.length - 1)]}</div><button onclick="upgradeGallery()" class="steam-btn btn-copper px-3 py-1.5 text-xs font-bold" ${GameState.rankLevel >= RANK_NAMES.length ? 'disabled' : ''}>${GameState.rankLevel >= RANK_NAMES.length ? '已達最高階級' : `升級畫廊 ($${GameState.rankLevel * 120})`}</button></div>
  </section>`;
}
function toggleSlot(id) {
  const slot = GameState.gallerySlots.find(item => item.id === id);
  if (!slot) return;
  if (slot.title) Object.assign(slot, { title: null, style: null, income: 0, color: null });
  else {
    const exhibit = MUSEUM_EXHIBITS[Math.floor(Math.random() * MUSEUM_EXHIBITS.length)];
    Object.assign(slot, { title: exhibit.title, style: exhibit.era, income: 20 + Math.floor(Math.random() * 15), color: exhibit.color });
  }
  switchTab('gallery');
}
function collectSalonRent() {
  const income = GameState.gallerySlots.reduce((sum, slot) => sum + (slot.title ? slot.income : 0), 0);
  if (income <= 0) return showToast('請先在展位懸掛至少一幅畫作！', 'warn');
  GameState.money += income;
  updateHUD();
  showToast(`沙龍順利落幕！獲得 $${income}。`, 'success');
}
function upgradeGallery() {
  const cost = GameState.rankLevel * 120;
  if (GameState.rankLevel >= RANK_NAMES.length) return showToast('已達最高階級。');
  if (GameState.money < cost) return showToast(`金幣不足！升級需要 $${cost}。`, 'warn');
  GameState.money -= cost;
  GameState.rankLevel++;
  if (GameState.rep < 40) {
    const demolitionChance = GameState.rep < 20 ? 0.85 : 0.6;
    if (Math.random() < demolitionChance) {
      GameState.rankLevel = Math.max(1, GameState.rankLevel - 1);
      GameState.money = Math.max(0, GameState.money - 40);
      updateHUD();
      switchTab('gallery');
      return showToast(`聲望過低（${GameState.rep}）！畫廊遭拆除，維修損失 $40。`, 'warn');
    }
  }
  updateHUD();
  switchTab('gallery');
  showToast(`恭喜升級為${RANK_NAMES[GameState.rankLevel - 1]}！`, 'success');
}

function renderShop(container) {
  const locked = ALL_DESIGNERS.filter(item => !item.unlocked);
  container.innerHTML = `<section class="steam-panel p-4"><div class="border-b-2 border-[#B38B4D] pb-2 mb-4"><h2 class="font-serif-tc font-black text-lg">⚙️ 04 齒輪商會・耗材補給與大師邀請</h2><p class="text-xs text-[#5C4934]">補充作畫耗材，或邀請稀有設計史大師駐店。新風格請到美術館研習。</p></div>
    <h3 class="font-serif-tc font-bold text-sm mb-2">🧰 工坊補給品</h3><div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
      <article class="acg-card p-3 flex flex-col justify-between"><div class="mb-2"><div class="font-bold text-sm">🖼️ 空白亞麻畫布 ×2</div><div class="text-xs text-[#5C4934]">街頭委託交稿必備耗材。</div></div><button onclick="buySupply('canvas',25)" class="steam-btn btn-brass py-1.5 text-xs font-bold">購買 ($25)</button></article>
      <article class="acg-card p-3 flex flex-col justify-between"><div class="mb-2"><div class="font-bold text-sm">🖌️ 黃銅畫筆保養油</div><div class="text-xs text-[#5C4934]">將畫筆耐久度補滿至 ${GameState.maxBrush}/${GameState.maxBrush}。</div></div><button onclick="buySupply('brush',20)" class="steam-btn btn-verdigris py-1.5 text-xs font-bold">購買 ($20)</button></article>
      <article class="acg-card p-3 flex flex-col justify-between"><div class="mb-2"><div class="font-bold text-sm">☕ 皇家伯爵紅茶組</div><div class="text-xs text-[#5C4934]">提升畫廊聲望 +10。</div></div><button onclick="buySupply('tea',35)" class="steam-btn btn-slate py-1.5 text-xs font-bold">購買 ($35)</button></article>
    </div><h3 class="font-serif-tc font-bold text-sm mb-2">📜 稀有大師邀請函</h3>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${locked.map(item => `<article class="acg-card p-3 flex flex-col justify-between"><div class="mb-2"><span class="text-[10px] font-bold px-1.5 py-0.5 rounded text-white" style="background:${item.accentHex}">${item.era}</span><div class="font-serif-tc font-bold text-sm mt-1">${item.name}</div></div><button onclick="unlockCard('designer','${item.id}',${item.price})" class="steam-btn btn-copper py-1.5 text-xs font-bold">邀請 ($${item.price})</button></article>`).join('')}${locked.length === 0 ? '<div class="text-xs text-[#527A70] font-bold">✨ 所有稀有大師皆已駐店！</div>' : ''}</div>
  </section>`;
}
function buySupply(type, cost) {
  if (GameState.money < cost) return showToast('金幣不足！先去街頭招攬或畫廊收租吧。', 'warn');
  GameState.money -= cost;
  if (type === 'canvas') GameState.canvas += 2;
  else if (type === 'brush') GameState.brush = GameState.maxBrush;
  else if (type === 'tea') GameState.rep = Math.min(100, GameState.rep + 10);
  updateHUD();
  showToast(type === 'canvas' ? '購買成功：空白畫布 +2 張！' : type === 'brush' ? '畫筆耐久度已補滿！' : '招待賓客享用紅茶，聲望 +10！', 'success');
}
function unlockCard(type, id, cost) {
  const card = type === 'designer' ? ALL_DESIGNERS.find(item => item.id === id) : ALL_STYLE_CARDS.find(item => item.id === id);
  if (!card || card.unlocked) return;
  if (GameState.money < cost) return showToast('金幣不足以解鎖此卡牌。', 'warn');
  GameState.money -= cost;
  card.unlocked = true;
  updateHUD();
  switchTab('shop');
  showToast(`已成功解鎖：${card.name}！`, 'success');
}

function renderBackpack(container) {
  container.innerHTML = `<section class="steam-panel p-4"><div class="border-b-2 border-[#B38B4D] pb-2 mb-4"><h2 class="font-serif-tc font-black text-lg">📚 05 藏品圖鑑・大師與技法總覽</h2><p class="text-xs text-[#5C4934]">點擊已解鎖的卡片可檢視詳細檔案。</p></div>
    <h3 class="font-serif-tc font-bold text-sm mb-2">👨‍🎨 設計史大師卡</h3><div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-5">${ALL_DESIGNERS.map(item => `<button onclick="${item.unlocked ? `showCardDetail('designer','${item.id}')` : ''}" class="acg-card p-3 text-left ${item.unlocked ? '' : 'opacity-50 grayscale'}"><div class="flex justify-between mb-1"><span class="text-[10px] font-bold px-1.5 py-0.5 rounded text-white" style="background:${item.accentHex}">${item.era}</span><span class="text-[10px]">${item.unlocked ? '已解鎖' : '🔒 商會解鎖'}</span></div><div class="font-serif-tc font-black text-sm">${item.name}</div><div class="text-[11px] text-[#5C4934]">${item.eraYear}</div></button>`).join('')}</div>
    <h3 class="font-serif-tc font-bold text-sm mb-2">🎨 風格技法銘牌卡</h3><div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${ALL_STYLE_CARDS.map(item => `<button onclick="${item.unlocked ? `showCardDetail('style','${item.id}')` : ''}" class="tech-card p-3 text-left ${item.unlocked ? '' : 'opacity-50 grayscale'}"><div class="flex justify-between mb-1"><span class="text-[10px] font-bold px-1.5 py-0.5 rounded text-white" style="background:${item.accentHex}">技法</span><span class="text-[10px]">${item.unlocked ? '已解鎖' : '🔒 美術館研習'}</span></div><div class="font-serif-tc font-black text-sm">${item.name}</div><div class="text-[11px] text-[#5C4934] mt-0.5">${item.desc}</div></button>`).join('')}</div>
  </section>`;
}

function switchTab(tab) {
  document.querySelectorAll('.nav-tab').forEach(button => button.classList.remove('active'));
  const active = document.getElementById(`tab-${tab}`);
  if (active) active.classList.add('active');
  const main = document.getElementById('main-view');
  if (!main) return;
  const renderers = { museum: renderMuseum, studio: renderStudio, gallery: renderGallery, shop: renderShop, backpack: renderBackpack };
  (renderers[tab] || renderStudio)(main);
}

document.addEventListener('DOMContentLoaded', () => {
  updateHUD();
  switchTab('studio');
});