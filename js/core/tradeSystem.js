/**
 * 交易系统
 * 处理买入、卖出操作（无手续费）
 */

// 交易结果类型
export const TRADE_RESULT = {
  SUCCESS: 'SUCCESS',
  INSUFFICIENT_FUND: 'INSUFFICIENT_FUND',    // 资金不足
  INSUFFICIENT_POSITION: 'INSUFFICIENT_POSITION',  // 持仓不足
  INVALID_AMOUNT: 'INVALID_AMOUNT',          // 无效数量
  GAME_OVER: 'GAME_OVER',                    // 游戏已结束
};

// 交易记录
export class TradeRecord {
  constructor(type, price, shares, amount, time) {
    this.type = type;       // 'BUY' 或 'SELL'
    this.price = price;     // 成交价格
    this.shares = shares;   // 成交股数
    this.amount = amount;   // 成交金额
    this.time = time;       // 成交时间
  }
}

/**
 * 交易系统类
 */
export default class TradeSystem {
  constructor(databus) {
    this.databus = databus;
    // 交易记录历史
    this.tradeHistory = [];
    // 最小交易金额
    this.minTradeAmount = 100;
  }

  /**
   * 重置交易系统
   */
  reset() {
    this.tradeHistory = [];
  }

  /**
   * 计算可买入最大股数
   * @param {number} price - 当前价格
   * @returns {number}
   */
  getMaxBuyShares(price) {
    const availableCash = this.databus.cash;
    return Math.floor(availableCash / price);
  }

  /**
   * 买入股票
   * @param {number} shares - 买入股数（如果为0或undefined，表示全仓买入）
   * @returns {Object} 交易结果
   */
  buy(shares) {
    // 检查游戏状态
    if (this.databus.isGameOver) {
      return { success: false, result: TRADE_RESULT.GAME_OVER, message: '游戏已结束' };
    }

    const price = this.databus.currentPrice;
    
    // 如果没有指定股数，计算最大可买入股数
    if (!shares || shares <= 0) {
      shares = this.getMaxBuyShares(price);
    }

    // 检查是否可以买入
    if (shares <= 0) {
      return { success: false, result: TRADE_RESULT.INVALID_AMOUNT, message: '买入数量无效' };
    }

    // 计算交易金额
    const tradeAmount = shares * price;

    // 检查资金是否充足
    if (tradeAmount > this.databus.cash) {
      // 尝试调整买入数量
      shares = this.getMaxBuyShares(price);
      if (shares <= 0) {
        return { success: false, result: TRADE_RESULT.INSUFFICIENT_FUND, message: '资金不足' };
      }
    }

    // 重新计算最终交易
    const finalAmount = shares * price;

    // 更新持仓均价
    const currentPositionValue = this.databus.position * this.databus.avgCost;
    const newPositionValue = currentPositionValue + finalAmount;
    const newPosition = this.databus.position + shares;
    this.databus.avgCost = newPosition > 0 ? newPositionValue / newPosition : 0;

    // 更新账户数据
    this.databus.cash -= finalAmount;
    this.databus.position = newPosition;

    // 记录交易
    const record = new TradeRecord(
      'BUY',
      price,
      shares,
      finalAmount,
      this.databus.remainingTime
    );
    this.tradeHistory.push(record);

    return {
      success: true,
      result: TRADE_RESULT.SUCCESS,
      message: '买入成功',
      shares,
      price,
      amount: finalAmount,
    };
  }

  /**
   * 按百分比买入
   * @param {number} percent - 百分比（0-1）
   * @returns {Object} 交易结果
   */
  buyByPercent(percent) {
    const price = this.databus.currentPrice;
    const maxShares = this.getMaxBuyShares(price);
    const shares = Math.floor(maxShares * percent);
    return this.buy(shares);
  }

  /**
   * 卖出股票
   * @param {number} shares - 卖出股数（如果为0或undefined，表示全仓卖出）
   * @returns {Object} 交易结果
   */
  sell(shares) {
    // 检查游戏状态
    if (this.databus.isGameOver) {
      return { success: false, result: TRADE_RESULT.GAME_OVER, message: '游戏已结束' };
    }

    const price = this.databus.currentPrice;
    
    // 如果没有指定股数，卖出全部持仓
    if (!shares || shares <= 0) {
      shares = this.databus.position;
    }

    // 检查是否有持仓
    if (this.databus.position <= 0) {
      return { success: false, result: TRADE_RESULT.INSUFFICIENT_POSITION, message: '没有持仓' };
    }

    // 检查卖出数量是否超过持仓
    if (shares > this.databus.position) {
      shares = this.databus.position;
    }

    // 计算交易金额
    const tradeAmount = shares * price;

    // 更新账户数据
    this.databus.cash += tradeAmount;
    this.databus.position -= shares;

    // 如果清仓，重置均价
    if (this.databus.position === 0) {
      this.databus.avgCost = 0;
    }

    // 记录交易
    const record = new TradeRecord(
      'SELL',
      price,
      shares,
      tradeAmount,
      this.databus.remainingTime
    );
    this.tradeHistory.push(record);

    return {
      success: true,
      result: TRADE_RESULT.SUCCESS,
      message: '卖出成功',
      shares,
      price,
      amount: tradeAmount,
    };
  }

  /**
   * 按百分比卖出
   * @param {number} percent - 百分比（0-1）
   * @returns {Object} 交易结果
   */
  sellByPercent(percent) {
    const shares = Math.floor(this.databus.position * percent);
    return this.sell(shares);
  }

  /**
   * 获取交易历史
   * @returns {Array<TradeRecord>}
   */
  getTradeHistory() {
    return this.tradeHistory;
  }

  /**
   * 获取交易统计
   * @returns {Object}
   */
  getTradeStats() {
    const buyCount = this.tradeHistory.filter(t => t.type === 'BUY').length;
    const sellCount = this.tradeHistory.filter(t => t.type === 'SELL').length;
    
    return {
      totalTrades: this.tradeHistory.length,
      buyCount,
      sellCount,
    };
  }
}

