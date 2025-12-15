/**
 * 大富翁卡通风格主题配置 - 手绘漫画风
 */

// 主色调 - 高饱和度、漫画配色
export const COLORS = {
  // 背景色
  bgPrimary: '#87CEEB',    // 天空蓝（参考图片）
  bgSecondary: '#D3D3E0',  // 灰色背景
  bgCard: '#FDF5E6',       // 米白色卡片背景
  bgDark: '#1A1A2E',       // 深黑色背景（K线图）
  
  // 主题色
  gold: '#FFD700',
  border: '#000000',       // 黑色粗描边
  
  // 涨跌色（鲜艳）
  money: '#FF6B6B',        // 红涨
  moneyDark: '#C0392B',
  danger: '#2ECC71',       // 绿跌
  dangerDark: '#27AE60',
  
  // 身份色（参考图片）
  tierNovice: '#4CAF50',   // 散户绿
  tierAdvanced: '#3498DB', // 大户蓝
  tierExpert: '#FF6B6B',   // 游资红（参考图片）
  tierMaster: '#9B59B6',   // 机构紫（参考图片）
  tierLegend: '#F1C40F',   // 庄家黄
  
  // 文字色
  textPrimary: '#000000',  // 纯黑文字
  textSecondary: '#555555',
  textLight: '#FFFFFF',
  textStroke: '#FFFFFF',   // 文字描边色
  
  // 装饰色
  shadow: 'rgba(0,0,0,0.3)',
};

/**
 * 绘制漫画风格卡片（粗黑边框 + 纯色填充）
 */
export function drawCartoonCard(ctx, x, y, width, height, options = {}) {
  const {
    bgColor = COLORS.bgCard,
    borderColor = COLORS.border,
    borderWidth = 3,
    radius = 16,
    shadowOffset = 6,
  } = options;
  
  // 阴影（黑色半透明，不模糊）
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  roundRect(ctx, x + shadowOffset, y + shadowOffset, width, height, radius);
  ctx.fill();
  
  // 主体
  ctx.fillStyle = bgColor;
  roundRect(ctx, x, y, width, height, radius);
  ctx.fill();
  
  // 粗黑描边
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = borderWidth;
  roundRect(ctx, x, y, width, height, radius);
  ctx.stroke();
}

/**
 * 绘制漫画按钮（参考图片样式）
 */
export function drawCartoonButton(ctx, x, y, width, height, options = {}) {
  const {
    bgColor = COLORS.tierNovice,
    borderColor = COLORS.border,
    text = '',
    subText = '', // 副标题（如：本金：50万）
    textColor = '#FFFFFF',
    fontSize = 24,
    radius = 16,
    pressed = false,
    borderWidth = 3,
  } = options;
  
  const offsetX = pressed ? 4 : 0;
  const offsetY = pressed ? 4 : 0;
  const shadowOffset = pressed ? 0 : 6;
  
  // 阴影（黑色半透明）
  if (!pressed) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(ctx, x + shadowOffset, y + shadowOffset, width, height, radius);
    ctx.fill();
  }
  
  // 按钮主体
  const drawX = x + offsetX;
  const drawY = y + offsetY;
  
  ctx.fillStyle = bgColor;
  roundRect(ctx, drawX, drawY, width, height, radius);
  ctx.fill();
  
  // 内部高光（可选）
  // ctx.fillStyle = 'rgba(255,255,255,0.15)';
  // ctx.beginPath();
  // ctx.moveTo(drawX + radius, drawY);
  // ctx.lineTo(drawX + width - radius, drawY);
  // ctx.quadraticCurveTo(drawX + width, drawY, drawX + width, drawY + radius);
  // ctx.lineTo(drawX + width, drawY + height * 0.45);
  // ctx.lineTo(drawX, drawY + height * 0.45);
  // ctx.lineTo(drawX, drawY + radius);
  // ctx.quadraticCurveTo(drawX, drawY, drawX + radius, drawY);
  // ctx.fill();
  
  // 粗黑描边
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = borderWidth;
  roundRect(ctx, drawX, drawY, width, height, radius);
  ctx.stroke();
  
  // 文字
  if (text) {
    const centerX = drawX + width / 2;
    const centerY = subText ? drawY + height * 0.4 : drawY + height / 2;
    
    // 主标题（带描边）
    ctx.font = `bold ${fontSize}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // 文字描边
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.strokeText(text, centerX, centerY);
    
    // 文字填充
    ctx.fillStyle = textColor;
    ctx.fillText(text, centerX, centerY);
    
    // 副标题
    if (subText) {
      const subY = drawY + height * 0.75;
      ctx.font = 'bold 14px Arial';
      
      // 文字描边
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.strokeText(subText, centerX, subY);
      
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(subText, centerX, subY);
    }
  }
}

/**
 * 绘制精致金币
 */
export function drawCoin(ctx, x, y, radius) {
  // 外圈阴影
  ctx.beginPath();
  ctx.arc(x + 2, y + 2, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fill();
  
  // 金币主体渐变
  const gradient = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius);
  gradient.addColorStop(0, '#FFE55C');
  gradient.addColorStop(0.7, '#FFD700');
  gradient.addColorStop(1, '#C9A227');
  
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();
  
  // 边框
  ctx.strokeStyle = '#B8860B';
  ctx.lineWidth = radius * 0.1;
  ctx.stroke();
  
  // 内圈
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.7, 0, Math.PI * 2);
  ctx.strokeStyle = '#C9A227';
  ctx.lineWidth = 1;
  ctx.stroke();
  
  // 美元符号
  ctx.fillStyle = '#B8860B';
  ctx.font = `bold ${radius * 0.9}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('$', x, y + 1);
  
  // 高光
  ctx.beginPath();
  ctx.arc(x - radius * 0.25, y - radius * 0.25, radius * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fill();
}

/**
 * 绘制星星
 */
export function drawStar(ctx, x, y, radius, filled = true) {
  const spikes = 5;
  const outerRadius = radius;
  const innerRadius = radius * 0.5;
  
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  
  if (filled) {
    // 渐变填充
    const gradient = ctx.createRadialGradient(x, y - radius * 0.3, 0, x, y, radius);
    gradient.addColorStop(0, '#FFF176');
    gradient.addColorStop(0.5, '#FFD93D');
    gradient.addColorStop(1, '#F4B400');
    ctx.fillStyle = gradient;
    ctx.fill();
    
    ctx.strokeStyle = '#C9A227';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#3d4f5f';
    ctx.fill();
    ctx.strokeStyle = '#2d3f4f';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

/**
 * 绘制装饰性云朵（更柔和）
 */
export function drawCloud(ctx, x, y, scale = 1) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  
  // 多个圆形组成云朵
  const circles = [
    { dx: 0, dy: 0, r: 22 },
    { dx: 20, dy: -8, r: 28 },
    { dx: 45, dy: -5, r: 24 },
    { dx: 65, dy: 2, r: 18 },
    { dx: 30, dy: 8, r: 20 },
  ];
  
  circles.forEach(c => {
    ctx.beginPath();
    ctx.arc(x + c.dx * scale, y + c.dy * scale, c.r * scale, 0, Math.PI * 2);
    ctx.fill();
  });
}

/**
 * 绘制趋势箭头
 */
export function drawArrow(ctx, x, y, size, isUp) {
  ctx.beginPath();
  if (isUp) {
    ctx.moveTo(x, y + size);
    ctx.lineTo(x + size / 2, y);
    ctx.lineTo(x + size, y + size);
  } else {
    ctx.moveTo(x, y);
    ctx.lineTo(x + size / 2, y + size);
    ctx.lineTo(x + size, y);
  }
  ctx.closePath();
  ctx.fillStyle = isUp ? COLORS.money : COLORS.danger;
  ctx.fill();
}

/**
 * 绘制装饰边框
 */
export function drawDecorativeBorder(ctx, x, y, width, height, color = COLORS.gold) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  
  const cornerSize = 15;
  
  // 四个角的装饰
  // 左上
  ctx.beginPath();
  ctx.moveTo(x, y + cornerSize);
  ctx.lineTo(x, y);
  ctx.lineTo(x + cornerSize, y);
  ctx.stroke();
  
  // 右上
  ctx.beginPath();
  ctx.moveTo(x + width - cornerSize, y);
  ctx.lineTo(x + width, y);
  ctx.lineTo(x + width, y + cornerSize);
  ctx.stroke();
  
  // 左下
  ctx.beginPath();
  ctx.moveTo(x, y + height - cornerSize);
  ctx.lineTo(x, y + height);
  ctx.lineTo(x + cornerSize, y + height);
  ctx.stroke();
  
  // 右下
  ctx.beginPath();
  ctx.moveTo(x + width - cornerSize, y + height);
  ctx.lineTo(x + width, y + height);
  ctx.lineTo(x + width, y + height - cornerSize);
  ctx.stroke();
}

/**
 * 颜色加亮
 */
function lightenColor(color, percent) {
  const num = parseInt(color.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.min(255, (num >> 16) + amt);
  const G = Math.min(255, ((num >> 8) & 0x00FF) + amt);
  const B = Math.min(255, (num & 0x0000FF) + amt);
  return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
}

/**
 * 颜色加深
 */
function darkenColor(color, percent) {
  const num = parseInt(color.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.max(0, (num >> 16) - amt);
  const G = Math.max(0, ((num >> 8) & 0x00FF) - amt);
  const B = Math.max(0, (num & 0x0000FF) - amt);
  return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
}

/**
 * 辅助函数：绘制圆角矩形路径
 */
function roundRect(ctx, x, y, width, height, radius) {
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

export { roundRect };
