import Emitter from '../libs/tinyemitter';
import { SCREEN_WIDTH, SCREEN_HEIGHT } from '../render';
import { formatMoney, formatPercent, getTierByFund } from '../core/tierSystem';
import { COLORS, drawCartoonCard, drawCartoonButton, drawStar, drawCoin, roundRect } from '../ui/theme';
import soundManager from '../audio/soundManager';

/**
 * 结算场景
 * 显示游戏结果和收益数据
 */
export default class ResultScene extends Emitter {
  constructor() {
    super();
    
    this.databus = null;
    this.animationProgress = 0;
    this.animationDuration = 1500;
    this.startTime = 0;
    
    // 按钮区域
    this.playAgainBtn = {
      x: SCREEN_WIDTH / 2 - 100,
      y: SCREEN_HEIGHT - 170,
      width: 200,
      height: 50,
      pressed: false,
    };
    
    this.backBtn = {
      x: SCREEN_WIDTH / 2 - 100,
      y: SCREEN_HEIGHT - 105,
      width: 200,
      height: 50,
      pressed: false,
    };
  }

  setDataBus(databus) {
    this.databus = databus;
  }

  init() {
    this.animationProgress = 0;
    this.startTime = Date.now();
    this.soundPlayed = false;
  }

  isPointInRect(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.width &&
           y >= rect.y && y <= rect.y + rect.height;
  }

  onTouchStart(x, y) {
    if (this.animationProgress < 1) return false;
    
    if (this.isPointInRect(x, y, this.playAgainBtn)) {
      this.playAgainBtn.pressed = true;
      soundManager.playClick();
      return true;
    }
    if (this.isPointInRect(x, y, this.backBtn)) {
      this.backBtn.pressed = true;
      soundManager.playClick();
      return true;
    }
    return false;
  }

  onTouchEnd(x, y) {
    if (this.playAgainBtn.pressed) {
      this.playAgainBtn.pressed = false;
      if (this.isPointInRect(x, y, this.playAgainBtn)) {
        this.emit('playAgain');
        return true;
      }
    }
    if (this.backBtn.pressed) {
      this.backBtn.pressed = false;
      if (this.isPointInRect(x, y, this.backBtn)) {
        this.emit('backToMenu');
        return true;
      }
    }
    return false;
  }

  onTouchCancel() {
    this.playAgainBtn.pressed = false;
    this.backBtn.pressed = false;
  }

  update() {
    const elapsed = Date.now() - this.startTime;
    this.animationProgress = Math.min(1, elapsed / this.animationDuration);
    
    // 在动画进行到一定程度时播放结算音效
    if (!this.soundPlayed && this.animationProgress > 0.3 && this.databus) {
      this.soundPlayed = true;
      const profit = this.databus.profit || 0;
      const profitRate = this.databus.profitRate || 0;
      
      if (profitRate >= 0.2) {
        // 大盈利（≥20%）
        soundManager.playBigProfit();
      } else if (profit > 0) {
        // 普通盈利
        soundManager.playProfit();
      } else if (profitRate <= -0.2) {
        // 大亏损（≤-20%）
        soundManager.playBigLoss();
      } else if (profit < 0) {
        // 普通亏损
        soundManager.playLoss();
      } else {
        // 不赚不亏
        soundManager.playGameEnd();
      }
    }
  }

  render(ctx) {
    this.renderBackground(ctx);
    this.renderResult(ctx);
    this.renderDetails(ctx);
    
    if (this.animationProgress >= 1) {
      this.renderButtons(ctx);
    }
  }

  renderBackground(ctx) {
    // 科技感深蓝渐变背景
    const gradient = ctx.createLinearGradient(0, 0, 0, SCREEN_HEIGHT);
    gradient.addColorStop(0, '#0a1628');
    gradient.addColorStop(0.5, '#0d2847');
    gradient.addColorStop(1, '#0a1628');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    
    // 根据盈亏添加装饰效果
    if (this.databus?.profit > 0) {
      // 金币雨效果（避开灵动岛）
      for (let i = 0; i < 8; i++) {
        const x = 50 + (i * (SCREEN_WIDTH - 100) / 7);
        const y = 70 + Math.sin(i + this.animationProgress * 3) * 15;
        drawCoin(ctx, x, y, 10 + (i % 3) * 2);
      }
    }
  }

  renderResult(ctx) {
    if (!this.databus) return;
    
    const progress = this.animationProgress;
    const isProfit = this.databus.profit > 0;
    const stars = this.databus.starRating?.stars || 0;
    
    ctx.globalAlpha = progress;
    
    // 结果卡片（避开灵动岛）
    const cardY = 100;
    drawCartoonCard(ctx, 25, cardY, SCREEN_WIDTH - 50, 160, {
      bgColor: COLORS.bgCard,
      borderColor: isProfit ? COLORS.money : COLORS.danger,
      borderWidth: 4,
      radius: 20,
    });
    
    // 星星
    const starY = cardY + 40;
    for (let i = 0; i < 3; i++) {
      const delay = i * 0.15;
      const starProgress = Math.max(0, Math.min(1, (progress - delay) / 0.3));
      if (starProgress > 0) {
        const x = SCREEN_WIDTH / 2 - 50 + i * 50;
        const scale = 0.5 + starProgress * 0.5;
        drawStar(ctx, x, starY, 18 * scale, i < stars);
      }
    }
    
    // 标题
    const title = isProfit ? '🎉 恭喜赚钱!' : (this.databus.profit === 0 ? '😐 不赚不亏' : '😢 亏损了');
    ctx.fillStyle = isProfit ? COLORS.money : COLORS.danger;
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, SCREEN_WIDTH / 2, cardY + 85);
    
    // 板块信息
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '14px Arial';
    const sectorIcon = this.databus.currentSector?.icon || '';
    const sectorName = this.databus.currentSector?.name || '';
    ctx.fillText(`${sectorIcon} ${sectorName} 交易完成`, SCREEN_WIDTH / 2, cardY + 120);
    
    ctx.globalAlpha = 1;
  }

  renderDetails(ctx) {
    if (!this.databus) return;
    
    const progress = Math.min(1, this.animationProgress * 1.5);
    const isProfit = this.databus.profit >= 0;
    
    ctx.globalAlpha = progress;
    
    // 收益详情卡片
    const cardY = 280;
    drawCartoonCard(ctx, 25, cardY, SCREEN_WIDTH - 50, 140, {
      bgColor: COLORS.bgCard,
      borderColor: COLORS.goldDark,
    });
    
    // 收益金额
    const animatedProfit = this.databus.profit * progress;
    ctx.fillStyle = isProfit ? COLORS.money : COLORS.danger;
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const sign = animatedProfit >= 0 ? '+' : '';
    ctx.fillText(`${sign}¥${formatMoney(Math.abs(animatedProfit))}`, SCREEN_WIDTH / 2, cardY + 40);
    
    // 收益率
    const animatedRate = this.databus.profitRate * progress;
    ctx.font = '18px Arial';
    ctx.fillText(`${animatedRate >= 0 ? '+' : ''}${formatPercent(animatedRate)}`, SCREEN_WIDTH / 2, cardY + 75);
    
    // 分隔线
    ctx.strokeStyle = COLORS.goldDark;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(50, cardY + 100);
    ctx.lineTo(SCREEN_WIDTH - 50, cardY + 100);
    ctx.stroke();
    
    // 携带资金信息
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '13px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('携带资金', 45, cardY + 120);
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.textPrimary;
    ctx.fillText(`¥${formatMoney(this.databus.carryFund)}`, SCREEN_WIDTH - 45, cardY + 120);
    
    // 星级说明卡片
    const starCardY = cardY + 160;
    drawCartoonCard(ctx, 25, starCardY, SCREEN_WIDTH - 50, 80, {
      bgColor: '#FFF8DC',
      borderColor: COLORS.star,
    });
    
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('⭐ 星级: ≥5%=1星  ≥10%=2星  ≥20%=3星', SCREEN_WIDTH / 2, starCardY + 25);
    
    const stars = this.databus.starRating?.stars || 0;
    ctx.fillStyle = COLORS.star;
    ctx.font = 'bold 24px Arial';
    ctx.fillText(`本局获得 ${'⭐'.repeat(stars)}${stars === 0 ? '无星' : ''}`, SCREEN_WIDTH / 2, starCardY + 55);
    
    // 当前总资产卡片
    const assetCardY = starCardY + 100;
    const currentTier = this.databus.getCurrentTier();
    
    drawCartoonCard(ctx, 25, assetCardY, SCREEN_WIDTH - 50, 70, {
      bgColor: '#E8F5E9',
      borderColor: currentTier.color,
    });
    
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('当前总资产', SCREEN_WIDTH / 2, assetCardY + 22);
    
    ctx.fillStyle = currentTier.color;
    ctx.font = 'bold 26px Arial';
    ctx.fillText(`¥${formatMoney(this.databus.outsideFund)}`, SCREEN_WIDTH / 2, assetCardY + 50);
    
    // 身份档位提示
    ctx.font = '14px Arial';
    ctx.fillText(`${currentTier.icon} ${currentTier.name}`, SCREEN_WIDTH / 2 + 100, assetCardY + 50);
    
    ctx.globalAlpha = 1;
  }

  renderButtons(ctx) {
    // 再来一局
    drawCartoonButton(ctx, this.playAgainBtn.x, this.playAgainBtn.y, 
      this.playAgainBtn.width, this.playAgainBtn.height, {
        bgColor: COLORS.money,
        borderColor: COLORS.moneyDark,
        text: '🔄 再来一局',
        fontSize: 18,
        pressed: this.playAgainBtn.pressed,
      });
    
    // 返回主菜单
    drawCartoonButton(ctx, this.backBtn.x, this.backBtn.y,
      this.backBtn.width, this.backBtn.height, {
        bgColor: '#6C7A89',
        borderColor: '#4B5562',
        text: '🏠 返回主菜单',
        fontSize: 16,
        pressed: this.backBtn.pressed,
      });
  }
}
