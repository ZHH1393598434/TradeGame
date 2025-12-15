import { getTierById, getTierByFund, getSectorById, getStarRating, TIERS, SECTORS } from './core/tierSystem';

let instance;

// 游戏场景枚举
export const SCENE = {
  MENU: 'MENU',       // 主菜单
  GAME: 'GAME',       // 游戏中
  RESULT: 'RESULT',   // 结算
};

// 本地存储key
const STORAGE_KEY = 'trade_game_data';

// 初始局外资产（新玩家）
const INITIAL_FUND = 50000; // 5万

/**
 * 全局状态管理器
 * 负责管理游戏的所有状态数据
 */
export default class DataBus {
  // ============ 局外数据（持久化）============
  outsideFund = INITIAL_FUND;   // 局外总资产
  totalGames = 0;               // 总局数
  totalProfitRate = 0;          // 累计收益率（用于计算平均）
  totalFundPlayed = 0;          // 累计资金盘（用于计算平均）
  totalStars = 0;               // 累计星数
  gameHistory = [];             // 历史记录（最近20局）

  // ============ 局内数据 ============
  currentScene = SCENE.MENU;    // 当前场景
  carryFund = 0;                // 本局携带资金
  currentSector = null;         // 当前选择的板块
  cash = 0;                     // 当前现金
  position = 0;                 // 当前持仓（股数）
  avgCost = 0;                  // 持仓均价
  currentPrice = 0;             // 当前股价
  klineData = [];               // K线数据
  
  // 游戏状态
  frame = 0;                    // 当前帧数
  gameTime = 60;                // 游戏时长（秒）
  remainingTime = 60;           // 剩余时间（秒）
  isGameOver = false;           // 游戏是否结束
  
  // 结算数据
  finalValue = 0;               // 最终资产价值
  profit = 0;                   // 盈亏金额
  profitRate = 0;               // 盈亏比例
  starRating = null;            // 星级评价

  constructor() {
    // 单例模式
    if (instance) return instance;
    instance = this;

    // 加载本地存储数据
    this.loadData();
  }

  /**
   * 从本地存储加载数据
   */
  loadData() {
    try {
      const data = wx.getStorageSync(STORAGE_KEY);
      if (data) {
        this.outsideFund = data.outsideFund || INITIAL_FUND;
        this.totalGames = data.totalGames || 0;
        this.totalProfitRate = data.totalProfitRate || 0;
        this.totalFundPlayed = data.totalFundPlayed || 0;
        this.totalStars = data.totalStars || 0;
        this.gameHistory = data.gameHistory || [];
      }
    } catch (e) {
      console.error('加载数据失败:', e);
    }
  }

  /**
   * 保存数据到本地存储
   */
  saveData() {
    try {
      wx.setStorageSync(STORAGE_KEY, {
        outsideFund: this.outsideFund,
        totalGames: this.totalGames,
        totalProfitRate: this.totalProfitRate,
        totalFundPlayed: this.totalFundPlayed,
        totalStars: this.totalStars,
        gameHistory: this.gameHistory,
      });
    } catch (e) {
      console.error('保存数据失败:', e);
    }
  }

  /**
   * 获取当前档位（根据局外资产）
   */
  getCurrentTier() {
    return getTierByFund(this.outsideFund);
  }

  /**
   * 获取平均收益率
   */
  getAverageProfitRate() {
    if (this.totalGames === 0) return 0;
    return this.totalProfitRate / this.totalGames;
  }

  /**
   * 获取平均资金盘
   */
  getAverageFundSize() {
    if (this.totalGames === 0) return 0;
    return this.totalFundPlayed / this.totalGames;
  }

  /**
   * 获取平均星数
   */
  getAverageStars() {
    if (this.totalGames === 0) return 0;
    return this.totalStars / this.totalGames;
  }

  /**
   * 开始新的一局游戏
   * @param {number} carryFund - 携带资金
   * @param {string} sectorId - 板块ID
   */
  startGame(carryFund, sectorId) {
    // 验证携带资金不超过局外资产
    this.carryFund = Math.min(carryFund, this.outsideFund);
    
    // 从局外资产扣除携带资金
    this.outsideFund -= this.carryFund;
    
    // 设置当前板块
    this.currentSector = getSectorById(sectorId);
    
    // 初始化局内数据
    this.cash = this.carryFund;
    this.position = 0;
    this.avgCost = 0;
    this.currentPrice = 100; // 初始股价100
    this.klineData = [];
    
    // 初始化游戏状态
    this.frame = 0;
    this.remainingTime = this.gameTime;
    this.isGameOver = false;
    
    // 保存数据（扣除携带资金）
    this.saveData();
    
    // 切换到游戏场景
    this.currentScene = SCENE.GAME;
  }

  /**
   * 更新剩余时间
   * @param {number} deltaTime - 时间增量（秒）
   */
  updateTime(deltaTime) {
    this.remainingTime -= deltaTime;
    if (this.remainingTime <= 0) {
      this.remainingTime = 0;
      this.endGame();
    }
  }

  /**
   * 结束游戏，进行结算
   */
  endGame() {
    if (this.isGameOver) return;
    
    this.isGameOver = true;
    
    // 计算最终资产价值（现金 + 持仓市值）
    const positionValue = this.position * this.currentPrice;
    this.finalValue = this.cash + positionValue;
    
    // 计算盈亏
    this.profit = this.finalValue - this.carryFund;
    this.profitRate = this.profit / this.carryFund;
    
    // 计算星级评价
    this.starRating = getStarRating(this.profitRate);
    
    // 将结算资金返还到局外资产
    this.outsideFund += this.finalValue;
    
    // 更新统计数据
    this.totalGames++;
    this.totalProfitRate += this.profitRate;
    this.totalFundPlayed += this.carryFund;
    this.totalStars += this.starRating.stars;
    
    // 添加到历史记录（保留最近20局）
    this.gameHistory.unshift({
      carryFund: this.carryFund,
      finalValue: this.finalValue,
      profit: this.profit,
      profitRate: this.profitRate,
      stars: this.starRating.stars,
      sectorName: this.currentSector.name,
      tierName: this.getCurrentTier().name,
      timestamp: Date.now(),
    });
    if (this.gameHistory.length > 20) {
      this.gameHistory.pop();
    }
    
    // 保存数据
    this.saveData();
    
    // 切换到结算场景
    this.currentScene = SCENE.RESULT;
  }

  /**
   * 返回主菜单
   */
  backToMenu() {
    this.currentScene = SCENE.MENU;
  }

  /**
   * 获取持仓市值
   */
  getPositionValue() {
    return this.position * this.currentPrice;
  }

  /**
   * 获取总资产
   */
  getTotalAsset() {
    return this.cash + this.getPositionValue();
  }

  /**
   * 获取当前盈亏率
   */
  getCurrentProfitRate() {
    return (this.getTotalAsset() - this.carryFund) / this.carryFund;
  }

  /**
   * 获取持仓盈亏
   */
  getPositionProfit() {
    if (this.position === 0) return 0;
    return (this.currentPrice - this.avgCost) * this.position;
  }

  /**
   * 获取持仓盈亏率
   */
  getPositionProfitRate() {
    if (this.position === 0 || this.avgCost === 0) return 0;
    return (this.currentPrice - this.avgCost) / this.avgCost;
  }

  /**
   * 重置游戏数据（用于测试或重新开始）
   */
  resetAll() {
    this.outsideFund = INITIAL_FUND;
    this.totalGames = 0;
    this.totalProfitRate = 0;
    this.totalFundPlayed = 0;
    this.totalStars = 0;
    this.gameHistory = [];
    this.currentScene = SCENE.MENU;
    this.saveData();
  }
}
