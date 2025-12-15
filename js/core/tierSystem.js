/**
 * 档位系统配置
 * 档位根据局外资产判定，板块决定局内难度
 */

// 档位配置 - 根据局外总资产判定（用于展示玩家身份）
export const TIERS = {
  NOVICE: {
    id: 'NOVICE',
    name: '小白',
    minFund: 0,              // 0元起
    maxFund: 100000,         // 10万以下
    color: '#58D68D',        // 小白绿
    description: '初入股市',
    icon: '🌱',
  },
  RETAIL: {
    id: 'RETAIL',
    name: '散户',
    minFund: 100000,         // 10万起
    maxFund: 5000000,        // 500万以下
    color: '#5DADE2',        // 散户蓝
    description: '小有积蓄',
    icon: '🧑‍💼',
  },
  HOTMONEY: {
    id: 'HOTMONEY',
    name: '游资',
    minFund: 5000000,        // 500万起
    maxFund: 1000000000,     // 10亿以下
    color: '#AF7AC5',        // 游资紫
    description: '资金雄厚',
    icon: '🎯',
  },
  INSTITUTION: {
    id: 'INSTITUTION',
    name: '机构',
    minFund: 1000000000,     // 10亿起
    maxFund: Infinity,       // 无上限
    color: '#F5B041',        // 机构橙
    description: '呼风唤雨',
    icon: '🏦',
  },
};

// 板块配置 - 决定局内难度（波动率）
export const SECTORS = {
  BLUECHIP: {
    id: 'BLUECHIP',
    name: '蓝筹板块',
    volatility: 0.05,        // 波动率 5%
    color: '#3498DB',        // 蓝色
    description: '大盘股，走势稳健',
    icon: '🏢',
    multiplier: 1.0,         // 收益倍数
  },
  GROWTH: {
    id: 'GROWTH',
    name: '成长板块',
    volatility: 0.10,        // 波动率 12%
    color: '#2ECC71',        // 绿色
    description: '科技股，机会与风险并存',
    icon: '📈',
    multiplier: 1.5,
  },
  CONCEPT: {
    id: 'CONCEPT',
    name: '题材板块',
    volatility: 0.20,        // 波动率 20%
    color: '#E74C3C',        // 红色
    description: '热点概念，波动剧烈',
    icon: '🔥',
    multiplier: 2.0,
  },
  MONSTER: {
    id: 'MONSTER',
    name: '妖股板块',
    volatility: 0.30,        // 波动率 30%
    color: '#9B59B6',        // 紫色
    description: '妖股横行，暴涨暴跌',
    icon: '👹',
    multiplier: 3.0,
  },
};

// 板块顺序
export const SECTOR_ORDER = ['BLUECHIP', 'GROWTH', 'CONCEPT', 'MONSTER'];

// 星级评价配置
export const STAR_RATINGS = [
  { stars: 3, minRate: 0.20, label: '三星', color: '#FFD700' },  // 20%以上
  { stars: 2, minRate: 0.10, label: '二星', color: '#C0C0C0' },  // 10%以上
  { stars: 1, minRate: 0.05, label: '一星', color: '#CD7F32' },  // 5%以上
  { stars: 0, minRate: -Infinity, label: '无星', color: '#666666' },
];

/**
 * 根据收益率获取星级评价
 * @param {number} profitRate - 收益率
 * @returns {Object} 星级配置对象
 */
export function getStarRating(profitRate) {
  for (const rating of STAR_RATINGS) {
    if (profitRate >= rating.minRate) {
      return rating;
    }
  }
  return STAR_RATINGS[STAR_RATINGS.length - 1];
}

// 档位顺序数组
export const TIER_ORDER = ['NOVICE', 'RETAIL', 'HOTMONEY', 'INSTITUTION'];

/**
 * 根据档位ID获取档位配置
 * @param {string} tierId - 档位ID
 * @returns {Object} 档位配置对象
 */
export function getTierById(tierId) {
  return TIERS[tierId] || TIERS.NOVICE;
}

/**
 * 根据资产获取对应档位
 * @param {number} totalFund - 总资产
 * @returns {Object} 档位配置对象
 */
export function getTierByFund(totalFund) {
  for (const tierId of [...TIER_ORDER].reverse()) {
    const tier = TIERS[tierId];
    if (totalFund >= tier.minFund) {
      return tier;
    }
  }
  return TIERS.NOVICE;
}

/**
 * 根据板块ID获取板块配置
 * @param {string} sectorId - 板块ID
 * @returns {Object} 板块配置对象
 */
export function getSectorById(sectorId) {
  return SECTORS[sectorId] || SECTORS.BLUECHIP;
}

/**
 * 格式化金额显示
 * @param {number} amount - 金额
 * @returns {string} 格式化后的金额字符串
 */
export function formatMoney(amount) {
  if (amount >= 100000000) {
    return (amount / 100000000).toFixed(2) + '亿';
  } else if (amount >= 10000) {
    return (amount / 10000).toFixed(2) + '万';
  }
  return amount.toFixed(2);
}

/**
 * 格式化百分比显示
 * @param {number} rate - 比率（小数形式）
 * @returns {string} 格式化后的百分比字符串
 */
export function formatPercent(rate) {
  return (rate * 100).toFixed(2) + '%';
}

