# 主楼服务器模拟电平监控系统

一个基于Web的音频电平监控界面，用于实时显示VIVID - AES67音频系统的电平状态。系统支持24个通道（20个输入通道 + 4个输出通道）的实时监控，并预留了完整的设备接口系统用于对接实际设备。

## 🎯 功能特性

### 🎛️ 电平监控
- **24通道监控**：支持20个输入通道 + 4个输出通道
- **实时电平显示**：动态显示-40dB到0dB范围的音频电平
- **LUFS单位**：使用标准的LUFS（Loudness Units relative to Full Scale）单位
- **颜色编码**：
  - 🔵 蓝紫色：输入通道正常电平（-40dB到-1dB）
  - 🟢 绿色：输出通道正常电平（-40dB到-1dB）
  - 🔴 红色：过载警告（0dB及以上）

### 🚨 警报系统
- **低电平警报**：当电平低于-30dB时显示红色警报指示器
- **视觉提醒**：电平低警报文字提示
- **实时状态**：警报状态随电平变化实时更新

### 📱 智能响应式布局
- **自适应布局**：根据屏幕尺寸自动计算最佳通道排列
- **完整行布局**：确保每一行都摆满，避免最后一行有空缺
- **支持列数**：1、2、3、4、6、8列（能够整除24的列数）
- **布局示例**：
  - 8×3（全屏）：8列×3行 = 24个通道
  - 6×4（大屏幕）：6列×4行 = 24个通道
  - 4×6（中等屏幕）：4列×6行 = 24个通道
  - 3×8（小屏幕）：3列×8行 = 24个通道
  - 2×12（窄屏幕）：2列×12行 = 24个通道
  - 1×24（移动设备）：1列×24行 = 24个通道

### 🔌 设备接口系统
- **预留接口**：为实际设备预留了完整的接口系统
- **无缝切换**：支持模拟模式和实际设备模式的切换
- **错误处理**：设备连接失败时自动回退到模拟模式
- **扩展性强**：接口设计支持多种设备类型和协议

## 🏗️ 技术架构

### 前端技术栈
- **HTML5**：语义化标记结构
- **CSS3**：
  - Flexbox和Grid布局
  - 响应式媒体查询
  - CSS动画和过渡效果
  - 自适应文字换行
- **原生JavaScript**：
  - ES6+语法
  - DOM操作和动态生成
  - 事件处理和定时器
  - 异步编程（async/await）

### 文件结构
```
├── index.html          # 主页面结构
├── style.css           # 样式表和响应式设计
├── script.js           # 主要逻辑和设备接口
└── README.md           # 项目文档
```

## 🚀 快速开始

### 环境要求
- 现代Web浏览器（Chrome 60+, Firefox 55+, Safari 12+, Edge 79+）
- 支持ES6的JavaScript环境

### 安装运行
1. **克隆项目**
   ```bash
   git clone <repository-url>
   cd audio-level-monitor
   ```

2. **启动本地服务器**
   ```bash
   # 使用Python
   python -m http.server 8000
   
   # 或使用Node.js
   npx serve .
   
   # 或使用PHP
   php -S localhost:8000
   ```

3. **访问应用**
   打开浏览器访问 `http://localhost:8000`

## 🔌 设备接口系统

### 接口概述
本系统预留了完整的设备接口系统，用于对接真实的电平监控设备。接口设计遵循以下原则：
- **向后兼容**：接口变更不会影响现有代码的运行
- **错误容错**：设备连接失败时自动回退到模拟模式
- **易于扩展**：支持多种设备类型和协议

### 接口位置
设备接口定义在 `script.js` 文件中的 `DeviceInterface` 对象：

```javascript
const DeviceInterface = {
    // 设备连接状态
    isConnected: false,
    
    // 设备配置
    config: {
        deviceType: 'simulation', // 'simulation' | 'real'
        updateInterval: 500,      // 更新间隔（毫秒）
        maxChannels: 24,          // 最大通道数
        alarmThreshold: -30       // 警报阈值
    },
    
    // 接口方法...
};
```

### 核心接口方法

#### 1. 设备连接管理
```javascript
// 连接设备
async connectDevice(config = {}) {
    // TODO: 实现实际设备连接逻辑
    return true;
}

// 断开设备连接
async disconnectDevice() {
    // TODO: 实现实际设备断开逻辑
    return true;
}

// 获取设备状态
getDeviceStatus() {
    return {
        isConnected: this.isConnected,
        deviceType: this.config.deviceType,
        channelCount: this.config.maxChannels,
        lastUpdate: new Date().toISOString()
    };
}
```

#### 2. 电平数据管理
```javascript
// 更新指定通道的电平值
updateChannelLevel(channelIndex, levelValue) {
    // channelIndex: 1-24
    // levelValue: -40到0
    return true;
}

// 更新指定通道的警报状态
updateChannelAlarm(channelIndex, alarmState) {
    // channelIndex: 1-24
    // alarmState: true=警报，false=正常
    return true;
}

// 获取所有通道的电平值
async getAllChannelLevels() {
    return [
        { channelIndex: 1, levelValue: -10, alarmState: false },
        // ... 更多通道数据
    ];
}
```

### 使用示例

#### 连接实际设备
```javascript
// 连接实际设备
const config = {
    deviceType: 'real',
    updateInterval: 100,  // 100ms更新间隔
    maxChannels: 24,
    alarmThreshold: -30
};

const success = await DeviceInterface.connectDevice(config);
if (success) {
    console.log('设备连接成功');
} else {
    console.log('设备连接失败，使用模拟模式');
}
```

#### 更新通道电平
```javascript
// 更新通道1的电平值为-15dB
DeviceInterface.updateChannelLevel(1, -15);

// 更新通道1的警报状态
DeviceInterface.updateChannelAlarm(1, true);
```

#### 获取设备状态
```javascript
const status = DeviceInterface.getDeviceStatus();
console.log('设备状态:', status);
```

### 对接实际设备

#### 步骤1：实现设备连接逻辑
在 `DeviceInterface.connectDevice()` 方法中实现实际设备的连接逻辑：

```javascript
async connectDevice(config = {}) {
    try {
        // 实现实际设备连接逻辑
        const device = await RealDevice.connect(config);
        this.isConnected = true;
        this.config = { ...this.config, ...config };
        return true;
    } catch (error) {
        console.error('设备连接失败:', error);
        return false;
    }
}
```

#### 步骤2：实现数据获取逻辑
在 `DeviceInterface.getAllChannelLevels()` 方法中实现实际设备的数据获取逻辑：

```javascript
async getAllChannelLevels() {
    try {
        const levels = await RealDevice.getAllLevels();
        return levels.map(level => ({
            channelIndex: level.channel,
            levelValue: level.value,
            alarmState: level.alarm
        }));
    } catch (error) {
        console.error('获取电平值失败:', error);
        return [];
    }
}
```

#### 步骤3：实现数据更新逻辑
在相应的更新方法中实现实际设备的数据更新逻辑：

```javascript
updateChannelLevel(channelIndex, levelValue) {
    try {
        await RealDevice.updateLevel(channelIndex, levelValue);
        return true;
    } catch (error) {
        console.error('电平值更新失败:', error);
        return false;
    }
}
```

## 🎨 核心功能详解

### 电平计算算法
```javascript
// 电平高度计算（0到-40dB映射到电平条高度）
function calculateLevelHeight(levelValue) {
    const maxHeight = 198.07;
    const maxLevel = 0;
    const minLevel = -40;
    
    const clampedLevel = Math.max(minLevel, Math.min(maxLevel, levelValue));
    const heightPercent = (clampedLevel - minLevel) / (maxLevel - minLevel);
    
    return maxHeight * heightPercent;
}
```

### 智能布局算法
```javascript
// 计算最佳布局（确保每一行都摆满）
function calculateOptimalLayout() {
    const allowedCols = [1, 2, 3, 4, 6, 8]; // 能够整除24的列数
    const maxPossibleCols = Math.floor((availableWidth + gap) / (channelWidth + gap));
    
    // 从大到小遍历允许的列数，选择第一个不超过最大可能列数的
    let selectedCols = 1;
    for (let i = allowedCols.length - 1; i >= 0; i--) {
        if (allowedCols[i] <= maxPossibleCols) {
            selectedCols = allowedCols[i];
            break;
        }
    }
    
    const selectedRows = 24 / selectedCols;
    return { cols: selectedCols, rows: selectedRows };
}
```

### 颜色编码系统
```javascript
// 根据电平值获取颜色
function getLevelColor(levelValue, isOutputChannel = false) {
    if (levelValue >= 0) {
        return '#B33B3B'; // 红色 - 0dB及以上时
    } else {
        if (isOutputChannel) {
            return '#4D8920'; // 绿色 - 输出通道常态下
        } else {
            return '#4B3A9F'; // 蓝紫色 - 输入通道常态下
        }
    }
}
```

## 📱 响应式设计

### 媒体查询断点
- **1400px+**：8列布局，水平排列头部
- **1200px-1400px**：6列布局，垂直排列头部
- **768px-1200px**：4列布局，减小字体
- **480px-768px**：3列布局，进一步减小字体
- **<480px**：2列或1列布局

### 自适应特性
- **文字自适应**：标题文字根据容器宽度自动换行
- **布局自适应**：通道网格根据屏幕尺寸自动调整
- **间距自适应**：元素间距根据屏幕尺寸动态调整

## 🔧 开发指南

### 代码结构
- **模块化设计**：功能模块清晰分离
- **注释完整**：所有关键函数都有详细注释
- **错误处理**：完善的错误处理和容错机制
- **性能优化**：使用防抖和节流技术

### 扩展开发
- **新功能添加**：在相应模块中添加新功能
- **样式定制**：在 `style.css` 中修改样式
- **接口扩展**：在 `DeviceInterface` 中添加新接口
- **布局调整**：在 `calculateOptimalLayout` 中修改布局逻辑
