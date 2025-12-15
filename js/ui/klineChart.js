import { SCREEN_WIDTH } from '../render';
import { COLORS, drawCartoonCard, roundRect } from './theme';

/**
 * K线图渲染组件（卡通风格）
 */
export default class KLineChart {
  constructor(options = {}) {
    this.x = options.x || 15;
    this.y = options.y || 110;
    this.width = options.width || SCREEN_WIDTH - 30;
    this.height = options.height || 260;
    this.maxKLines = options.maxKLines || 30;
    
    this.padding = {
      top: 25,
      bottom: 25,
      left: 10,
      right: 55,
    };
    
    this.klineWidth = 8;
    this.klineGap = 3;
  }

  render(ctx, klineData, currentPrice, tradeHistory = []) {
    this.drawBackground(ctx);
    this.drawGrid(ctx);
    
    if (klineData.length === 0) {
      this.drawNoData(ctx);
      return;
    }
    
    const { minPrice, maxPrice } = this.calculatePriceRange(klineData, currentPrice, tradeHistory);
    this.drawKLines(ctx, klineData, minPrice, maxPrice);
    this.drawTradeMarkers(ctx, klineData, tradeHistory, minPrice, maxPrice);
    this.drawCurrentPriceLine(ctx, currentPrice, minPrice, maxPrice, klineData);
    this.drawPriceScale(ctx, minPrice, maxPrice);
  }

  drawBackground(ctx) {
    // 卡通风格 K线图背景
    // 阴影
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    roundRect(ctx, this.x + 4, this.y + 4, this.width, this.height, 12);
    ctx.fill();
    
    // 主体背景 - 深黑色
    ctx.fillStyle = '#0D0D14';
    roundRect(ctx, this.x, this.y, this.width, this.height, 12);
    ctx.fill();
    
    // 粗边框
    ctx.strokeStyle = '#2A2A3E';
    ctx.lineWidth = 3;
    roundRect(ctx, this.x, this.y, this.width, this.height, 12);
    ctx.stroke();
  }

  drawGrid(ctx) {
    const chartLeft = this.x + this.padding.left;
    const chartRight = this.x + this.width - this.padding.right;
    const chartTop = this.y + this.padding.top;
    const chartBottom = this.y + this.height - this.padding.bottom;
    
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    
    // 水平线
    for (let i = 0; i <= 4; i++) {
      const y = chartTop + (chartBottom - chartTop) * i / 4;
      ctx.beginPath();
      ctx.moveTo(chartLeft, y);
      ctx.lineTo(chartRight, y);
      ctx.stroke();
    }
    
    // 垂直线
    for (let i = 0; i <= 5; i++) {
      const x = chartLeft + (chartRight - chartLeft) * i / 5;
      ctx.beginPath();
      ctx.moveTo(x, chartTop);
      ctx.lineTo(x, chartBottom);
      ctx.stroke();
    }
    
    ctx.setLineDash([]);
  }

  calculatePriceRange(klineData, currentPrice, tradeHistory = []) {
    let minPrice = currentPrice;
    let maxPrice = currentPrice;
    
    klineData.forEach(kline => {
      minPrice = Math.min(minPrice, kline.low);
      maxPrice = Math.max(maxPrice, kline.high);
    });
    
    // 也考虑交易点位的价格
    tradeHistory.forEach(trade => {
      minPrice = Math.min(minPrice, trade.price);
      maxPrice = Math.max(maxPrice, trade.price);
    });
    
    const range = maxPrice - minPrice;
    const margin = Math.max(range * 0.1, 0.5);
    
    return {
      minPrice: minPrice - margin,
      maxPrice: maxPrice + margin,
    };
  }

  drawKLines(ctx, klineData, minPrice, maxPrice) {
    const chartLeft = this.x + this.padding.left;
    const chartRight = this.x + this.width - this.padding.right;
    const chartTop = this.y + this.padding.top;
    const chartBottom = this.y + this.height - this.padding.bottom;
    
    const chartHeight = chartBottom - chartTop;
    const priceRange = maxPrice - minPrice;
    
    const displayData = klineData.slice(-this.maxKLines);
    const klineCount = displayData.length;
    const totalWidth = chartRight - chartLeft;
    const actualKLineWidth = Math.min(
      this.klineWidth,
      (totalWidth - this.klineGap * klineCount) / klineCount
    );
    const actualGap = (totalWidth - actualKLineWidth * klineCount) / (klineCount + 1);
    
    displayData.forEach((kline, index) => {
      const x = chartLeft + actualGap + (actualKLineWidth + actualGap) * index;
      const isUp = kline.close >= kline.open;
      
      // 中国股市惯例：红涨绿跌
      const upColor = '#E74C3C';   // 红色 - 上涨
      const downColor = '#2ECC71'; // 绿色 - 下跌
      const color = isUp ? upColor : downColor;
      
      const priceToY = (price) => {
        return chartTop + (1 - (price - minPrice) / priceRange) * chartHeight;
      };
      
      const openY = priceToY(kline.open);
      const closeY = priceToY(kline.close);
      const highY = priceToY(kline.high);
      const lowY = priceToY(kline.low);
      
      // 影线
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + actualKLineWidth / 2, highY);
      ctx.lineTo(x + actualKLineWidth / 2, lowY);
      ctx.stroke();
      
      // 实体（带圆角）
      ctx.fillStyle = color;
      const bodyTop = Math.min(openY, closeY);
      const bodyHeight = Math.max(Math.abs(closeY - openY), 2);
      roundRect(ctx, x, bodyTop, actualKLineWidth, bodyHeight, 2);
      ctx.fill();
    });
  }

  drawCurrentPriceLine(ctx, currentPrice, minPrice, maxPrice, klineData) {
    const chartLeft = this.x + this.padding.left;
    const chartRight = this.x + this.width - this.padding.right;
    const chartTop = this.y + this.padding.top;
    const chartBottom = this.y + this.height - this.padding.bottom;
    
    const chartHeight = chartBottom - chartTop;
    const priceRange = maxPrice - minPrice;
    const priceY = chartTop + (1 - (currentPrice - minPrice) / priceRange) * chartHeight;
    
    const startPrice = klineData.length > 0 ? klineData[0].open : currentPrice;
    const isUp = currentPrice >= startPrice;
    const color = isUp ? COLORS.money : COLORS.danger;
    
    // 虚线
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(chartLeft, priceY);
    ctx.lineTo(chartRight, priceY);
    ctx.stroke();
    ctx.setLineDash([]);
    
    // 价格标签
    const labelWidth = 50;
    const labelHeight = 22;
    ctx.fillStyle = color;
    roundRect(ctx, chartRight + 3, priceY - labelHeight / 2, labelWidth, labelHeight, 4);
    ctx.fill();
    
    ctx.fillStyle = COLORS.textLight;
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(currentPrice.toFixed(2), chartRight + 3 + labelWidth / 2, priceY);
  }

  drawPriceScale(ctx, minPrice, maxPrice) {
    const chartRight = this.x + this.width - this.padding.right;
    const chartTop = this.y + this.padding.top;
    const chartBottom = this.y + this.height - this.padding.bottom;
    const chartHeight = chartBottom - chartTop;
    
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '10px Arial';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    
    for (let i = 0; i <= 4; i++) {
      const y = chartTop + chartHeight * i / 4;
      const price = maxPrice - (maxPrice - minPrice) * i / 4;
      ctx.fillText(price.toFixed(1), chartRight + 5, y);
    }
  }

  /**
   * 绘制交易点位标记
   */
  drawTradeMarkers(ctx, klineData, tradeHistory, minPrice, maxPrice) {
    if (!tradeHistory || tradeHistory.length === 0) return;
    
    const chartLeft = this.x + this.padding.left;
    const chartRight = this.x + this.width - this.padding.right;
    const chartTop = this.y + this.padding.top;
    const chartBottom = this.y + this.height - this.padding.bottom;
    const chartHeight = chartBottom - chartTop;
    const priceRange = maxPrice - minPrice;
    
    const displayData = klineData.slice(-this.maxKLines);
    const klineCount = displayData.length;
    const totalWidth = chartRight - chartLeft;
    const actualKLineWidth = Math.min(
      this.klineWidth,
      (totalWidth - this.klineGap * klineCount) / klineCount
    );
    const actualGap = (totalWidth - actualKLineWidth * klineCount) / (klineCount + 1);
    
    // 游戏总时间（用于计算K线索引）
    const gameTime = 60;
    
    tradeHistory.forEach((trade) => {
      // 根据剩余时间计算是第几根K线
      const elapsedTime = gameTime - trade.time;
      const klineIndex = Math.floor(elapsedTime);
      
      // 检查是否在显示范围内
      const startIndex = klineData.length - this.maxKLines;
      const displayIndex = klineIndex - Math.max(0, startIndex);
      
      if (displayIndex < 0 || displayIndex >= displayData.length) return;
      
      // 计算X坐标（在对应K线的中心位置）
      const x = chartLeft + actualGap + (actualKLineWidth + actualGap) * displayIndex + actualKLineWidth / 2;
      
      // 计算Y坐标
      const y = chartTop + (1 - (trade.price - minPrice) / priceRange) * chartHeight;
      
      const isBuy = trade.type === 'BUY';
      
      // 绘制标记
      this.drawTradeMarker(ctx, x, y, isBuy);
    });
  }

  /**
   * 绘制单个交易标记（消息气泡样式）
   */
  drawTradeMarker(ctx, x, y, isBuy) {
    ctx.save();
    
    const bubbleWidth = 18;
    const bubbleHeight = 16;
    const tailHeight = 6;
    const radius = 4;
    
    // 买入在价格点下方，卖出在价格点上方
    const bubbleY = isBuy ? y + tailHeight : y - tailHeight - bubbleHeight;
    const bubbleX = x - bubbleWidth / 2;
    
    // 颜色配置
    const bgColor = isBuy ? '#E74C3C' : '#2ECC71'; // 买入红色，卖出绿色
    const borderColor = isBuy ? '#C0392B' : '#27AE60';
    const textColor = '#FFFFFF';
    
    // 发光效果
    ctx.shadowColor = bgColor;
    ctx.shadowBlur = 6;
    
    // 绘制气泡主体
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.moveTo(bubbleX + radius, bubbleY);
    ctx.lineTo(bubbleX + bubbleWidth - radius, bubbleY);
    ctx.quadraticCurveTo(bubbleX + bubbleWidth, bubbleY, bubbleX + bubbleWidth, bubbleY + radius);
    ctx.lineTo(bubbleX + bubbleWidth, bubbleY + bubbleHeight - radius);
    ctx.quadraticCurveTo(bubbleX + bubbleWidth, bubbleY + bubbleHeight, bubbleX + bubbleWidth - radius, bubbleY + bubbleHeight);
    ctx.lineTo(bubbleX + radius, bubbleY + bubbleHeight);
    ctx.quadraticCurveTo(bubbleX, bubbleY + bubbleHeight, bubbleX, bubbleY + bubbleHeight - radius);
    ctx.lineTo(bubbleX, bubbleY + radius);
    ctx.quadraticCurveTo(bubbleX, bubbleY, bubbleX + radius, bubbleY);
    ctx.closePath();
    ctx.fill();
    
    // 绘制尖角（指向价格点）
    ctx.beginPath();
    if (isBuy) {
      // 买入：尖角朝上
      ctx.moveTo(x - 4, bubbleY);
      ctx.lineTo(x, y);
      ctx.lineTo(x + 4, bubbleY);
    } else {
      // 卖出：尖角朝下
      ctx.moveTo(x - 4, bubbleY + bubbleHeight);
      ctx.lineTo(x, y);
      ctx.lineTo(x + 4, bubbleY + bubbleHeight);
    }
    ctx.closePath();
    ctx.fill();
    
    // 边框
    ctx.shadowBlur = 0;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.5;
    
    // 气泡边框
    ctx.beginPath();
    ctx.moveTo(bubbleX + radius, bubbleY);
    ctx.lineTo(bubbleX + bubbleWidth - radius, bubbleY);
    ctx.quadraticCurveTo(bubbleX + bubbleWidth, bubbleY, bubbleX + bubbleWidth, bubbleY + radius);
    ctx.lineTo(bubbleX + bubbleWidth, bubbleY + bubbleHeight - radius);
    ctx.quadraticCurveTo(bubbleX + bubbleWidth, bubbleY + bubbleHeight, bubbleX + bubbleWidth - radius, bubbleY + bubbleHeight);
    ctx.lineTo(bubbleX + radius, bubbleY + bubbleHeight);
    ctx.quadraticCurveTo(bubbleX, bubbleY + bubbleHeight, bubbleX, bubbleY + bubbleHeight - radius);
    ctx.lineTo(bubbleX, bubbleY + radius);
    ctx.quadraticCurveTo(bubbleX, bubbleY, bubbleX + radius, bubbleY);
    ctx.closePath();
    ctx.stroke();
    
    // 绘制字母 B/S
    ctx.fillStyle = textColor;
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isBuy ? 'B' : 'S', x, bubbleY + bubbleHeight / 2);
    
    // 绘制小圆点标记价格位置
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fillStyle = bgColor;
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    ctx.restore();
  }

  drawNoData(ctx) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('等待行情数据...', this.x + this.width / 2, this.y + this.height / 2);
  }
}
