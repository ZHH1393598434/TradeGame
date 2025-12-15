/**
 * 股价生成引擎
 * 使用几何布朗运动模型生成随机但真实的股价波动
 */

/**
 * 生成标准正态分布随机数（Box-Muller变换）
 * @returns {number} 标准正态分布随机数
 */
function randomNormal() {
  const u1 = Math.random();
  const u2 = Math.random();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * K线数据结构
 */
export class KLineData {
  constructor(open, high, low, close, time) {
    this.open = open;     // 开盘价
    this.high = high;     // 最高价
    this.low = low;       // 最低价
    this.close = close;   // 收盘价
    this.time = time;     // 时间戳
  }
}

/**
 * 股价生成引擎类
 */
export default class StockEngine {
  constructor(options = {}) {
    // 初始价格
    this.initialPrice = options.initialPrice || 100;
    // 波动率（每秒波动率，如0.05表示每秒最大波动5%）
    this.volatility = options.volatility || 0.05;
    
    // 随机生成初始趋势方向和强度
    // 这样每局游戏行情走势都不同，有涨有跌
    this.generateRandomTrend();
    
    // 当前价格
    this.currentPrice = this.initialPrice;
    // K线数据历史
    this.klineHistory = [];
    // 每根K线的时间步长（秒）
    this.timeStep = options.timeStep || 1;
    // 累计时间
    this.elapsedTime = 0;
    // 当前K线的分钟数据
    this.currentKLine = null;
    // 帧间隔（毫秒）
    this.frameInterval = 1000 / 60;
    // 上次更新时间
    this.lastUpdateTime = 0;
    // 累计帧内时间
    this.accumulatedTime = 0;
    // 每秒内的价格采样数量
    this.samplesPerSecond = 10;
    // 当前秒内的采样
    this.currentSamples = [];
  }

  /**
   * 生成随机趋势
   * 每局游戏的行情走势是随机的
   */
  generateRandomTrend() {
    // 随机决定趋势方向：35%牛市，35%熊市，30%震荡
    const rand = Math.random();
    
    // 基础漂移强度（每秒漂移率，约为波动率的10%-30%）
    const baseDrift = this.volatility * 0.15;
    
    if (rand < 0.35) {
      // 牛市：正向漂移
      this.drift = baseDrift * (0.5 + Math.random() * 0.5);
      this.trendType = 'bull';
    } else if (rand < 0.7) {
      // 熊市：负向漂移
      this.drift = -baseDrift * (0.5 + Math.random() * 0.5);
      this.trendType = 'bear';
    } else {
      // 震荡市：微弱漂移
      this.drift = (Math.random() - 0.5) * baseDrift * 0.3;
      this.trendType = 'sideways';
    }
    
    // 趋势变化计时器（用于中途可能的趋势反转）
    this.trendChangeTimer = 0;
    this.nextTrendChange = 15 + Math.random() * 20; // 15-35秒后可能变化
  }
  
  /**
   * 可能改变趋势方向（让行情更有变化）
   */
  maybeChangeTrend(elapsedSeconds) {
    this.trendChangeTimer += elapsedSeconds;
    
    // 到达变化时间点，有50%概率改变趋势
    if (this.trendChangeTimer >= this.nextTrendChange) {
      this.trendChangeTimer = 0;
      this.nextTrendChange = 10 + Math.random() * 15;
      
      if (Math.random() < 0.5) {
        // 趋势反转或减弱
        const oldDrift = this.drift;
        if (Math.random() < 0.3) {
          // 完全反转
          this.drift = -oldDrift * (0.5 + Math.random() * 0.5);
        } else {
          // 减弱或加强
          this.drift = oldDrift * (0.3 + Math.random() * 1.4);
        }
      }
    }
  }

  /**
   * 设置波动率（用于切换档位）
   * @param {number} volatility - 波动率
   */
  setVolatility(volatility) {
    this.volatility = volatility;
  }

  /**
   * 重置引擎
   */
  reset() {
    this.currentPrice = this.initialPrice;
    this.klineHistory = [];
    this.elapsedTime = 0;
    this.currentKLine = null;
    this.lastUpdateTime = 0;
    this.accumulatedTime = 0;
    this.currentSamples = [];
    this.trendChangeTimer = 0;
    // 重新生成随机趋势
    this.generateRandomTrend();
  }

  /**
   * 计算下一个价格
   * 波动率为每秒波动率，单次变化为1/10每秒波动率
   * 
   * 重要：添加波动率拖累补偿，防止股价系统性下跌
   * 原理：乘法运算中，+10%和-10%不对称（100×1.1×0.9=99）
   * 补偿公式：μ_补偿 = σ²/2
   * 
   * @param {number} dt - 时间步长（秒）
   * @returns {number} 新价格
   */
  calculateNextPrice(dt) {
    // 检查是否需要改变趋势
    this.maybeChangeTrend(dt);
    
    // 单次波动率 = 每秒波动率 / 10（因为每秒采样10次）
    const singleVolatility = this.volatility / 10;
    
    // 生成标准正态分布随机数
    const epsilon = randomNormal();
    
    // 波动率拖累补偿：σ²/2（抵消乘法运算的不对称性）
    const volatilityDragCompensation = (singleVolatility * singleVolatility) / 2;
    
    // 趋势项：漂移率 × 时间步长 + 波动率拖累补偿
    const driftTerm = this.drift * dt + volatilityDragCompensation;
    
    // 波动项：单次波动率 × 随机数
    const diffusionTerm = singleVolatility * epsilon;
    
    // 计算价格变化率
    const changeRate = driftTerm + diffusionTerm;
    
    // 限制单次最大变化为单次波动率的2倍（防止极端值）
    const maxChangeRate = singleVolatility * 2;
    const clampedChangeRate = Math.max(-maxChangeRate, Math.min(maxChangeRate, changeRate));
    
    // 更新价格
    const priceChange = this.currentPrice * clampedChangeRate;
    this.currentPrice = Math.max(0.01, this.currentPrice + priceChange);
    
    return this.currentPrice;
  }

  /**
   * 更新引擎（每帧调用）
   * @param {number} deltaTime - 帧间隔时间（毫秒）
   * @returns {Object|null} 如果生成了新K线则返回，否则返回null
   */
  update(deltaTime) {
    this.accumulatedTime += deltaTime;
    
    // 每100ms采样一次价格
    const sampleInterval = 1000 / this.samplesPerSecond;
    
    while (this.accumulatedTime >= sampleInterval) {
      this.accumulatedTime -= sampleInterval;
      
      // 计算新价格（dt为秒）
      const dt = sampleInterval / 1000;
      const newPrice = this.calculateNextPrice(dt);
      
      this.currentSamples.push(newPrice);
      this.elapsedTime += dt;
    }

    // 每秒生成一根K线
    if (this.currentSamples.length >= this.samplesPerSecond) {
      const samples = this.currentSamples.splice(0, this.samplesPerSecond);
      const kline = this.generateKLineFromSamples(samples);
      this.klineHistory.push(kline);
      return kline;
    }

    return null;
  }

  /**
   * 从价格样本生成K线
   * @param {Array} samples - 价格样本数组
   * @returns {KLineData} K线数据
   */
  generateKLineFromSamples(samples) {
    if (samples.length === 0) {
      return new KLineData(
        this.currentPrice,
        this.currentPrice,
        this.currentPrice,
        this.currentPrice,
        this.elapsedTime
      );
    }

    const open = samples[0];
    const close = samples[samples.length - 1];
    const high = Math.max(...samples);
    const low = Math.min(...samples);

    return new KLineData(open, high, low, close, this.elapsedTime);
  }

  /**
   * 获取最新K线数据
   * @returns {KLineData|null}
   */
  getLatestKLine() {
    if (this.klineHistory.length === 0) return null;
    return this.klineHistory[this.klineHistory.length - 1];
  }

  /**
   * 获取当前实时价格
   * @returns {number}
   */
  getCurrentPrice() {
    return this.currentPrice;
  }

  /**
   * 获取所有K线历史
   * @returns {Array<KLineData>}
   */
  getKLineHistory() {
    return this.klineHistory;
  }

  /**
   * 获取价格变化百分比（相对于初始价格）
   * @returns {number}
   */
  getPriceChangePercent() {
    return (this.currentPrice - this.initialPrice) / this.initialPrice;
  }
}

