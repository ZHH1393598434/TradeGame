import Emitter from '../libs/tinyemitter';
import { SCREEN_WIDTH, SCREEN_HEIGHT } from '../render';
import { TIERS, SECTORS, SECTOR_ORDER, formatPercent, formatMoney, getTierByFund } from '../core/tierSystem';
import { COLORS, drawCartoonCard, drawCartoonButton, drawStar, drawDecorativeBorder, roundRect } from '../ui/theme';
import soundManager from '../audio/soundManager';

// 视图状态
const VIEW = {
  HOME: 'HOME',
  SELECT_FUND: 'SELECT_FUND',     // 选择携带资金
  SELECT_SECTOR: 'SELECT_SECTOR', // 选择板块
};

// 滑动条配置
const SLIDER_CONFIG = {
  minRatio: 0.1,   // 最小10%
  maxRatio: 1.0,   // 最大100%
  step: 0.05,      // 步进5%
};

// 加载背景图片
const bgImage = wx.createImage();
bgImage.src = 'res/img/bg.png';

// 加载Logo图片
const logoImage = wx.createImage();
logoImage.src = 'res/img/logo.png';

/**
 * 主菜单场景
 */
export default class MenuScene extends Emitter {
  constructor() {
    super();
    
    this.databus = null;
    this.currentView = VIEW.HOME;
    this.bgLoaded = false;
    this.logoLoaded = false;
    
    // 选择状态
    this.selectedFundRatio = 0.5; // 默认50%
    this.selectedSector = 'BLUECHIP'; // 默认蓝筹板块
    
    // 滑动条状态
    this.sliderDragging = false;
    this.slider = {
      x: 40,
      y: 270,  // 滑动条卡片Y位置
      width: SCREEN_WIDTH - 80,
      height: 130,
    };
    
    // 监听图片加载完成
    bgImage.onload = () => {
      this.bgLoaded = true;
    };
    logoImage.onload = () => {
      this.logoLoaded = true;
    };
    
    // 首页按钮
    this.startGameBtn = {
      x: SCREEN_WIDTH / 2 - 120,
      y: SCREEN_HEIGHT / 2 + 80,
      width: 240,
      height: 65,
      pressed: false,
    };
    
    this.historyBtn = {
      x: SCREEN_WIDTH / 2 - 100,
      y: SCREEN_HEIGHT / 2 + 165,
      width: 200,
      height: 50,
      pressed: false,
    };
    
    this.howToPlayBtn = {
      x: SCREEN_WIDTH / 2 - 100,
      y: SCREEN_HEIGHT / 2 + 230,
      width: 200,
      height: 50,
      pressed: false,
    };
    
    // 通用按钮
    this.backBtn = {
      x: 20,
      y: 60,
      width: 80,
      height: 36,
      pressed: false,
    };
    
    this.nextBtn = {
      x: SCREEN_WIDTH / 2 - 110,
      y: SCREEN_HEIGHT - 100,
      width: 220,
      height: 58,
      pressed: false,
    };
    
    // 板块选择按钮
    this.sectorButtons = [];
    this.initSectorButtons();
    
    // 弹窗状态
    this.showHistory = false;
    this.showHowToPlay = false;
    this.showRecharge = false;
    
    // 充值按钮（方形小按钮）
    this.rechargeBtn = {
      x: SCREEN_WIDTH - 42,
      y: 60,
      width: 22,
      height: 22,
      pressed: false,
    };
    
    // 充值选项
    this.rechargeOptions = [
      { amount: 10000, label: '1万', color: '#4CAF50' },
      { amount: 50000, label: '5万', color: '#2196F3' },
      { amount: 100000, label: '10万', color: '#9C27B0' },
      { amount: 500000, label: '50万', color: '#FF9800' },
      { amount: 1000000, label: '100万', color: '#F44336' },
    ];
    
    // 动画
    this.animTime = 0;
  }

  initSectorButtons() {
    this.sectorButtons = [];
    const startY = 175;
    const btnHeight = 72; // 更紧凑
    const btnGap = 10;
    
    SECTOR_ORDER.forEach((sectorId, index) => {
      this.sectorButtons.push({
        sectorId,
        sector: SECTORS[sectorId],
        x: 20,
        y: startY + index * (btnHeight + btnGap),
        width: SCREEN_WIDTH - 40,
        height: btnHeight,
        pressed: false,
      });
    });
  }

  setDataBus(databus) {
    this.databus = databus;
  }

  isPointInRect(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.width &&
           y >= rect.y && y <= rect.y + rect.height;
  }

  isPointInCircle(x, y, circle) {
    const dx = x - circle.x;
    const dy = y - circle.y;
    return dx * dx + dy * dy <= circle.radius * circle.radius;
  }

  onTouchStart(x, y) {
    if (this.showHistory || this.showHowToPlay || this.showRecharge) {
      return true;
    }
    
    if (this.currentView === VIEW.HOME) {
      // 充值按钮
      if (this.isPointInRect(x, y, this.rechargeBtn)) {
        this.rechargeBtn.pressed = true;
        return true;
      }
      if (this.isPointInRect(x, y, this.startGameBtn)) {
        this.startGameBtn.pressed = true;
        return true;
      }
      if (this.isPointInRect(x, y, this.historyBtn)) {
        this.historyBtn.pressed = true;
        return true;
      }
      if (this.isPointInRect(x, y, this.howToPlayBtn)) {
        this.howToPlayBtn.pressed = true;
        return true;
      }
    } else if (this.currentView === VIEW.SELECT_FUND) {
      if (this.isPointInRect(x, y, this.backBtn)) {
        this.backBtn.pressed = true;
        return true;
      }
      if (this.isPointInRect(x, y, this.nextBtn)) {
        this.nextBtn.pressed = true;
        return true;
      }
      // 滑动条区域检测
      if (this.isPointInSlider(x, y)) {
        this.sliderDragging = true;
        this.updateSliderValue(x);
        return true;
      }
    } else if (this.currentView === VIEW.SELECT_SECTOR) {
      if (this.isPointInRect(x, y, this.backBtn)) {
        this.backBtn.pressed = true;
        return true;
      }
      if (this.isPointInRect(x, y, this.nextBtn)) {
        this.nextBtn.pressed = true;
        return true;
      }
      for (const btn of this.sectorButtons) {
        if (this.isPointInRect(x, y, btn)) {
          btn.pressed = true;
          return true;
        }
      }
    }
    
    return false;
  }

  onTouchMove(x, y) {
    // 滑动条拖拽
    if (this.currentView === VIEW.SELECT_FUND && this.sliderDragging) {
      const oldRatio = this.selectedFundRatio;
      this.updateSliderValue(x);
      // 值变化时播放滑动音效
      if (Math.abs(this.selectedFundRatio - oldRatio) >= 0.05) {
        soundManager.playSlide();
      }
      return true;
    }
    return false;
  }

  onTouchEnd(x, y) {
    if (this.showHistory) {
      soundManager.playPopupClose();
      this.showHistory = false;
      return true;
    }
    if (this.showHowToPlay) {
      soundManager.playPopupClose();
      this.showHowToPlay = false;
      return true;
    }
    if (this.showRecharge) {
      // 检查是否点击了充值选项
      const handled = this.handleRechargeClick(x, y);
      if (!handled) {
        soundManager.playPopupClose();
        this.showRecharge = false;
      }
      return true;
    }
    
    if (this.currentView === VIEW.HOME) {
      // 充值按钮
      if (this.rechargeBtn.pressed) {
        this.rechargeBtn.pressed = false;
        if (this.isPointInRect(x, y, this.rechargeBtn)) {
          soundManager.playClick();
          soundManager.playPopupOpen();
          this.showRecharge = true;
          return true;
        }
      }
      if (this.startGameBtn.pressed) {
        this.startGameBtn.pressed = false;
        if (this.isPointInRect(x, y, this.startGameBtn)) {
          soundManager.playClick();
          soundManager.playPageTurn();
          this.currentView = VIEW.SELECT_FUND;
          return true;
        }
      }
      if (this.historyBtn.pressed) {
        this.historyBtn.pressed = false;
        if (this.isPointInRect(x, y, this.historyBtn)) {
          soundManager.playClick();
          soundManager.playPopupOpen();
          this.showHistory = true;
          return true;
        }
      }
      if (this.howToPlayBtn.pressed) {
        this.howToPlayBtn.pressed = false;
        if (this.isPointInRect(x, y, this.howToPlayBtn)) {
          soundManager.playClick();
          soundManager.playPopupOpen();
          this.showHowToPlay = true;
          return true;
        }
      }
    } else if (this.currentView === VIEW.SELECT_FUND) {
      // 结束滑动条拖拽
      if (this.sliderDragging) {
        soundManager.playSlideStop();
        this.sliderDragging = false;
        return true;
      }
      if (this.backBtn.pressed) {
        this.backBtn.pressed = false;
        if (this.isPointInRect(x, y, this.backBtn)) {
          soundManager.playCancel();
          this.currentView = VIEW.HOME;
          return true;
        }
      }
      if (this.nextBtn.pressed) {
        this.nextBtn.pressed = false;
        if (this.isPointInRect(x, y, this.nextBtn)) {
          soundManager.playSelect();
          soundManager.playPageTurn();
          this.currentView = VIEW.SELECT_SECTOR;
          return true;
        }
      }
    } else if (this.currentView === VIEW.SELECT_SECTOR) {
      if (this.backBtn.pressed) {
        this.backBtn.pressed = false;
        if (this.isPointInRect(x, y, this.backBtn)) {
          soundManager.playCancel();
          this.currentView = VIEW.SELECT_FUND;
          return true;
        }
      }
      if (this.nextBtn.pressed) {
        this.nextBtn.pressed = false;
        if (this.isPointInRect(x, y, this.nextBtn)) {
          // 开始游戏！
          const carryFund = Math.floor(this.databus.outsideFund * this.selectedFundRatio);
          this.emit('startGame', carryFund, this.selectedSector);
          return true;
        }
      }
      for (const btn of this.sectorButtons) {
        if (btn.pressed) {
          btn.pressed = false;
          if (this.isPointInRect(x, y, btn)) {
            soundManager.playSectorSwitch();
            this.selectedSector = btn.sectorId;
            return true;
          }
        }
      }
    }
    
    return false;
  }

  onTouchCancel() {
    this.startGameBtn.pressed = false;
    this.historyBtn.pressed = false;
    this.howToPlayBtn.pressed = false;
    this.backBtn.pressed = false;
    this.nextBtn.pressed = false;
    this.sliderDragging = false;
    this.sectorButtons.forEach(btn => btn.pressed = false);
  }

  update(deltaTime = 16) {
    this.animTime += deltaTime;
  }

  render(ctx) {
    this.renderBackground(ctx);
    
    if (this.currentView === VIEW.HOME) {
      this.renderHomePage(ctx);
    } else if (this.currentView === VIEW.SELECT_FUND) {
      this.renderSelectFundPage(ctx);
    } else if (this.currentView === VIEW.SELECT_SECTOR) {
      this.renderSelectSectorPage(ctx);
    }
    
    if (this.showHistory) {
      this.renderHistoryPopup(ctx);
    }
    if (this.showHowToPlay) {
      this.renderHowToPlayPopup(ctx);
    }
    if (this.showRecharge) {
      this.renderRechargePopup(ctx);
    }
  }

  renderBackground(ctx) {
    if (this.currentView === VIEW.HOME && this.bgLoaded) {
      const imgRatio = bgImage.width / bgImage.height;
      const screenRatio = SCREEN_WIDTH / SCREEN_HEIGHT;
      
      let drawWidth, drawHeight, drawX, drawY;
      
      if (screenRatio > imgRatio) {
        drawWidth = SCREEN_WIDTH;
        drawHeight = SCREEN_WIDTH / imgRatio;
        drawX = 0;
        drawY = (SCREEN_HEIGHT - drawHeight) / 2;
      } else {
        drawHeight = SCREEN_HEIGHT;
        drawWidth = SCREEN_HEIGHT * imgRatio;
        drawX = (SCREEN_WIDTH - drawWidth) / 2;
        drawY = 0;
      }
      
      ctx.drawImage(bgImage, drawX, drawY, drawWidth, drawHeight);
    } else if (this.currentView === VIEW.HOME) {
      const gradient = ctx.createLinearGradient(0, 0, 0, SCREEN_HEIGHT);
      gradient.addColorStop(0, '#87CEEB');
      gradient.addColorStop(1, '#E0F4FF');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    } else {
      // 选择页面使用渐变天蓝色背景
      const gradient = ctx.createLinearGradient(0, 0, 0, SCREEN_HEIGHT);
      gradient.addColorStop(0, '#87CEEB');
      gradient.addColorStop(0.5, '#B0E0E6');
      gradient.addColorStop(1, '#E6F3FF');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
      
      // 装饰云朵
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      this.drawSimpleCloud(ctx, 30, 180, 0.8);
      this.drawSimpleCloud(ctx, SCREEN_WIDTH - 80, 350, 0.6);
      this.drawSimpleCloud(ctx, 50, SCREEN_HEIGHT - 150, 0.5);
    }
  }
  
  drawSimpleCloud(ctx, x, y, scale) {
    ctx.beginPath();
    ctx.arc(x, y, 20 * scale, 0, Math.PI * 2);
    ctx.arc(x + 25 * scale, y - 10 * scale, 25 * scale, 0, Math.PI * 2);
    ctx.arc(x + 50 * scale, y, 20 * scale, 0, Math.PI * 2);
    ctx.arc(x + 25 * scale, y + 5 * scale, 15 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // ================== 首页 ==================
  renderHomePage(ctx) {
    // 顶部状态栏 - 显示局外资产和档位
    this.renderAssetBar(ctx);
    
    // Logo
    if (this.logoLoaded) {
      const logoWidth = SCREEN_WIDTH * 0.85;
      const logoHeight = logoWidth * (logoImage.height / logoImage.width);
      const logoX = (SCREEN_WIDTH - logoWidth) / 2;
      const logoY = SCREEN_HEIGHT * 0.15;
      
      ctx.drawImage(logoImage, logoX, logoY, logoWidth, logoHeight);
    }
    
    // 按钮区域（缩小尺寸适配小屏）
    const startY = SCREEN_HEIGHT * 0.56;
    const btnWidth = SCREEN_WIDTH * 0.65;
    const btnHeight = 56;
    const btnGap = 18;
    
    this.startGameBtn.x = (SCREEN_WIDTH - btnWidth) / 2;
    this.startGameBtn.y = startY;
    this.startGameBtn.width = btnWidth;
    this.startGameBtn.height = btnHeight;
    
    this.historyBtn.x = (SCREEN_WIDTH - btnWidth) / 2;
    this.historyBtn.y = startY + btnHeight + btnGap;
    this.historyBtn.width = btnWidth;
    this.historyBtn.height = btnHeight;
    
    this.howToPlayBtn.x = (SCREEN_WIDTH - btnWidth) / 2;
    this.howToPlayBtn.y = startY + (btnHeight + btnGap) * 2;
    this.howToPlayBtn.width = btnWidth;
    this.howToPlayBtn.height = btnHeight;
    
    drawCartoonButton(ctx, this.startGameBtn.x, this.startGameBtn.y,
      this.startGameBtn.width, this.startGameBtn.height, {
        bgColor: '#FF6B6B',
        borderColor: COLORS.border,
        text: '开始游戏',
        fontSize: 24,
        pressed: this.startGameBtn.pressed,
        borderWidth: 3,
      });
    
    drawCartoonButton(ctx, this.historyBtn.x, this.historyBtn.y,
      this.historyBtn.width, this.historyBtn.height, {
        bgColor: '#4ECDC4',
        borderColor: COLORS.border,
        text: '历史战绩',
        fontSize: 20,
        pressed: this.historyBtn.pressed,
        borderWidth: 3,
      });
    
    drawCartoonButton(ctx, this.howToPlayBtn.x, this.howToPlayBtn.y,
      this.howToPlayBtn.width, this.howToPlayBtn.height, {
        bgColor: '#FFE66D',
        borderColor: COLORS.border,
        text: '玩法介绍',
        fontSize: 20,
        pressed: this.howToPlayBtn.pressed,
        borderWidth: 3,
      });
  }

  // ================== 顶部资产栏 ==================
  renderAssetBar(ctx) {
    if (!this.databus) return;
    
    const barY = 65; // 顶部留更多空间适配灵动岛
    const barHeight = 60;
    
    // 背景
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    roundRect(ctx, 10, barY, SCREEN_WIDTH - 20, barHeight, 15);
    ctx.fill();
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 3;
    ctx.stroke();
    
    const currentTier = this.databus.getCurrentTier();
    const outsideFund = this.databus.outsideFund;
    
    // 左侧：档位图标和名称（紧凑布局）
    const leftX = 25;
    ctx.font = '24px Arial';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(currentTier.icon, leftX, barY + barHeight / 2);
    
    ctx.fillStyle = currentTier.color;
    ctx.font = 'bold 16px Arial';
    ctx.fillText(currentTier.name, leftX + 35, barY + 22);
    
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '11px Arial';
    ctx.fillText(currentTier.description, leftX + 35, barY + 42);
    
    // 右侧：总资产 + 充值按钮
    const rightX = SCREEN_WIDTH - 50;
    ctx.textAlign = 'right';
    
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '11px Arial';
    ctx.fillText('总资产', rightX, barY + 18);
    
    ctx.fillStyle = '#FF6B6B';
    ctx.font = 'bold 18px Arial';
    ctx.fillText(`¥${formatMoney(outsideFund)}`, rightX, barY + 40);
    
    // 充值按钮 (+) - 方形白底小按钮，与数字同高
    const btn = this.rechargeBtn;
    btn.x = SCREEN_WIDTH - 35;
    btn.y = barY + 30; // 与数字同行
    
    // 按钮背景（白底）
    ctx.fillStyle = btn.pressed ? '#E8E8E8' : '#FFFFFF';
    roundRect(ctx, btn.x, btn.y, btn.width, btn.height, 5);
    ctx.fill();
    
    // 按钮边框
    ctx.strokeStyle = '#4CAF50';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    
    // + 号
    ctx.fillStyle = '#4CAF50';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', btn.x + btn.width / 2, btn.y + btn.height / 2);
  }

  // ================== 滑动条辅助方法 ==================
  isPointInSlider(x, y) {
    const s = this.slider;
    const sliderCardY = 270;
    const trackY = sliderCardY + 90;
    // 扩大触摸区域
    return x >= s.x - 20 && x <= s.x + s.width + 20 &&
           y >= trackY - 60 && y <= trackY + 40;
  }

  updateSliderValue(x) {
    const s = this.slider;
    // 计算位置 (0-1)
    let pos = (x - s.x) / s.width;
    pos = Math.max(0, Math.min(1, pos));
    
    // 逆映射：位置 -> 比例（与 getSliderThumbX 对应）
    let ratio;
    if (pos <= 0.5) {
      // 0-0.5 映射到 10%-50%
      ratio = 0.1 + pos / 0.5 * (0.5 - 0.1);
    } else {
      // 0.5-1 映射到 50%-100%
      ratio = 0.5 + (pos - 0.5) / 0.5 * (1.0 - 0.5);
    }
    
    // 步进对齐
    ratio = Math.round(ratio / SLIDER_CONFIG.step) * SLIDER_CONFIG.step;
    // 限制范围
    ratio = Math.max(SLIDER_CONFIG.minRatio, Math.min(SLIDER_CONFIG.maxRatio, ratio));
    this.selectedFundRatio = ratio;
  }

  getSliderThumbX() {
    const s = this.slider;
    // 分段映射：10%->0, 50%->0.5, 100%->1（让刻度标签与滑块对齐）
    let pos;
    if (this.selectedFundRatio <= 0.5) {
      // 10%-50% 映射到 0-0.5
      pos = (this.selectedFundRatio - 0.1) / (0.5 - 0.1) * 0.5;
    } else {
      // 50%-100% 映射到 0.5-1
      pos = 0.5 + (this.selectedFundRatio - 0.5) / (1.0 - 0.5) * 0.5;
    }
    return s.x + pos * s.width;
  }

  // ================== 选择携带资金页 ==================
  renderSelectFundPage(ctx) {
    // 返回按钮
    this.renderBackButton(ctx);
    
    // 标题
    ctx.save();
    ctx.font = 'bold 26px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 6;
    ctx.strokeText('选择携带资金', SCREEN_WIDTH / 2, 80);
    ctx.fillStyle = '#FF9500';
    ctx.fillText('选择携带资金', SCREEN_WIDTH / 2, 80);
    ctx.restore();
    
    // 当前总资产显示
    const totalFund = this.databus ? this.databus.outsideFund : 0;
    const carryFund = Math.floor(totalFund * this.selectedFundRatio);
    
    // 资产信息卡片
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    roundRect(ctx, 23, 123, SCREEN_WIDTH - 40, 130, 16);
    ctx.fill();
    
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, 20, 120, SCREEN_WIDTH - 40, 130, 16);
    ctx.fill();
    ctx.strokeStyle = '#E8E8E8';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // 总资产
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('可用资产', SCREEN_WIDTH / 2, 150);
    
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = 'bold 32px Arial';
    ctx.fillText(`¥${formatMoney(totalFund)}`, SCREEN_WIDTH / 2, 185);
    
    // 预计携带金额（大字显示）
    ctx.fillStyle = '#FF6B6B';
    ctx.font = 'bold 20px Arial';
    ctx.fillText(`携带 ¥${formatMoney(carryFund)}`, SCREEN_WIDTH / 2, 225);
    
    // ========== 滑动条区域 ==========
    const s = this.slider;
    const sliderCardY = 270;
    const trackY = sliderCardY + 90;
    const thumbX = this.getSliderThumbX();
    const thumbRadius = 16;
    
    // 滑动条背景卡片
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    roundRect(ctx, 23, sliderCardY + 3, SCREEN_WIDTH - 40, 130, 20);
    ctx.fill();
    
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, 20, sliderCardY, SCREEN_WIDTH - 40, 130, 20);
    ctx.fill();
    ctx.strokeStyle = '#E8E8E8';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // 滑块上方的百分比气泡
    const bubbleWidth = 70;
    const bubbleHeight = 36;
    const bubbleY = trackY - 50;
    
    // 气泡阴影
    ctx.fillStyle = 'rgba(255, 149, 0, 0.3)';
    roundRect(ctx, thumbX - bubbleWidth / 2 + 2, bubbleY + 2, bubbleWidth, bubbleHeight, 10);
    ctx.fill();
    
    // 气泡主体
    ctx.fillStyle = '#FF9500';
    roundRect(ctx, thumbX - bubbleWidth / 2, bubbleY, bubbleWidth, bubbleHeight, 10);
    ctx.fill();
    
    // 气泡小三角
    ctx.beginPath();
    ctx.moveTo(thumbX - 8, bubbleY + bubbleHeight);
    ctx.lineTo(thumbX + 8, bubbleY + bubbleHeight);
    ctx.lineTo(thumbX, bubbleY + bubbleHeight + 10);
    ctx.closePath();
    ctx.fill();
    
    // 百分比文字
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(this.selectedFundRatio * 100)}%`, thumbX, bubbleY + bubbleHeight / 2);
    
    // 滑轨背景
    ctx.fillStyle = '#E8E8E8';
    roundRect(ctx, s.x, trackY, s.width, 8, 4);
    ctx.fill();
    
    // 滑轨已选部分（渐变）
    const progressWidth = thumbX - s.x;
    if (progressWidth > 0) {
      const gradient = ctx.createLinearGradient(s.x, trackY, thumbX, trackY);
      gradient.addColorStop(0, '#FFCC80');
      gradient.addColorStop(1, '#FF9500');
      ctx.fillStyle = gradient;
      roundRect(ctx, s.x, trackY, progressWidth, 8, 4);
      ctx.fill();
    }
    
    // 滑块阴影
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.arc(thumbX + 1, trackY + 4 + 1, thumbRadius, 0, Math.PI * 2);
    ctx.fill();
    
    // 滑块主体 - 橙色圆形
    ctx.fillStyle = '#FF9500';
    ctx.beginPath();
    ctx.arc(thumbX, trackY + 4, thumbRadius, 0, Math.PI * 2);
    ctx.fill();
    
    // 滑块白色边框
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // 滑块内部白点
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(thumbX, trackY + 4, 5, 0, Math.PI * 2);
    ctx.fill();
    
    // 刻度标签（均匀分布，视觉更美观）
    const marks = [
      { ratio: 0.1, label: '10%', pos: 0 },      // 最左
      { ratio: 0.5, label: '50%', pos: 0.5 },    // 中间
      { ratio: 1.0, label: '100%', pos: 1 },     // 最右
    ];
    
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    
    marks.forEach(mark => {
      const markX = s.x + mark.pos * s.width;  // 使用 pos 让刻度均匀分布
      ctx.fillStyle = mark.ratio <= this.selectedFundRatio ? '#FF9500' : '#CCCCCC';
      ctx.fillText(mark.label, markX, trackY + 28);
    });
    
    // 下一步按钮
    this.renderNextButton(ctx, '选择板块 →');
  }

  // ================== 选择板块页 ==================
  renderSelectSectorPage(ctx) {
    // 返回按钮
    this.renderBackButton(ctx);
    
    // 标题
    ctx.save();
    ctx.font = 'bold 26px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 6;
    ctx.strokeText('选择交易板块', SCREEN_WIDTH / 2, 80);
    ctx.fillStyle = '#FF9500';
    ctx.fillText('选择交易板块', SCREEN_WIDTH / 2, 80);
    ctx.restore();
    
    // 携带资金显示
    const totalFund = this.databus ? this.databus.outsideFund : 0;
    const carryFund = Math.floor(totalFund * this.selectedFundRatio);
    
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, 20, 115, SCREEN_WIDTH - 40, 45, 12);
    ctx.fill();
    ctx.strokeStyle = '#E8E8E8';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '14px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('携带资金:', 35, 142);
    
    ctx.fillStyle = '#FF6B6B';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`¥${formatMoney(carryFund)}`, SCREEN_WIDTH - 35, 142);
    
    // 板块按钮（简洁版）
    this.sectorButtons.forEach(btn => {
      const sector = btn.sector;
      const isSelected = btn.sectorId === this.selectedSector;
      
      // 阴影
      ctx.fillStyle = 'rgba(0,0,0,0.1)';
      roundRect(ctx, btn.x + 3, btn.y + 3, btn.width, btn.height, 16);
      ctx.fill();
      
      // 主体
      ctx.fillStyle = isSelected ? '#FFFAED' : '#FFFFFF';
      roundRect(ctx, btn.x, btn.y, btn.width, btn.height, 16);
      ctx.fill();
      
      // 边框
      ctx.strokeStyle = isSelected ? sector.color : '#E8E8E8';
      ctx.lineWidth = isSelected ? 3 : 2;
      roundRect(ctx, btn.x, btn.y, btn.width, btn.height, 16);
      ctx.stroke();
      
      // 左侧颜色标识条
      ctx.fillStyle = sector.color;
      roundRect(ctx, btn.x + 12, btn.y + 15, 4, btn.height - 30, 2);
      ctx.fill();
      
      // 板块名称
      ctx.fillStyle = isSelected ? sector.color : '#333333';
      ctx.font = 'bold 18px Arial';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(sector.name, btn.x + 28, btn.y + 28);
      
      // 描述
      ctx.fillStyle = '#999999';
      ctx.font = '12px Arial';
      ctx.fillText(sector.description, btn.x + 28, btn.y + 52);
      
      // 右侧波动率
      ctx.textAlign = 'right';
      ctx.fillStyle = isSelected ? sector.color : '#666666';
      ctx.font = 'bold 16px Arial';
      ctx.fillText(`${formatPercent(sector.volatility)}`, btn.x + btn.width - 15, btn.y + btn.height / 2);
    });
    
    // 开始按钮
    this.renderNextButton(ctx, '🚀 开始交易');
  }

  // ================== 通用按钮渲染 ==================
  renderBackButton(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    roundRect(ctx, this.backBtn.x + 3, this.backBtn.y + 3, this.backBtn.width, this.backBtn.height, 20);
    ctx.fill();
    
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, this.backBtn.x, this.backBtn.y, this.backBtn.width, this.backBtn.height, 20);
    ctx.fill();
    ctx.strokeStyle = '#E0E0E0';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    ctx.fillStyle = '#666666';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← 返回', this.backBtn.x + this.backBtn.width / 2, this.backBtn.y + this.backBtn.height / 2);
  }

  renderNextButton(ctx, text) {
    const btnX = this.nextBtn.x;
    const btnY = this.nextBtn.y + (this.nextBtn.pressed ? 3 : 0);
    const btnW = this.nextBtn.width;
    const btnH = this.nextBtn.height;
    
    // 阴影
    if (!this.nextBtn.pressed) {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      roundRect(ctx, btnX + 4, btnY + 4, btnW, btnH, btnH / 2);
      ctx.fill();
    }
    
    // 渐变
    const btnGradient = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnH);
    btnGradient.addColorStop(0, '#7ED957');
    btnGradient.addColorStop(1, '#5BC236');
    ctx.fillStyle = btnGradient;
    roundRect(ctx, btnX, btnY, btnW, btnH, btnH / 2);
    ctx.fill();
    
    // 边框
    ctx.strokeStyle = '#4AA82B';
    ctx.lineWidth = 3;
    roundRect(ctx, btnX, btnY, btnW, btnH, btnH / 2);
    ctx.stroke();
    
    // 文字
    ctx.font = 'bold 22px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 4;
    ctx.strokeText(text, btnX + btnW / 2, btnY + btnH / 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(text, btnX + btnW / 2, btnY + btnH / 2);
  }

  // ================== 历史战绩弹窗 ==================
  renderHistoryPopup(ctx) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    
    const popupWidth = SCREEN_WIDTH - 40;
    const popupHeight = SCREEN_HEIGHT - 100;
    const popupX = 20;
    const popupY = 50;
    
    drawCartoonCard(ctx, popupX, popupY, popupWidth, popupHeight, {
      bgColor: '#FFF9E8',
      borderColor: COLORS.gold,
      borderWidth: 4,
      radius: 20,
    });
    
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('📊 历史战绩', SCREEN_WIDTH / 2, popupY + 40);
    
    if (this.databus) {
      const statsY = popupY + 75;
      const avgRate = this.databus.getAverageProfitRate();
      const avgFund = this.databus.getAverageFundSize();
      const hasData = this.databus.totalGames > 0;
      
      // 统计区域背景
      ctx.fillStyle = 'rgba(0,0,0,0.03)';
      roundRect(ctx, popupX + 15, statsY, popupWidth - 30, 55, 10);
      ctx.fill();
      
      const stats = [
        { label: '平均收益', value: hasData ? `${avgRate >= 0 ? '+' : ''}${formatPercent(avgRate)}` : '--', color: hasData ? (avgRate >= 0 ? COLORS.money : COLORS.danger) : '#CCCCCC' },
        { label: '平均操盘', value: hasData ? `¥${formatMoney(avgFund)}` : '--', color: hasData ? COLORS.textPrimary : '#CCCCCC' },
      ];
      
      const colWidth = (popupWidth - 30) / 2;
      stats.forEach((stat, index) => {
        const x = popupX + 15 + colWidth * index + colWidth / 2;
        
        ctx.fillStyle = COLORS.textSecondary;
        ctx.font = '11px Arial';
        ctx.fillText(stat.label, x, statsY + 18);
        
        ctx.fillStyle = stat.color;
        ctx.font = 'bold 20px Arial';
        ctx.fillText(stat.value, x, statsY + 42);
      });
      
      // 历史记录列表
      const listY = statsY + 75;
      const history = this.databus.gameHistory || [];
      
      if (history.length === 0) {
        ctx.fillStyle = COLORS.textSecondary;
        ctx.font = '16px Arial';
        ctx.fillText('暂无历史记录', SCREEN_WIDTH / 2, listY + 100);
        ctx.fillText('快去开始第一局吧！🎮', SCREEN_WIDTH / 2, listY + 135);
      } else {
        // 表头
        ctx.fillStyle = COLORS.textSecondary;
        ctx.font = 'bold 11px Arial';
        ctx.textAlign = 'left';
        ctx.fillText('板块', popupX + 25, listY);
        ctx.textAlign = 'center';
        ctx.fillText('携带资金', popupX + popupWidth * 0.38, listY);
        ctx.fillText('收益率', popupX + popupWidth * 0.62, listY);
        ctx.textAlign = 'right';
        ctx.fillText('星级', popupX + popupWidth - 25, listY);
        
        const displayHistory = history.slice(0, 10);
        displayHistory.forEach((record, index) => {
          const rowY = listY + 28 + index * 38;
          const isProfit = record.profitRate >= 0;
          
          if (index % 2 === 0) {
            ctx.fillStyle = 'rgba(0,0,0,0.03)';
            roundRect(ctx, popupX + 15, rowY - 14, popupWidth - 30, 34, 6);
            ctx.fill();
          }
          
          ctx.fillStyle = COLORS.textPrimary;
          ctx.font = '14px Arial';
          ctx.textAlign = 'left';
          ctx.fillText(record.sectorName || record.tierName, popupX + 25, rowY + 5);
          
          ctx.textAlign = 'center';
          ctx.fillStyle = COLORS.textSecondary;
          ctx.fillText(`¥${formatMoney(record.carryFund || record.fundSize)}`, popupX + popupWidth * 0.38, rowY + 5);
          
          ctx.fillStyle = isProfit ? COLORS.money : COLORS.danger;
          ctx.font = 'bold 14px Arial';
          ctx.fillText(`${isProfit ? '+' : ''}${formatPercent(record.profitRate)}`, popupX + popupWidth * 0.62, rowY + 5);
          
          ctx.textAlign = 'right';
          ctx.font = '14px Arial';
          if (record.stars > 0) {
            for (let i = 0; i < record.stars; i++) {
              drawStar(ctx, popupX + popupWidth - 60 + i * 18, rowY + 4, 7, true);
            }
          } else {
            ctx.fillStyle = COLORS.textSecondary;
            ctx.fillText('-', popupX + popupWidth - 25, rowY + 5);
          }
        });
        
        if (history.length > 10) {
          ctx.fillStyle = COLORS.textSecondary;
          ctx.font = '11px Arial';
          ctx.textAlign = 'center';
          ctx.fillText(`显示最近10局（共${history.length}局）`, SCREEN_WIDTH / 2, popupY + popupHeight - 55);
        }
      }
    }
    
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '13px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('点击任意处关闭', SCREEN_WIDTH / 2, popupY + popupHeight - 25);
  }

  // ================== 玩法介绍弹窗 ==================
  renderHowToPlayPopup(ctx) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    
    const popupWidth = SCREEN_WIDTH - 40;
    const popupHeight = 560;
    const popupX = 20;
    const popupY = (SCREEN_HEIGHT - popupHeight) / 2;
    
    drawCartoonCard(ctx, popupX, popupY, popupWidth, popupHeight, {
      bgColor: '#FFF9E8',
      borderColor: COLORS.gold,
      borderWidth: 4,
      radius: 20,
    });
    
    drawDecorativeBorder(ctx, popupX + 10, popupY + 10, popupWidth - 20, popupHeight - 20, COLORS.goldDark);
    
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎮 玩法介绍', SCREEN_WIDTH / 2, popupY + 45);
    
    const steps = [
      { icon: '1️⃣', title: '选择资金', desc: '从总资产中选择携带多少资金入场' },
      { icon: '2️⃣', title: '选择板块', desc: '不同板块有不同波动，风险收益各异' },
      { icon: '3️⃣', title: '观察行情', desc: '关注K线走势，寻找买入卖出时机' },
      { icon: '4️⃣', title: '买卖操作', desc: '低买高卖赚取差价，60秒内操作' },
      { icon: '5️⃣', title: '结算收益', desc: '盈亏计入总资产，提升身份档位' },
    ];
    
    let contentY = popupY + 85;
    
    steps.forEach((step) => {
      ctx.fillStyle = 'rgba(0,0,0,0.03)';
      roundRect(ctx, popupX + 20, contentY, popupWidth - 40, 60, 10);
      ctx.fill();
      
      ctx.font = '22px Arial';
      ctx.textAlign = 'left';
      ctx.fillText(step.icon, popupX + 30, contentY + 30);
      
      ctx.fillStyle = COLORS.textPrimary;
      ctx.font = 'bold 16px Arial';
      ctx.fillText(step.title, popupX + 65, contentY + 22);
      
      ctx.fillStyle = COLORS.textSecondary;
      ctx.font = '12px Arial';
      ctx.fillText(step.desc, popupX + 65, contentY + 44);
      
      contentY += 70;
    });
    
    // 档位说明
    contentY += 10;
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🏆 身份档位（根据总资产）', SCREEN_WIDTH / 2, contentY);
    
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '11px Arial';
    ctx.fillText('小白<10万 | 散户10-500万 | 游资500万-10亿 | 机构>10亿', SCREEN_WIDTH / 2, contentY + 22);
    
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '13px Arial';
    ctx.fillText('点击任意处关闭', SCREEN_WIDTH / 2, popupY + popupHeight - 25);
  }

  // ================== 充值弹窗 ==================
  handleRechargeClick(x, y) {
    const popupWidth = SCREEN_WIDTH - 60;
    const popupHeight = 380;
    const popupX = 30;
    const popupY = (SCREEN_HEIGHT - popupHeight) / 2;
    
    const btnWidth = (popupWidth - 60) / 2;
    const btnHeight = 55;
    const btnGap = 12;
    const startY = popupY + 80;
    
    for (let i = 0; i < this.rechargeOptions.length; i++) {
      const row = Math.floor(i / 2);
      const col = i % 2;
      const btnX = popupX + 20 + col * (btnWidth + 20);
      const btnY = startY + row * (btnHeight + btnGap);
      
      if (x >= btnX && x <= btnX + btnWidth && y >= btnY && y <= btnY + btnHeight) {
        // 充值成功！
        const option = this.rechargeOptions[i];
        if (this.databus) {
          this.databus.outsideFund += option.amount;
          this.databus.saveData();
          // 播放金币音效
          soundManager.playCoins();
          // 震动反馈
          wx.vibrateShort({ type: 'medium' });
        }
        this.showRecharge = false;
        return true;
      }
    }
    
    return false;
  }

  renderRechargePopup(ctx) {
    // 遮罩
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    
    const popupWidth = SCREEN_WIDTH - 60;
    const popupHeight = 380;
    const popupX = 30;
    const popupY = (SCREEN_HEIGHT - popupHeight) / 2;
    
    // 弹窗背景
    drawCartoonCard(ctx, popupX, popupY, popupWidth, popupHeight, {
      bgColor: '#FFFFFF',
      borderColor: '#4CAF50',
      borderWidth: 4,
      radius: 20,
    });
    
    // 标题
    ctx.fillStyle = '#4CAF50';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💰 选择充值金额', SCREEN_WIDTH / 2, popupY + 40);
    
    // 提示
    ctx.fillStyle = '#FF6B6B';
    ctx.font = '14px Arial';
    ctx.fillText('🎁 点击即送，无需付费！', SCREEN_WIDTH / 2, popupY + 65);
    
    // 充值选项按钮
    const btnWidth = (popupWidth - 60) / 2;
    const btnHeight = 55;
    const btnGap = 12;
    const startY = popupY + 95;
    
    this.rechargeOptions.forEach((option, i) => {
      const row = Math.floor(i / 2);
      const col = i % 2;
      const btnX = popupX + 20 + col * (btnWidth + 20);
      const btnY = startY + row * (btnHeight + btnGap);
      
      // 按钮阴影
      ctx.fillStyle = 'rgba(0,0,0,0.1)';
      roundRect(ctx, btnX + 3, btnY + 3, btnWidth, btnHeight, 12);
      ctx.fill();
      
      // 按钮主体
      ctx.fillStyle = option.color;
      roundRect(ctx, btnX, btnY, btnWidth, btnHeight, 12);
      ctx.fill();
      
      // 按钮边框
      ctx.strokeStyle = 'rgba(0,0,0,0.2)';
      ctx.lineWidth = 2;
      ctx.stroke();
      
      // 金额文字
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 22px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`+${option.label}`, btnX + btnWidth / 2, btnY + btnHeight / 2);
    });
    
    // 关闭提示
    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '13px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('点击空白处关闭', SCREEN_WIDTH / 2, popupY + popupHeight - 20);
  }

  // 重置视图（返回首页）
  resetView() {
    this.currentView = VIEW.HOME;
    this.selectedFundRatio = 0.5; // 默认50%
    this.selectedSector = 'BLUECHIP';
    this.sliderDragging = false;
  }
}
