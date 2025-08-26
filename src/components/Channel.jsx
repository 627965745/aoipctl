import React from 'react';

const Channel = ({ 
  channelIndex, 
  channelNumber, 
  channelName,
  isOutputChannel, 
  levelValue, 
  isAlarm, 
  hasData, 
  pageConfig,
  dynamicMode = false
}) => {
  
  // Calculate level height (0 to -60dB range mapped to level bar height)
  const calculateLevelHeight = (value) => {
    const maxHeight = 163; // 缩放后的电平条高度
    const maxLevel = 0;
    const minLevel = -60;
    
    const clampedLevel = Math.max(minLevel, Math.min(maxLevel, value));
    const heightPercent = (clampedLevel - minLevel) / (maxLevel - minLevel);
    
    return maxHeight * heightPercent;
  };

  // Get level color based on value and channel type
  const getLevelColor = (value, isOutput = false) => {
    if (value >= 0) {
      return '#B33B3B'; // Red - 0dB and above (overload warning)
    } else {
      if (isOutput) {
        return '#4D8920'; // Green - Output channel normal level
      } else {
        return '#4B3A9F'; // Blue-purple - Input channel normal level
      }
    }
  };

  // Get channel label
  const getChannelLabel = () => {
    // If channelName is provided from props (new data structure), use it
    if (channelName) {
      return channelName;
    }
    
    if (isOutputChannel) {
      const label = pageConfig && pageConfig.outputLabels && pageConfig.outputLabels[channelNumber - 1];
      return label || `analog out${channelNumber}`;
    } else {
      const label = pageConfig && pageConfig.inputLabels && pageConfig.inputLabels[channelNumber - 1];
      return label || `analog in${channelNumber}`;
    }
  };

  // Scale data for positioning - 缩放后的坐标
  const scaleRange = 216 - 58; // 158px (缩放后)
  const segmentHeight = scaleRange / 4; // 39.5px
  
  const scaleData = [
    { value: '0', x: 20, y: 58 },
    { value: '-15', x: 20, y: 58 + segmentHeight },
    { value: '-30', x: 20, y: 58 + segmentHeight * 2 },
    { value: '-45', x: 20, y: 58 + segmentHeight * 3 },
    { value: '-60', x: 14, y: 216 }
  ];

  const displayValue = hasData ? (levelValue === -100 ? '-∞' : (Number.isFinite(levelValue) ? Math.round(levelValue) : '')) : '';
  const levelHeight = hasData && Number.isFinite(levelValue) ? calculateLevelHeight(levelValue) : 0;
  const levelColor = hasData && Number.isFinite(levelValue) ? getLevelColor(levelValue, isOutputChannel) : 'transparent';
  const alarmColor = (hasData && isAlarm) ? '#B33B3B' : '#17181C';

  return (
    <div
      className={`channel ${isOutputChannel ? 'output-channel' : ''}`}
      id={`channel-${channelIndex}`}
      style={{
        backgroundColor: isOutputChannel ? 'rgb(205, 205, 205)' : '#333333',
      }}
    >
      <div
        className="channel-content"
        style={{
          position: 'relative',
          width: '180px',
          height: '240px',
        }}
      >
        {/* Channel Number */}
        <div
          className="channel-number"
          style={{
            position: 'absolute',
            left: '0.4px',
            top: '7.3px',
            color: isOutputChannel ? '#000000' : '#767474',
          }}
        >
          {channelNumber}
        </div>

        {/* Channel Rectangle */}
        <div
          className="channel-rect"
          style={{
            position: 'absolute',
            left: '34px',
            top: '7.3px',
          }}
        />

        {/* Channel Label */}
        <div
          className="channel-label"
          style={{
            position: 'absolute',
            left: '34px',
            top: '7.3px',
          }}
        >
          {getChannelLabel()}
        </div>

        {/* Background Container */}
        <div
          className="background-rect"
          style={{
            position: 'absolute',
            left: '8px',
            top: '48px',
          }}
        />

        {/* Scale Container */}
        <div className="scale-container" style={{ position: 'relative' }}>
          {/* Scale Texts */}
          {scaleData.map((scale, index) => (
            <div
              key={index}
              className="scale-text"
              style={{
                position: 'absolute',
                left: scale.x + 'px',
                top: scale.y + 'px',
                width: scale.value === '-60' ? '20px' : '10px',
              }}
            >
              {scale.value}
            </div>
          ))}

          {/* Scale Lines */}
          {[0, 1, 2, 3,4].map((i) => (
            <div
              key={i}
              className="scale-line"
              style={{
                position: 'absolute',
                left: '32px',
                top: (64 + i * segmentHeight) + 'px',
              }}
            />
          ))}
        </div>

        {/* Level Value Display */}
        <div
          className="level-value"
          style={{
            position: 'absolute',
            left: '79px',
            top: '64px',
          }}
        >
          {displayValue}
        </div>

        {/* Level Bar */}
        <div
          className="level-bar"
          style={{
            position: 'absolute',
            left: '38px',
            top: '62px',
          }}
        >
          {/* Level Indicator */}
          <div
            className="level-indicator"
            id={`level-indicator-${channelIndex}`}
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              width: '41px',
              height: levelHeight + 'px',
              backgroundColor: levelColor,
              transition: 'height 0.15s ease-out, background-color 0.15s ease-out',
            }}
          />
        </div>

        {/* Low Level Alarm */}
        <div
          className="low-level-alarm"
          id={`low-level-alarm-${channelIndex}`}
          style={{
            position: 'absolute',
            left: '113px',
            top: '168px',
            backgroundColor: alarmColor,
            transition: 'background-color 0.15s ease-out',
          }}
        />

        {/* LUFS Label */}
        <div
          className="lufs-label"
          style={{
            position: 'absolute',
            left: '79px',
            top: '135px',
          }}
        >
          LUFS
        </div>

        {/* Alarm Text */}
        <div
          className="alarm-text"
          style={{
            position: 'absolute',
            left: '79px',
            top: '207px',
          }}
        >
          电平低警报
        </div>
      </div>
    </div>
  );
};

export default Channel;
