import React, { useEffect, useRef, useState, useCallback } from 'react';
import Channel from './Channel';

const ChannelsGrid = ({ 
  pageConfig,
  pageOrder,
  realtimeTargets,
  realtimeAlarmTargets,
  displayedLevels,
  setDisplayedLevels,
  hasRealtimeData
}) => {
  const gridRef = useRef(null);
  const [layout, setLayout] = useState({ cols: 11, rows: 4 });
  const [scale, setScale] = useState(1);
  const animationRef = useRef();

  // Create display position mapping for pages 1 and 2
  const createDisplayMapping = useCallback(() => {
    const totalChannels = pageConfig.totalChannels;
    const needSwapSpecial = pageOrder === '1' || pageOrder === '2';
    
    // Display slot (index: 1..total) → Logic channel (index: 1..total) mapping
    const displayToLogical = Array.from({ length: totalChannels }, (_, i) => i + 1);
    
    if (needSwapSpecial && pageConfig.inputChannels >= 20) {
      const in19 = 19;
      const out19 = pageConfig.inputChannels + 19;
      const in20 = 20;
      const out20 = pageConfig.inputChannels + 20;
      
      // Swap in19 ↔ out19
      const tmp19 = displayToLogical[in19 - 1];
      displayToLogical[in19 - 1] = displayToLogical[out19 - 1];
      displayToLogical[out19 - 1] = tmp19;
      
      // Swap in20 ↔ out20
      const tmp20 = displayToLogical[in20 - 1];
      displayToLogical[in20 - 1] = displayToLogical[out20 - 1];
      displayToLogical[out20 - 1] = tmp20;
    }
    
    return displayToLogical;
  }, [pageConfig, pageOrder]);

  // Calculate optimal layout
  const calculateOptimalLayout = useCallback(() => {
    if (!gridRef.current || !pageConfig) return;
    
    const containerWidth = gridRef.current.clientWidth;
    const sideMargin = 8;
    const gap = 8;
    const baseChannelWidth = 180;
    const baseChannelHeight = 240;
    const totalChannels = pageConfig.totalChannels;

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
    
    // Apply scaling to each channel and its content (like original script.js)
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
    
  }, [pageConfig]);



  // Animation loop for real-time data - immediate number updates
  const animationLoop = useCallback((timestamp) => {
    if (pageConfig) {
      setDisplayedLevels(prev => {
        const newDisplayed = [...prev];
        
        for (let i = 0; i < pageConfig.totalChannels; i++) {
          const target = realtimeTargets[i];
          
          if (typeof target === 'number' && Number.isFinite(target)) {
            // Direct assignment for immediate number updates - CSS handles bar smoothing
            newDisplayed[i] = target;
          }
        }
        
        return newDisplayed;
      });
    }
    
    animationRef.current = requestAnimationFrame(animationLoop);
  }, [pageConfig, realtimeTargets, setDisplayedLevels]);

  // Initialize layout calculation
  useEffect(() => {
    const timer = setTimeout(() => {
      calculateOptimalLayout();
    }, 100);
    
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
    if (pageConfig && scale !== 1) {
      const timer = setTimeout(() => {
        calculateOptimalLayout();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [pageConfig?.totalChannels, calculateOptimalLayout, scale]);

  // Start animation loop
  useEffect(() => {
    animationRef.current = requestAnimationFrame(animationLoop);
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [animationLoop]);

  if (!pageConfig) {
    return <div>Loading channels...</div>;
  }

  const displayToLogical = createDisplayMapping();
  const channels = [];

  // Create channel components
  for (let row = 0; row < layout.rows; row++) {
    for (let col = 0; col < layout.cols; col++) {
      const channelIndex = row * layout.cols + col + 1; // Display slot index
      
      if (channelIndex > pageConfig.totalChannels) break;
      
      const logicalIndex = displayToLogical[channelIndex - 1];
      let channelNumber;
      let isOutputChannel = false;
      
      if (logicalIndex <= pageConfig.inputChannels) {
        channelNumber = logicalIndex; // Input channel number
      } else {
        channelNumber = logicalIndex - pageConfig.inputChannels; // Output channel number
        isOutputChannel = true;
      }
      
      const levelValue = displayedLevels[channelIndex - 1];
      const hasData = hasRealtimeData[channelIndex - 1];
      const isAlarm = realtimeAlarmTargets[logicalIndex - 1];
      
      channels.push(
        <Channel
          key={channelIndex}
          channelIndex={channelIndex}
          channelNumber={channelNumber}
          isOutputChannel={isOutputChannel}
          levelValue={levelValue}
          isAlarm={isAlarm}
          hasData={hasData}
          pageConfig={pageConfig}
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

export default ChannelsGrid;
