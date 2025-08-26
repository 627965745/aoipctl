/**
 * 主楼服务器模拟电平监控系统
 * 
 * 设备接口系统
 * ========================================
 * 本系统预留了实际设备接口，用于对接真实的电平监控设备。
 * React版本的设备接口服务
 */

class DeviceInterface {
  constructor() {
    this.isConnected = false;
    this.config = {
      deviceType: 'simulation', // 'simulation' | 'real'
      updateInterval: 500, // 更新间隔（毫秒）
      maxChannels: 24, // 最大通道数
      alarmThreshold: -40 // 警报阈值
    };
    this.listeners = new Set();
  }

  /**
   * 添加数据监听器
   * @param {Function} listener - 监听器函数
   */
  addListener(listener) {
    this.listeners.add(listener);
  }

  /**
   * 移除数据监听器
   * @param {Function} listener - 监听器函数
   */
  removeListener(listener) {
    this.listeners.delete(listener);
  }

  /**
   * 通知所有监听器
   * @param {Array} data - 通道数据
   */
  notifyListeners(data) {
    this.listeners.forEach(listener => listener(data));
  }

  /**
   * 连接设备
   * @param {Object} config - 设备配置
   * @returns {Promise<boolean>} 连接结果
   */
  async connectDevice(config = {}) {
    console.log('设备接口：尝试连接设备', config);
    
    // 当前使用模拟模式
    this.isConnected = true;
    this.config = { ...this.config, ...config };
    return true;
  }

  /**
   * 断开设备连接
   * @returns {Promise<boolean>} 断开结果
   */
  async disconnectDevice() {
    console.log('设备接口：断开设备连接');
    this.isConnected = false;
    return true;
  }

  /**
   * 获取设备状态
   * @returns {Object} 设备状态信息
   */
  getDeviceStatus() {
    return {
      isConnected: this.isConnected,
      deviceType: this.config.deviceType,
      channelCount: this.config.maxChannels,
      lastUpdate: new Date().toISOString()
    };
  }

  /**
   * 更新指定通道的电平值
   * @param {number} channelIndex - 通道索引（1-24）
   * @param {number} levelValue - 电平值（-40到0）
   * @returns {boolean} 更新结果
   */
  updateChannelLevel(channelIndex, levelValue) {
    if (!this.isConnected) {
      console.warn('设备接口：设备未连接，无法更新电平值');
      return false;
    }
    
    if (channelIndex < 1 || channelIndex > this.config.maxChannels) {
      console.error('设备接口：无效的通道索引', channelIndex);
      return false;
    }
    
    if (levelValue < -40 || levelValue > 0) {
      console.error('设备接口：无效的电平值', levelValue);
      return false;
    }
    
    console.log(`设备接口：更新通道${channelIndex}电平值为${levelValue}`);
    return true;
  }

  /**
   * 更新指定通道的警报状态
   * @param {number} channelIndex - 通道索引（1-24）
   * @param {boolean} alarmState - 警报状态（true=警报，false=正常）
   * @returns {boolean} 更新结果
   */
  updateChannelAlarm(channelIndex, alarmState) {
    if (!this.isConnected) {
      console.warn('设备接口：设备未连接，无法更新警报状态');
      return false;
    }
    
    if (channelIndex < 1 || channelIndex > this.config.maxChannels) {
      console.error('设备接口：无效的通道索引', channelIndex);
      return false;
    }
    
    console.log(`设备接口：更新通道${channelIndex}警报状态为${alarmState}`);
    return true;
  }

  /**
   * 获取所有通道的电平值
   * @returns {Promise<Array>} 通道电平值数组
   */
  async getAllChannelLevels() {
    if (!this.isConnected) {
      console.warn('设备接口：设备未连接，返回模拟数据');
      return Array.from({ length: this.config.maxChannels }, (_, i) => ({
        channelIndex: i + 1,
        levelValue: Math.random() * -40,
        alarmState: false
      }));
    }
    
    // TODO: 实现实际设备数据获取逻辑
    return [];
  }

  /**
   * 生成模拟数据
   * @returns {Array} 模拟的通道数据
   */
  generateSimulatedData() {
    return Array.from({ length: this.config.maxChannels }, (_, i) => {
      const channelIndex = i + 1;
      // 生成随机电平值
      let levelValue = Math.random() * -40;
      
      // 偶尔让电平达到0或以上来测试红色显示
      if (Math.random() < 0.1) { // 10%的概率
        levelValue = Math.max(-2, Math.min(2, levelValue + (Math.random() - 0.5) * 6));
      }
      
      const alarmState = levelValue <= this.config.alarmThreshold;
      
      return {
        channelIndex,
        levelValue,
        alarmState
      };
    });
  }

  /**
   * 开始数据更新循环
   */
  startDataLoop() {
    if (this.dataLoopInterval) {
      clearInterval(this.dataLoopInterval);
    }
    
    this.dataLoopInterval = setInterval(async () => {
      const deviceStatus = this.getDeviceStatus();
      
      if (deviceStatus.isConnected && deviceStatus.deviceType === 'real') {
        // 使用实际设备数据
        try {
          const channelLevels = await this.getAllChannelLevels();
          this.notifyListeners(channelLevels);
        } catch (error) {
          console.error('获取设备数据失败，使用模拟数据:', error);
          // 如果设备数据获取失败，回退到模拟数据
          const simulatedData = this.generateSimulatedData();
          this.notifyListeners(simulatedData);
        }
      } else {
        // 使用模拟数据（当前默认模式）
        const simulatedData = this.generateSimulatedData();
        this.notifyListeners(simulatedData);
      }
    }, this.config.updateInterval);
  }

  /**
   * 停止数据更新循环
   */
  stopDataLoop() {
    if (this.dataLoopInterval) {
      clearInterval(this.dataLoopInterval);
      this.dataLoopInterval = null;
    }
  }
}

// 创建单例实例
const deviceInterface = new DeviceInterface();

export default deviceInterface;
