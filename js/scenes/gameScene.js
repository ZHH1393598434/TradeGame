import Emitter from '../libs/tinyemitter';
import { SCREEN_WIDTH, SCREEN_HEIGHT } from '../render';
import KLineChart from '../ui/klineChart';
import TradePanel from '../ui/tradePanel';
import StockEngine from '../core/stockEngine';
import TradeSystem from '../core/tradeSystem';
import { formatMoney, formatPercent } from '../core/tierSystem';
import { COLORS, drawCartoonCard, drawCoin, drawArrow, roundRect } from '../ui/theme';
import soundManager from '../audio/soundManager';

/**
 * 游戏主场景
 * 玩家在这里进行交易操作
 */
// 安全区域顶部偏移（留出灵动岛空间）
const SAFE_AREA_TOP = 50;

export default class GameScene extends Emitter {
  constructor() {
    super();
    
    this.databus = null;
    this.stockEngine = null;
    this.tradeSystem = null;
    
    this.klineChart = new KLineChart({
      x: 15,
      y: SAFE_AREA_TOP + 105,
      width: SCREEN_WIDTH - 30,
      height: 280,
    });
    
    this.tradePanel = new TradePanel({
      x: 15,
      y: SCREEN_HEIGHT - 220,
    });
    
    this.tradePanel.on('trade', this.handleTrade.bind(this));
    
    this.lastTime = 0;
    this.message = null;
    this.messageTimer = 0;
    
    // 倒计时音效状态
    this.lastSecond = -1;
    this.tickPlayed = new Set();
  }

  setDataBus(databus) {
    this.databus = databus;
    this.tradePanel.setDataBus(databus);
  }

  init() {
    if (!this.databus) return;
    
    // 使用板块的波动率
    const volatility = this.databus.currentSector?.volatility || 0.1;
    
    this.stockEngine = new StockEngine({
      initialPrice: 100,
      volatility,
    });
    
    this.tradeSystem = new TradeSystem(this.databus);
    this.databus.currentPrice = 100;
    this.databus.klineData = [];
    this.lastTime = Date.now();
    this.message = null;
    this.messageTimer = 0;
    
    // 重置倒计时音效状态
    this.lastSecond = -1;
    this.tickPlayed = new Set();
  }

  handleTrade(btnId) {
    if (!this.tradeSystem || this.databus.isGameOver) return;
    
    let result;
    const isBuy = btnId.startsWith('buy');
    switch (btnId) {
      case 'buy_25': result = this.tradeSystem.buyByPercent(0.25); break;
      case 'buy_50': result = this.tradeSystem.buyByPercent(0.5); break;
      case 'buy_100': result = this.tradeSystem.buy(); break;
      case 'sell_25': result = this.tradeSystem.sellByPercent(0.25); break;
      case 'sell_50': result = this.tradeSystem.sellByPercent(0.5); break;
      case 'sell_100': result = this.tradeSystem.sell(); break;
      default: return;
    }
    
    this.showMessage(result.message, result.success);
    if (result.success) {
      // 播放买入/卖出音效
      if (isBuy) {
        soundManager.playBuy();
      } else {
        soundManager.playSell();
      }
      wx.vibrateShort({ type: 'light' });
    } else {
      soundManager.playError();
    }
  }

  showMessage(text, isSuccess) {
    this.message = { text, isSuccess, alpha: 1 };
    this.messageTimer = 1500;
  }

  onTouchStart(x, y) {
    return this.tradePanel.onTouchStart(x, y);
  }

  onTouchEnd(x, y) {
    return this.tradePanel.onTouchEnd(x, y);
  }

  onTouchCancel() {
    this.tradePanel.onTouchCancel();
  }

  update() {
    if (!this.databus || !this.stockEngine) return;
    
    const now = Date.now();
    const deltaTime = now - this.lastTime;
    this.lastTime = now;
    
    if (!this.databus.isGameOver) {
      this.databus.updateTime(deltaTime / 1000);
      
      // 倒计时音效
      const currentSecond = Math.ceil(this.databus.remainingTime);
      if (currentSecond !== this.lastSecond && currentSecond > 0) {
        this.lastSecond = currentSecond;
        
        if (currentSecond <= 5) {
          // 最后5秒警告音效
          soundManager.playWarningTick();
        } else if (currentSecond <= 10) {
          // 最后10秒滴答声
          soundManager.playTick();
        }
      }
    }
    
    const newKLine = this.stockEngine.update(deltaTime);
    if (newKLine) {
      this.databus.klineData.push(newKLine);
      // 新K线生成音效
      soundManager.playNewKLine();
    }
    this.databus.currentPrice = this.stockEngine.getCurrentPrice();
    
    this.tradePanel.update();
    
    if (this.messageTimer > 0) {
      this.messageTimer -= deltaTime;
      if (this.messageTimer <= 0) {
        this.message = null;
      } else if (this.messageTimer < 500) {
        this.message.alpha = this.messageTimer / 500;
      }
    }
    
    if (this.databus.isGameOver) {
      this.emit('gameOver');
    }
  }

  render(ctx) {
    this.renderBackground(ctx);
    this.renderTopBar(ctx);
    // 传递交易历史给K线图，显示买卖点位
    const tradeHistory = this.tradeSystem?.getTradeHistory() || [];
    this.klineChart.render(ctx, this.databus?.klineData || [], this.databus?.currentPrice || 100, tradeHistory);
    this.tradePanel.render(ctx);
    this.renderMessage(ctx);
    
    if (this.databus?.isGameOver) {
      this.renderGameOverOverlay(ctx);
    }
  }

  renderBackground(ctx) {
    // 卡通风格天蓝色渐变背景
    const gradient = ctx.createLinearGradient(0, 0, 0, SCREEN_HEIGHT);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(0.5, '#B0E0E6');
    gradient.addColorStop(1, '#E6F3FF');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    
    // 装饰云朵
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    this.drawCloud(ctx, SCREEN_WIDTH - 60, 80, 0.6);
    this.drawCloud(ctx, 30, SCREEN_HEIGHT - 100, 0.5);
  }
  
  drawCloud(ctx, x, y, scale) {
    ctx.beginPath();
    ctx.arc(x, y, 18 * scale, 0, Math.PI * 2);
    ctx.arc(x + 22 * scale, y - 8 * scale, 22 * scale, 0, Math.PI * 2);
    ctx.arc(x + 45 * scale, y, 18 * scale, 0, Math.PI * 2);
    ctx.arc(x + 22 * scale, y + 5 * scale, 14 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  renderTopBar(ctx) {
    if (!this.databus) return;
    
    const topY = SAFE_AREA_TOP;
    
    // 顶栏背景 - 卡通风格
    // 使用浅米色背景，粗深蓝边框
    ctx.fillStyle = '#FDF5E6'; // OldLace 米色
    roundRect(ctx, 10, topY, SCREEN_WIDTH - 20, 95, 12);
    ctx.fill();
    
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // 倒计时
    const seconds = Math.ceil(this.databus.remainingTime);
    const isUrgent = seconds <= 10;
    
    // 倒计时圆圈位置
    const timerY = topY + 48;
    
    ctx.beginPath();
    ctx.arc(SCREEN_WIDTH / 2, timerY, 35, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // 进度弧
    const progress = this.databus.remainingTime / this.databus.gameTime;
    ctx.beginPath();
    ctx.arc(SCREEN_WIDTH / 2, timerY, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.strokeStyle = isUrgent ? COLORS.danger : COLORS.tierNovice; // 绿/红
    ctx.lineWidth = 6;
    ctx.stroke();
    
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(seconds.toString(), SCREEN_WIDTH / 2, timerY + 2);
    
    // 左侧：股价
    const priceChangeRate = this.stockEngine?.getPriceChangePercent() || 0;
    const isPriceUp = priceChangeRate >= 0;
    
    // 标签
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('当前股价', 25, topY + 25);
    
    // 价格（鲜艳大字）
    ctx.fillStyle = isPriceUp ? COLORS.money : COLORS.danger;
    ctx.font = 'bold 26px Arial';
    // 描边
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 3;
    ctx.strokeText(`¥${this.databus.currentPrice.toFixed(2)}`, 25, topY + 55);
    ctx.fillText(`¥${this.databus.currentPrice.toFixed(2)}`, 25, topY + 55);
    
    // 涨跌幅
    drawArrow(ctx, 25, topY + 70, 12, isPriceUp);
    ctx.font = 'bold 14px Arial';
    ctx.fillText(`${isPriceUp ? '+' : ''}${formatPercent(priceChangeRate)}`, 42, topY + 80);
    
    // 右侧：盈亏
    const profitRate = this.databus.getCurrentProfitRate();
    const isProfit = profitRate >= 0;
    
    // 收益率（鲜艳大字）
    ctx.textAlign = 'right';
    ctx.fillStyle = isProfit ? COLORS.money : COLORS.danger;
    ctx.font = 'bold 26px Arial';
    // 描边
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 3;
    ctx.strokeText(`${isProfit ? '+' : ''}${formatPercent(profitRate)}`, SCREEN_WIDTH - 25, topY + 55);
    ctx.fillText(`${isProfit ? '+' : ''}${formatPercent(profitRate)}`, SCREEN_WIDTH - 25, topY + 55);
    
    const totalAsset = this.databus.getTotalAsset();
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '12px Arial';
    ctx.fillText(`¥${formatMoney(totalAsset)}`, SCREEN_WIDTH - 25, topY + 80);
    
    // 板块标识（去除emoji）
    const sectorName = this.databus.currentSector?.name || '';
    ctx.fillStyle = this.databus.currentSector?.color || COLORS.textPrimary;
    ctx.font = 'bold 12px Arial';
    ctx.fillText(sectorName, SCREEN_WIDTH - 25, topY + 25);
  }

  renderMessage(ctx) {
    if (!this.message) return;
    
    const { text, isSuccess, alpha } = this.message;
    
    ctx.globalAlpha = alpha;
    
    // 消息气泡
    const msgWidth = 180;
    const msgHeight = 50;
    const msgX = (SCREEN_WIDTH - msgWidth) / 2;
    const msgY = SCREEN_HEIGHT / 2 - 80;
    
    ctx.fillStyle = isSuccess ? COLORS.money : COLORS.danger;
    roundRect(ctx, msgX, msgY, msgWidth, msgHeight, 25);
    ctx.fill();
    
    // 高光
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    roundRect(ctx, msgX + 5, msgY + 5, msgWidth - 10, 15, 10);
    ctx.fill();
    
    ctx.fillStyle = COLORS.textLight;
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, SCREEN_WIDTH / 2, msgY + msgHeight / 2);
    
    ctx.globalAlpha = 1;
  }

  renderGameOverOverlay(ctx) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    
    // 结束提示卡片
    const cardWidth = 200;
    const cardHeight = 100;
    const cardX = (SCREEN_WIDTH - cardWidth) / 2;
    const cardY = (SCREEN_HEIGHT - cardHeight) / 2;
    
    drawCartoonCard(ctx, cardX, cardY, cardWidth, cardHeight, {
      bgColor: COLORS.bgCard,
      borderColor: COLORS.gold,
    });
    
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('时间到!', SCREEN_WIDTH / 2, cardY + 40);
    
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '14px Arial';
    ctx.fillText('正在结算...', SCREEN_WIDTH / 2, cardY + 70);
  }
}
