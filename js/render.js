// 初始化Canvas
GameGlobal.canvas = wx.createCanvas();

const windowInfo = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();

// 获取设备像素比，用于高清屏幕适配
const dpr = windowInfo.pixelRatio || 2;

// 逻辑尺寸（用于坐标计算）
export const SCREEN_WIDTH = windowInfo.screenWidth;
export const SCREEN_HEIGHT = windowInfo.screenHeight;

// 设置Canvas实际像素尺寸（物理像素 = 逻辑像素 × 设备像素比）
canvas.width = SCREEN_WIDTH * dpr;
canvas.height = SCREEN_HEIGHT * dpr;

// 导出设备像素比
export const DPR = dpr;

// 获取上下文并设置缩放
const ctx = canvas.getContext('2d');
ctx.scale(dpr, dpr);

// 导出已缩放的上下文
export const sharedContext = ctx;

