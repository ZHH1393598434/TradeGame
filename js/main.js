import { sharedContext, SCREEN_WIDTH, SCREEN_HEIGHT } from './render';
import DataBus, { SCENE } from './databus';
import MenuScene from './scenes/menuScene';
import GameScene from './scenes/gameScene';
import ResultScene from './scenes/resultScene';
import soundManager from './audio/soundManager';

const ctx = sharedContext;

// 初始化全局数据管理
GameGlobal.databus = new DataBus();

/**
 * 游戏主类
 * 管理游戏主循环和场景切换
 */
export default class Main {
  aniId = 0;
  
  constructor() {
    // 初始化场景
    this.menuScene = new MenuScene();
    this.gameScene = new GameScene();
    this.resultScene = new ResultScene();
    
    // 设置数据源
    this.menuScene.setDataBus(GameGlobal.databus);
    this.gameScene.setDataBus(GameGlobal.databus);
    this.resultScene.setDataBus(GameGlobal.databus);
    
    // 绑定场景事件
    this.bindEvents();
    
    // 绑定触摸事件
    this.bindTouchEvents();
    
    // 开始游戏循环
    this.start();
  }

  /**
   * 绑定场景事件
   */
  bindEvents() {
    // 主菜单 -> 开始游戏（携带资金 + 板块）
    this.menuScene.on('startGame', (carryFund, sectorId) => {
      soundManager.playGameStart();
      GameGlobal.databus.startGame(carryFund, sectorId);
      this.gameScene.init();
    });
    
    // 游戏场景 -> 游戏结束
    this.gameScene.on('gameOver', () => {
      soundManager.playTimeUp();
      // 短暂延迟后切换到结算场景
      setTimeout(() => {
        this.resultScene.init();
      }, 1000);
    });
    
    // 结算场景 -> 再来一局（回到选择资金页）
    this.resultScene.on('playAgain', () => {
      soundManager.playSelect();
      this.menuScene.resetView();
      this.menuScene.currentView = 'SELECT_FUND';
      GameGlobal.databus.backToMenu();
    });
    
    // 结算场景 -> 返回主菜单（回到首页）
    this.resultScene.on('backToMenu', () => {
      soundManager.playCancel();
      this.menuScene.resetView();
      GameGlobal.databus.backToMenu();
    });
  }

  /**
   * 绑定触摸事件
   */
  bindTouchEvents() {
    wx.onTouchStart((e) => {
      const { clientX, clientY } = e.touches[0];
      this.handleTouchStart(clientX, clientY);
    });
    
    wx.onTouchMove((e) => {
      const { clientX, clientY } = e.touches[0];
      this.handleTouchMove(clientX, clientY);
    });
    
    wx.onTouchEnd((e) => {
      const { clientX, clientY } = e.changedTouches[0];
      this.handleTouchEnd(clientX, clientY);
    });
    
    wx.onTouchCancel(() => {
      this.handleTouchCancel();
    });
  }

  /**
   * 处理触摸开始
   */
  handleTouchStart(x, y) {
    // 首次触摸时初始化音效系统
    soundManager.init();
    
    switch (GameGlobal.databus.currentScene) {
      case SCENE.MENU:
        this.menuScene.onTouchStart(x, y);
        break;
      case SCENE.GAME:
        this.gameScene.onTouchStart(x, y);
        break;
      case SCENE.RESULT:
        this.resultScene.onTouchStart(x, y);
        break;
    }
  }

  /**
   * 处理触摸移动
   */
  handleTouchMove(x, y) {
    switch (GameGlobal.databus.currentScene) {
      case SCENE.MENU:
        this.menuScene.onTouchMove(x, y);
        break;
    }
  }

  /**
   * 处理触摸结束
   */
  handleTouchEnd(x, y) {
    switch (GameGlobal.databus.currentScene) {
      case SCENE.MENU:
        this.menuScene.onTouchEnd(x, y);
        break;
      case SCENE.GAME:
        this.gameScene.onTouchEnd(x, y);
        break;
      case SCENE.RESULT:
        this.resultScene.onTouchEnd(x, y);
        break;
    }
  }

  /**
   * 处理触摸取消
   */
  handleTouchCancel() {
    this.menuScene.onTouchCancel();
    this.gameScene.onTouchCancel();
    this.resultScene.onTouchCancel();
  }

  /**
   * 开始游戏循环
   */
  start() {
    cancelAnimationFrame(this.aniId);
    this.aniId = requestAnimationFrame(this.loop.bind(this));
  }

  /**
   * 游戏主循环
   */
  loop() {
    this.update();
    this.render();
    this.aniId = requestAnimationFrame(this.loop.bind(this));
  }

  /**
   * 更新游戏逻辑
   */
  update() {
    switch (GameGlobal.databus.currentScene) {
      case SCENE.GAME:
        this.gameScene.update();
        break;
      case SCENE.RESULT:
        this.resultScene.update();
        break;
    }
  }

  /**
   * 渲染游戏画面
   */
  render() {
    // 使用逻辑尺寸清除画布（因为已经设置了scale）
    ctx.clearRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    
    switch (GameGlobal.databus.currentScene) {
      case SCENE.MENU:
        this.menuScene.render(ctx);
        break;
      case SCENE.GAME:
        this.gameScene.render(ctx);
        break;
      case SCENE.RESULT:
        this.resultScene.render(ctx);
        break;
    }
  }
}

