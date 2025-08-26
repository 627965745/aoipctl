# AES67 翻译电平监控系统

基于React的AES67音频设备翻译电平监控系统，支持多页面实时监控和设备切换。

## 功能特性

- **5个监控页面**：支持不同设备位置的翻译监控
  - 页面1：主-鲁谷707-城楼-1-2
  - 页面2：备-鲁谷707-城楼-1-2
  - 页面3：主备-东华表-3
  - 页面4：主备-86号-4
  - 页面5：主备-西华表-5

- **40通道监控**：20输入+20输出通道（页面1-2），20输入通道（页面3-5）
- **实时音频电平监控**：-40dB到0dB范围，单位LUFS
- **颜色编码显示**：
  - 输入通道：蓝紫色
  - 输出通道：绿色
  - 过载（≥0dB）：红色
  - 低电平警报（≤-30dB）：红色警报指示器
- **响应式设计**：固定10列布局，自适应缩放
- **双模式运行**：
  - 模拟模式：随机波动演示
  - 实时模式：WebSocket连接到UDP桥接

## 项目结构

```
src/
├── components/
│   ├── AudioLevelMonitor.jsx   # 主页面组件
│   ├── PageHeader.jsx          # 导航头部组件
│   ├── ChannelsGrid.jsx        # 通道网格布局
│   ├── Channel.jsx             # 单个通道组件
│   └── Header.jsx              # 原始头部组件（备用）
├── hooks/
│   └── useWebSocket.js         # WebSocket连接钩子
├── utils/
│   └── pageConfigs.js          # 页面配置数据
├── services/
│   └── deviceInterface.js      # 设备接口（备用）
└── v2/                         # 原始实现（参考）
    ├── style.css               # CSS样式
    ├── udp-bridge.js           # UDP到WebSocket桥接
    └── README.md               # 原始文档
```

## 使用方法

### 开发模式

1. **启动React开发服务器：**
   ```bash
   npm run dev
   ```

2. **启动UDP桥接（可选，用于实时数据）：**
   ```bash
   npm install ws  # 如果尚未安装
   node udp-bridge.js
   ```

3. **访问应用：**
   - 默认：`http://localhost:5173/`（重定向到页面1）
   - 直接页面访问：`http://localhost:5173/page/{1-5}`

### 导航

- 使用顶部导航按钮在页面间切换
- React Router提供无缝的客户端导航
- 当前页面以橙色高亮显示
- 窄屏幕支持响应式按钮滚动

### 实时数据

系统使用环境感知的WebSocket连接获取实时音频电平数据。UDP桥接（`udp-bridge.js`）将UDP设备消息转换为WebSocket格式。

**WebSocket配置：**
- 开发环境：`ws://127.0.0.1:52097/page/{1-5}` 和 `ws://127.0.0.1:52097/udpReading`
- 生产环境：`ws://$(location.host)/page/{1-5}` 和 `ws://$(location.host)/udpReading`
- 自动环境检测：基于`import.meta.env.DEV`或hostname检测

**桥接配置：**
- 输入协议：`getAllPhyVolumeDbRx`
- 输出协议：`getAllPhyVolumeDbTx`
- 速率限制：每域20请求/秒
- 自动故障转移：主/备设备切换
- 重连接：自动指数退避

**环境配置：**
WebSocket URL配置通过`src/config/websocket.js`管理：
- 开发模式：自动使用`127.0.0.1:52097`
- 生产模式：自动使用当前域名
- 支持页面级和UDP读取的不同端点

### 设备接口

系统设计用于AES67兼容音频设备。设备IP地址和端口在`udp-bridge.js`中配置：

```javascript
const PAGE_DEVICES = {
  '1': { primary: { host: '169.254.93.x', port: 9995 }, backup: { host: '169.254.39.x', port: 9995 } },
  // ... 其他页面
};
```

## React Router实现

### 路由

- `/` - 重定向到`/page/1`
- `/page/1`到`/page/5` - 翻译监控页面

### 组件

**AudioLevelMonitor**：主页面组件，管理：
- 页面配置加载
- WebSocket连接
- 数据状态管理（模拟/实时）
- 使用requestAnimationFrame的实时数据平滑

**PageHeader**：导航组件，包含：
- 页面选择按钮
- 响应式按钮滚动
- 当前页面高亮

**ChannelsGrid**：网格布局组件，处理：
- 动态10列布局与缩放
- 通道位置映射（页面1-2交换特定通道）
- 模拟和实时数据更新

**Channel**：单个通道组件，显示：
- 通道编号和标签
- 带颜色编码的音频电平条
- LUFS单位的电平值
- 低电平警报指示器
- 刻度标记（0, -10, -20, -30, -40）

### 钩子

**useWebSocket**：WebSocket管理的自定义钩子：
- 自动连接/重连
- 消息处理
- 错误管理
- 连接状态跟踪

## 开发说明

- 保留原始v2系统的CSS类和样式
- WebSocket消息格式与现有UDP桥接兼容
- 维护页面1-2的通道位置映射（交换in19↔out19，in20↔out20）
- 模拟模式提供约200ms更新间隔
- 实时模式使用平滑插值进行电平变化

## 构建和部署

```bash
# 开发
npm run dev

# 构建生产版本
npm run build

# 预览构建
npm run preview
```

## 依赖项

- React 19.1.1
- React Router DOM
- WebSocket (ws) - 用于UDP桥接
- Vite - 构建工具