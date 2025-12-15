import Emitter from '../libs/tinyemitter';

/**
 * 按钮组件
 * 可点击的UI按钮
 */
export default class Button extends Emitter {
  constructor(options = {}) {
    super();
    
    // 位置和尺寸
    this.x = options.x || 0;
    this.y = options.y || 0;
    this.width = options.width || 120;
    this.height = options.height || 44;
    
    // 文本
    this.text = options.text || '按钮';
    this.fontSize = options.fontSize || 16;
    this.fontFamily = options.fontFamily || 'Arial';
    
    // 样式
    this.backgroundColor = options.backgroundColor || '#2196F3';
    this.textColor = options.textColor || '#ffffff';
    this.borderColor = options.borderColor || null;
    this.borderWidth = options.borderWidth || 0;
    this.borderRadius = options.borderRadius || 8;
    
    // 按下状态样式
    this.pressedBackgroundColor = options.pressedBackgroundColor || this.darkenColor(this.backgroundColor);
    
    // 禁用状态样式
    this.disabledBackgroundColor = options.disabledBackgroundColor || '#666666';
    this.disabledTextColor = options.disabledTextColor || '#999999';
    
    // 状态
    this.visible = true;
    this.enabled = true;
    this.pressed = false;
    
    // 标识
    this.id = options.id || '';
  }

  /**
   * 设置按钮位置
   */
  setPosition(x, y) {
    this.x = x;
    this.y = y;
  }

  /**
   * 设置按钮文本
   */
  setText(text) {
    this.text = text;
  }

  /**
   * 设置是否启用
   */
  setEnabled(enabled) {
    this.enabled = enabled;
  }

  /**
   * 检查点击是否在按钮区域内
   */
  isPointInside(x, y) {
    return (
      x >= this.x &&
      x <= this.x + this.width &&
      y >= this.y &&
      y <= this.y + this.height
    );
  }

  /**
   * 处理触摸开始事件
   */
  onTouchStart(x, y) {
    if (!this.visible || !this.enabled) return false;
    
    if (this.isPointInside(x, y)) {
      this.pressed = true;
      return true;
    }
    return false;
  }

  /**
   * 处理触摸结束事件
   */
  onTouchEnd(x, y) {
    if (!this.visible || !this.enabled) return false;
    
    if (this.pressed && this.isPointInside(x, y)) {
      this.pressed = false;
      this.emit('click', this.id);
      return true;
    }
    this.pressed = false;
    return false;
  }

  /**
   * 处理触摸取消事件
   */
  onTouchCancel() {
    this.pressed = false;
  }

  /**
   * 渲染按钮
   */
  render(ctx) {
    if (!this.visible) return;

    // 选择背景色
    let bgColor = this.backgroundColor;
    let txtColor = this.textColor;
    
    if (!this.enabled) {
      bgColor = this.disabledBackgroundColor;
      txtColor = this.disabledTextColor;
    } else if (this.pressed) {
      bgColor = this.pressedBackgroundColor;
    }

    // 绘制背景
    ctx.fillStyle = bgColor;
    this.roundRect(ctx, this.x, this.y, this.width, this.height, this.borderRadius);
    ctx.fill();

    // 绘制边框
    if (this.borderColor && this.borderWidth > 0) {
      ctx.strokeStyle = this.borderColor;
      ctx.lineWidth = this.borderWidth;
      this.roundRect(ctx, this.x, this.y, this.width, this.height, this.borderRadius);
      ctx.stroke();
    }

    // 绘制文本
    ctx.fillStyle = txtColor;
    ctx.font = `${this.fontSize}px ${this.fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.text, this.x + this.width / 2, this.y + this.height / 2);
  }

  /**
   * 绘制圆角矩形
   */
  roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  /**
   * 颜色加深（用于按下状态）
   */
  darkenColor(color) {
    // 简单实现：如果是16进制颜色，返回较暗版本
    if (color.startsWith('#')) {
      const hex = color.slice(1);
      const r = Math.max(0, parseInt(hex.slice(0, 2), 16) - 30);
      const g = Math.max(0, parseInt(hex.slice(2, 4), 16) - 30);
      const b = Math.max(0, parseInt(hex.slice(4, 6), 16) - 30);
      return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    }
    return color;
  }
}

