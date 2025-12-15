/**
 * 音效管理器
 * 使用 Web Audio API 合成各种游戏音效
 */

class SoundManager {
  constructor() {
    this.enabled = true;
    this.volume = 0.5;
    this.audioContext = null;
    this.initialized = false;
  }

  /**
   * 初始化音频上下文（需要用户交互后调用）
   */
  init() {
    if (this.initialized) return;
    
    try {
      // 微信小游戏环境
      if (typeof wx !== 'undefined' && wx.createWebAudioContext) {
        this.audioContext = wx.createWebAudioContext();
      } else if (typeof AudioContext !== 'undefined') {
        this.audioContext = new AudioContext();
      } else if (typeof webkitAudioContext !== 'undefined') {
        // eslint-disable-next-line no-undef
        this.audioContext = new webkitAudioContext();
      }
      
      if (this.audioContext) {
        this.initialized = true;
        console.log('SoundManager initialized');
      }
    } catch (e) {
      console.warn('Web Audio API not supported:', e);
    }
  }

  /**
   * 确保音频上下文处于运行状态
   */
  ensureContext() {
    if (!this.initialized) {
      this.init();
    }
    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }

  /**
   * 设置音量
   * @param {number} vol - 音量 0-1
   */
  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  /**
   * 开关音效
   * @param {boolean} enabled 
   */
  setEnabled(enabled) {
    this.enabled = enabled;
  }

  /**
   * 播放音调
   * @param {number} frequency - 频率
   * @param {string} type - 波形类型
   * @param {number} duration - 持续时间（秒）
   * @param {number} volume - 音量
   * @param {object} envelope - 包络参数
   */
  playTone(frequency, type = 'sine', duration = 0.1, volume = 0.3, envelope = {}) {
    if (!this.enabled || !this.audioContext) return;
    this.ensureContext();

    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // 创建振荡器
    const oscillator = ctx.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    
    // 创建增益节点（音量控制）
    const gainNode = ctx.createGain();
    const finalVolume = volume * this.volume;
    
    // 包络设置
    const attack = envelope.attack || 0.01;
    const decay = envelope.decay || 0.1;
    const sustain = envelope.sustain || 0.3;
    const release = envelope.release || 0.1;
    
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(finalVolume, now + attack);
    gainNode.gain.linearRampToValueAtTime(finalVolume * sustain, now + attack + decay);
    gainNode.gain.linearRampToValueAtTime(0, now + duration);
    
    // 连接节点
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    // 播放
    oscillator.start(now);
    oscillator.stop(now + duration + 0.1);
  }

  /**
   * 播放和弦
   * @param {number[]} frequencies - 频率数组
   * @param {string} type - 波形类型
   * @param {number} duration - 持续时间
   * @param {number} volume - 音量
   */
  playChord(frequencies, type = 'sine', duration = 0.3, volume = 0.2) {
    frequencies.forEach(freq => {
      this.playTone(freq, type, duration, volume / frequencies.length);
    });
  }

  /**
   * 播放噪音
   * @param {number} duration - 持续时间
   * @param {number} volume - 音量
   * @param {string} filterType - 滤波器类型
   * @param {number} filterFreq - 滤波器频率
   */
  playNoise(duration = 0.1, volume = 0.1, filterType = 'lowpass', filterFreq = 1000) {
    if (!this.enabled || !this.audioContext) return;
    this.ensureContext();

    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // 创建噪音缓冲
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    
    // 滤波器
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    
    // 增益
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(volume * this.volume, now);
    gainNode.gain.linearRampToValueAtTime(0, now + duration);
    
    // 连接
    noise.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    noise.start(now);
    noise.stop(now + duration);
  }

  // ==================== 具体音效 ====================

  /**
   * 按钮点击音效
   */
  playClick() {
    this.playTone(800, 'sine', 0.05, 0.2, { attack: 0.005, decay: 0.02 });
  }

  /**
   * 按钮悬停/触摸音效
   */
  playHover() {
    this.playTone(600, 'sine', 0.03, 0.1, { attack: 0.005 });
  }

  /**
   * 开始游戏音效 - 上升音阶
   */
  playGameStart() {
    const notes = [523, 659, 784, 1047]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this.playTone(freq, 'sine', 0.15, 0.25, { attack: 0.01, sustain: 0.5 });
      }, i * 100);
    });
  }

  /**
   * 游戏结束音效
   */
  playGameEnd() {
    // 下降音阶
    const notes = [784, 659, 523, 392]; // G5, E5, C5, G4
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this.playTone(freq, 'triangle', 0.2, 0.2);
      }, i * 150);
    });
  }

  /**
   * 买入音效 - 清脆上升
   */
  playBuy() {
    this.playTone(440, 'sine', 0.08, 0.3);
    setTimeout(() => {
      this.playTone(554, 'sine', 0.08, 0.3);
    }, 60);
    setTimeout(() => {
      this.playTone(659, 'sine', 0.12, 0.3);
    }, 120);
  }

  /**
   * 卖出音效 - 柔和下降
   */
  playSell() {
    this.playTone(659, 'sine', 0.08, 0.3);
    setTimeout(() => {
      this.playTone(554, 'sine', 0.08, 0.3);
    }, 60);
    setTimeout(() => {
      this.playTone(440, 'sine', 0.12, 0.3);
    }, 120);
  }

  /**
   * 盈利音效 - 欢快和弦
   */
  playProfit() {
    // C大三和弦 + 高八度
    this.playChord([523, 659, 784], 'sine', 0.3, 0.3);
    setTimeout(() => {
      this.playChord([784, 988, 1175], 'sine', 0.4, 0.25);
    }, 200);
  }

  /**
   * 大盈利音效 - 胜利号角
   */
  playBigProfit() {
    const melody = [
      { freq: 523, dur: 0.1 },
      { freq: 659, dur: 0.1 },
      { freq: 784, dur: 0.1 },
      { freq: 1047, dur: 0.3 },
    ];
    let delay = 0;
    melody.forEach(note => {
      setTimeout(() => {
        this.playTone(note.freq, 'square', note.dur, 0.2);
        this.playTone(note.freq * 2, 'sine', note.dur, 0.1);
      }, delay);
      delay += note.dur * 800;
    });
  }

  /**
   * 亏损音效 - 低沉
   */
  playLoss() {
    this.playTone(220, 'triangle', 0.3, 0.25, { attack: 0.05, sustain: 0.7 });
    setTimeout(() => {
      this.playTone(196, 'triangle', 0.4, 0.2);
    }, 200);
  }

  /**
   * 大亏损音效 - 下坠感
   */
  playBigLoss() {
    // 下滑音效
    if (!this.enabled || !this.audioContext) return;
    this.ensureContext();

    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.5);
    
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.15 * this.volume, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.6);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.7);
  }

  /**
   * 倒计时滴答声
   */
  playTick() {
    this.playTone(1000, 'sine', 0.03, 0.15, { attack: 0.005 });
  }

  /**
   * 倒计时最后5秒警告
   */
  playWarningTick() {
    this.playTone(880, 'square', 0.08, 0.25, { attack: 0.005 });
    setTimeout(() => {
      this.playTone(880, 'square', 0.05, 0.15);
    }, 100);
  }

  /**
   * 时间到音效
   */
  playTimeUp() {
    this.playTone(880, 'square', 0.15, 0.3);
    setTimeout(() => this.playTone(880, 'square', 0.15, 0.3), 200);
    setTimeout(() => this.playTone(880, 'square', 0.4, 0.3), 400);
  }

  /**
   * 金币/充值音效
   */
  playCoin() {
    this.playTone(1319, 'sine', 0.05, 0.2); // E6
    setTimeout(() => {
      this.playTone(1568, 'sine', 0.1, 0.25); // G6
    }, 50);
  }

  /**
   * 多个金币音效（充值成功）
   */
  playCoins() {
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        const freq = 1200 + Math.random() * 400;
        this.playTone(freq, 'sine', 0.08, 0.15);
      }, i * 80);
    }
  }

  /**
   * 滑块滑动音效
   */
  playSlide() {
    this.playTone(400 + Math.random() * 200, 'sine', 0.02, 0.1);
  }

  /**
   * 滑块停止音效
   */
  playSlideStop() {
    this.playTone(600, 'sine', 0.05, 0.15);
    this.playTone(800, 'sine', 0.08, 0.1);
  }

  /**
   * 选择/确认音效
   */
  playSelect() {
    this.playTone(523, 'sine', 0.06, 0.2);
    setTimeout(() => {
      this.playTone(784, 'sine', 0.1, 0.25);
    }, 60);
  }

  /**
   * 取消/返回音效
   */
  playCancel() {
    this.playTone(523, 'sine', 0.06, 0.2);
    setTimeout(() => {
      this.playTone(392, 'sine', 0.1, 0.2);
    }, 60);
  }

  /**
   * 弹窗打开音效
   */
  playPopupOpen() {
    this.playTone(400, 'sine', 0.08, 0.15);
    this.playTone(600, 'sine', 0.1, 0.2);
  }

  /**
   * 弹窗关闭音效
   */
  playPopupClose() {
    this.playTone(500, 'sine', 0.06, 0.15);
    this.playTone(350, 'sine', 0.08, 0.15);
  }

  /**
   * 错误/无效操作音效
   */
  playError() {
    this.playTone(200, 'square', 0.1, 0.2);
    setTimeout(() => {
      this.playTone(180, 'square', 0.15, 0.2);
    }, 120);
  }

  /**
   * 价格上涨音效（可选，K线用）
   */
  playPriceUp() {
    this.playTone(660, 'sine', 0.02, 0.05);
  }

  /**
   * 价格下跌音效（可选，K线用）
   */
  playPriceDown() {
    this.playTone(440, 'sine', 0.02, 0.05);
  }

  /**
   * 新K线生成音效
   */
  playNewKLine() {
    this.playNoise(0.02, 0.05, 'highpass', 2000);
  }

  /**
   * 档位/等级提升音效
   */
  playLevelUp() {
    const notes = [523, 659, 784, 1047, 1319]; // C E G C E
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this.playTone(freq, 'sine', 0.12, 0.2);
        this.playTone(freq / 2, 'triangle', 0.12, 0.1);
      }, i * 100);
    });
  }

  /**
   * 档位降低音效
   */
  playLevelDown() {
    const notes = [784, 659, 523, 392];
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this.playTone(freq, 'triangle', 0.15, 0.15);
      }, i * 120);
    });
  }

  /**
   * 切换板块音效
   */
  playSectorSwitch() {
    this.playTone(500, 'sine', 0.05, 0.15);
    this.playTone(700, 'sine', 0.08, 0.2);
  }

  /**
   * 页面切换/翻页音效
   */
  playPageTurn() {
    this.playNoise(0.08, 0.1, 'highpass', 3000);
    this.playTone(300, 'sine', 0.03, 0.1);
  }

  /**
   * 成就解锁音效
   */
  playAchievement() {
    const melody = [
      { freq: 784, delay: 0 },
      { freq: 988, delay: 100 },
      { freq: 1175, delay: 200 },
      { freq: 1568, delay: 350 },
    ];
    melody.forEach(({ freq, delay }) => {
      setTimeout(() => {
        this.playTone(freq, 'sine', 0.2, 0.25);
        this.playTone(freq / 2, 'triangle', 0.2, 0.1);
      }, delay);
    });
  }

  /**
   * 背景音效 - 市场氛围（可循环）
   */
  playMarketAmbient() {
    // 轻微的噪音模拟市场杂音
    this.playNoise(2, 0.02, 'bandpass', 500);
  }
}

// 导出单例
const soundManager = new SoundManager();
export default soundManager;





