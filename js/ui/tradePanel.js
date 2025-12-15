import Emitter from '../libs/tinyemitter';
import { SCREEN_WIDTH, SCREEN_HEIGHT } from '../render';
import { formatMoney, formatPercent } from '../core/tierSystem';
import { COLORS, drawCartoonCard, drawCartoonButton, roundRect } from './theme';

/**
 * 交易面板组件（卡通风格）
 */
export default class TradePanel extends Emitter {
  constructor(options = {}) {
    super();
    
    this.x = options.x || 15;
    this.y = options.y || SCREEN_HEIGHT - 210;
    this.width = options.width || SCREEN_WIDTH - 30;
    this.height = options.height || 195;
    
    this.buttonHeight = 48;
    this.buttonGap = 8;
    
    this.databus = null;
    this.createButtons();
  }

  setDataBus(databus) {
    this.databus = databus;
  }

  createButtons() {
    const btnWidth = (this.width - this.buttonGap * 4) / 3;
    const buyY = this.y + 55;
    const sellY = buyY + this.buttonHeight + this.buttonGap;
    
    // 买入按钮
    this.buyButtons = [
      { id: 'buy_25', x: this.x + this.buttonGap, y: buyY, width: btnWidth, height: this.buttonHeight, text: '买25%', pressed: false },
      { id: 'buy_50', x: this.x + this.buttonGap * 2 + btnWidth, y: buyY, width: btnWidth, height: this.buttonHeight, text: '买50%', pressed: false },
      { id: 'buy_100', x: this.x + this.buttonGap * 3 + btnWidth * 2, y: buyY, width: btnWidth, height: this.buttonHeight, text: '全买', pressed: false },
    ];
    
    // 卖出按钮
    this.sellButtons = [
      { id: 'sell_25', x: this.x + this.buttonGap, y: sellY, width: btnWidth, height: this.buttonHeight, text: '卖25%', pressed: false },
      { id: 'sell_50', x: this.x + this.buttonGap * 2 + btnWidth, y: sellY, width: btnWidth, height: this.buttonHeight, text: '卖50%', pressed: false },
      { id: 'sell_100', x: this.x + this.buttonGap * 3 + btnWidth * 2, y: sellY, width: btnWidth, height: this.buttonHeight, text: '全卖', pressed: false },
    ];
    
    this.allButtons = [...this.buyButtons, ...this.sellButtons];
  }

  isPointInButton(x, y, btn) {
    return x >= btn.x && x <= btn.x + btn.width &&
           y >= btn.y && y <= btn.y + btn.height;
  }

  onTouchStart(x, y) {
    for (const btn of this.allButtons) {
      if (this.isPointInButton(x, y, btn)) {
        btn.pressed = true;
        return true;
      }
    }
    return false;
  }

  onTouchEnd(x, y) {
    for (const btn of this.allButtons) {
      if (btn.pressed) {
        btn.pressed = false;
        if (this.isPointInButton(x, y, btn)) {
          this.emit('trade', btn.id);
          return true;
        }
      }
    }
    return false;
  }

  onTouchCancel() {
    this.allButtons.forEach(btn => btn.pressed = false);
  }

  update() {
    if (!this.databus) return;
    
    const canBuy = this.databus.cash > 0 && !this.databus.isGameOver;
    const canSell = this.databus.position > 0 && !this.databus.isGameOver;
    
    this.buyButtons.forEach(btn => btn.enabled = canBuy);
    this.sellButtons.forEach(btn => btn.enabled = canSell);
  }

  render(ctx) {
    // 面板背景
    drawCartoonCard(ctx, this.x, this.y, this.width, this.height, {
      bgColor: COLORS.bgCard,
      borderColor: COLORS.goldDark,
      radius: 16,
    });
    
    // 账户信息标题（去除emoji）
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('账户', this.x + 15, this.y + 20);
    
    // 现金
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '12px Arial';
    ctx.fillText('现金', this.x + 15, this.y + 40);
    ctx.fillStyle = COLORS.money;
    ctx.font = 'bold 12px Arial';
    ctx.fillText(`¥${formatMoney(this.databus?.cash || 0)}`, this.x + 50, this.y + 40);
    
    // 持仓
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '12px Arial';
    const posX = this.x + this.width / 2 - 20;
    ctx.fillText('持仓', posX, this.y + 40);
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = 'bold 12px Arial';
    const posValue = this.databus?.getPositionValue() || 0;
    ctx.fillText(`${this.databus?.position || 0}股(¥${formatMoney(posValue)})`, posX + 35, this.y + 40);
    
    // 盈亏
    const profitRate = this.databus?.getCurrentProfitRate() || 0;
    const isProfit = profitRate >= 0;
    ctx.textAlign = 'right';
    ctx.fillStyle = isProfit ? COLORS.money : COLORS.danger;
    ctx.font = 'bold 14px Arial';
    ctx.fillText(`${isProfit ? '+' : ''}${formatPercent(profitRate)}`, this.x + this.width - 15, this.y + 30);
    
    // 渲染买入按钮
    this.buyButtons.forEach(btn => {
      const enabled = btn.enabled !== false;
      drawCartoonButton(ctx, btn.x, btn.y, btn.width, btn.height, {
        bgColor: enabled ? COLORS.money : '#95A5A6',
        borderColor: enabled ? COLORS.moneyDark : '#7F8C8D',
        text: btn.text,
        fontSize: 15,
        pressed: btn.pressed,
        radius: 12,
      });
    });
    
    // 渲染卖出按钮
    this.sellButtons.forEach(btn => {
      const enabled = btn.enabled !== false;
      drawCartoonButton(ctx, btn.x, btn.y, btn.width, btn.height, {
        bgColor: enabled ? COLORS.danger : '#95A5A6',
        borderColor: enabled ? COLORS.dangerDark : '#7F8C8D',
        text: btn.text,
        fontSize: 15,
        pressed: btn.pressed,
        radius: 12,
      });
    });
    
    // 底部提示 - 板块信息（去除emoji）
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '11px Arial';
    ctx.textAlign = 'center';
    const sectorName = this.databus?.currentSector?.name || '';
    ctx.fillText(sectorName, this.x + this.width / 2, this.y + this.height - 12);
  }
}
