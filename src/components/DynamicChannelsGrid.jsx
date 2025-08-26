import React, { useEffect, useRef, useState, useCallback } from 'react';
import Channel from './Channel';

const DynamicChannelsGrid = ({ 
  channelData,
  totalChannels,
  selectedChannel,
  isConnected = false
}) => {
  const gridRef = useRef(null);
  const [layout, setLayout] = useState({ cols: 11, rows: 4 });
  const [scale, setScale] = useState(1);

  // Calculate optimal layout
  const calculateOptimalLayout = useCallback(() => {
    if (!gridRef.current || !totalChannels) return;
    
    const containerWidth = gridRef.current.clientWidth;
    const sideMargin = 2;
    const gap = 6;
    const baseChannelWidth = 180;
    const baseChannelHeight = 240;

    // Fixed to 11 columns (or actual number if less than 11), scale proportionally
    const selectedCols = Math.min(11, totalChannels);
    const selectedRows = Math.ceil(totalChannels / selectedCols);
    
    const usableWidth = containerWidth - sideMargin * 2;
    const scaledWidth = Math.floor((usableWidth - gap * (selectedCols - 1)) / selectedCols);
    const newScale = Math.max(0.6, Math.min(1.2, scaledWidth / baseChannelWidth));
    const columnWidth = Math.floor(baseChannelWidth * newScale);
    const rowHeight = Math.floor(baseChannelHeight * newScale);
    
    // Update grid styles
    gridRef.current.style.gridTemplateColumns = `repeat(${selectedCols}, ${columnWidth}px)`;
    
    // Apply scaling to each channel and its content
    const allChannels = gridRef.current.querySelectorAll('.channel');
    allChannels.forEach(ch => {
      ch.style.width = columnWidth + 'px';
      ch.style.height = rowHeight + 'px';
      const inner = ch.querySelector('.channel-content');
      if (inner) {
        inner.style.transformOrigin = 'top left';
        inner.style.transform = `scale(${newScale})`;
      }
    });
    
    setLayout({ cols: selectedCols, rows: selectedRows });
    setScale(newScale);
    
    console.log(`Layout: ${selectedCols}×${selectedRows}, Scale: ${newScale.toFixed(2)}, Total: ${totalChannels}`);
  }, [totalChannels]);

  // Initialize layout calculation - immediate for first render, delayed for subsequent
  useEffect(() => {
    // Calculate immediately on first render or when totalChannels changes
    calculateOptimalLayout();
    
    // Also set a small delay for DOM updates
    const timer = setTimeout(() => {
      calculateOptimalLayout();
    }, 50);
    
    const handleResize = () => {
      clearTimeout(window.resizeTimeout);
      window.resizeTimeout = setTimeout(() => {
        calculateOptimalLayout();
      }, 150);
    };
    
    window.addEventListener('resize', handleResize);
    
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
      clearTimeout(window.resizeTimeout);
    };
  }, [calculateOptimalLayout]);

  // Re-apply scaling when layout changes
  useEffect(() => {
    if (totalChannels && scale !== 1) {
      const timer = setTimeout(() => {
        calculateOptimalLayout();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [totalChannels, calculateOptimalLayout, scale]);

  if (!totalChannels) {
    return <div className="loading-state">Loading channels...</div>;
  }

  const channels = [];

  // Create channel components based on dynamic data
  for (let row = 0; row < layout.rows; row++) {
    for (let col = 0; col < layout.cols; col++) {
      const channelIndex = row * layout.cols + col + 1;
      
      if (channelIndex > totalChannels) break;
      
      // Get data for this channel
      const data = channelData.find(d => d.channelId === channelIndex) || {};
      const levelValue = data.lufs !== undefined ? data.lufs : null;
      const hasData = data.lufs !== undefined && isConnected;
      const isAlarm = data.isAlarm || false;
      const isOutputChannel = data.type === 'output';
      const channelName = data.channelName || `Channel ${channelIndex}`;
      
      channels.push(
        <Channel
          key={channelIndex}
          channelIndex={channelIndex}
          channelNumber={channelIndex}
          channelName={channelName}
          isOutputChannel={isOutputChannel}
          levelValue={levelValue}
          isAlarm={isAlarm}
          hasData={hasData}
          dynamicMode={true}
        />
      );
    }
  }

  return (
    <div className="channels-grid" ref={gridRef}>
      {channels}
    </div>
  );
};

export default DynamicChannelsGrid;
