// ============================================================
//  GAME CONSTANTS & CONFIG
// ============================================================

const CELL          = 22;   // grid cell size (px)
const FOOD_LIFETIME = 12;   // seconds before rare food disappears

// AI snake appearances (up to 5)
const AI_CONFIG = [
  { color: '#ef4444', headChar: '😈', name: '小红' },
  { color: '#fb923c', headChar: '🤖', name: '小橙' },
  { color: '#4ade80', headChar: '👾', name: '小绿' },
  { color: '#fbbf24', headChar: '😤', name: '小黄' },
  { color: '#c084fc', headChar: '🎃', name: '小紫' },
];

// Food / homework types
const HOMEWORK = [
  { emoji: '📓', label: '数学',   score: 1, rare: false },
  { emoji: '📚', label: '语文',   score: 1, rare: false },
  { emoji: '📐', label: '几何',   score: 2, rare: false },
  { emoji: '📝', label: '试卷',   score: 3, rare: true  },
  { emoji: '🔬', label: '实验',   score: 2, rare: false },
  { emoji: '📊', label: '统计',   score: 2, rare: false },
  { emoji: '🧪', label: '化学',   score: 2, rare: false },
  { emoji: '⚠️', label: '超难题', score: 5, rare: true  },
];

// Praise messages by tier
const PRAISE_NORMAL  = ['Good!', 'Nice!', '继续！', '不错哦~', '加油！', '棒棒的！'];
const PRAISE_GOOD    = ['Great!', 'Awesome!', '真厉害！', '满分操作！', '你可以！'];
const PRAISE_PERFECT = ['Perfect!!', '🔥学神附体！', '全A+！', '无敌了！', '天才选手！'];

// ============================================================
//  DIFFICULTY CONFIG
// ============================================================
const DIFFICULTY_CONFIG = {
  easy: {
    label:        '简单',
    desc:         '2条人机 · 速度较慢 · AI较弱 · 食物较多',
    aiCount:      2,
    speedBase:    160,   // ms per tick (higher = slower)
    speedStep:    7,     // ms reduction per level
    eatPerLevel:  15,    // eats needed to speed up
    foodCount:    5,     // simultaneous foods on map
    aiMistakeRate: 0.30, // probability AI picks a random direction
    color:        '#4ade80',
  },
  normal: {
    label:        '普通',
    desc:         '3条人机 · 速度正常 · AI正常 · 食物正常',
    aiCount:      3,
    speedBase:    130,
    speedStep:    11,
    eatPerLevel:  10,
    foodCount:    4,
    aiMistakeRate: 0.10,
    color:        '#4fc3f7',
  },
  hard: {
    label:        '困难',
    desc:         '5条人机 · 速度较快 · AI较强 · 食物较少',
    aiCount:      5,
    speedBase:    95,
    speedStep:    14,
    eatPerLevel:  7,
    foodCount:    3,
    aiMistakeRate: 0,
    color:        '#ef4444',
  },
};
