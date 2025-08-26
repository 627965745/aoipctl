import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import PageHeader from './PageHeader';
import ChannelsGrid from './ChannelsGrid';
import useWebSocket from '../hooks/useWebSocket';
import { getUdpReadingWebSocketUrl } from '../config/websocket';
import { getPageConfig } from '../utils/pageConfigs';

const AudioLevelMonitor = ({ pageOrder }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [pageConfig, setPageConfig] = useState(null);
  const [realtimeTargets, setRealtimeTargets] = useState([]);
  const [realtimeAlarmTargets, setRealtimeAlarmTargets] = useState([]);
  const [displayedLevels, setDisplayedLevels] = useState([]);
  const [hasRealtimeData, setHasRealtimeData] = useState([]);
  const [pendingData, setPendingData] = useState([]);
  
  // Update real-time data
  const updateRealtimeData = useCallback((data, isOutput) => {
    if (!pageConfig) {
      return;
    }
    
    setRealtimeTargets(prev => {
      const newTargets = [...prev];
      data.forEach(item => {
        const channelId = Number(item.channelId ?? item.id ?? item.channel ?? item.ch);
        const lufs = Number(item.lufs ?? item.value ?? item.db ?? item.l);
        
        if (Number.isFinite(channelId) && Number.isFinite(lufs)) {
          const pageChannelIndex = isOutput ? (pageConfig.inputChannels + channelId) : channelId;
          if (pageChannelIndex >= 1 && pageChannelIndex <= pageConfig.totalChannels) {
            newTargets[pageChannelIndex - 1] = lufs;
          }
        }
      });
      return newTargets;
    });

    setRealtimeAlarmTargets(prev => {
      const newAlarms = [...prev];
      data.forEach(item => {
        const channelId = Number(item.channelId ?? item.id ?? item.channel ?? item.ch);
        const lufs = Number(item.lufs ?? item.value ?? item.db ?? item.l);
        
        if (Number.isFinite(channelId) && Number.isFinite(lufs)) {
          const pageChannelIndex = isOutput ? (pageConfig.inputChannels + channelId) : channelId;
          if (pageChannelIndex >= 1 && pageChannelIndex <= pageConfig.totalChannels) {
            newAlarms[pageChannelIndex - 1] = lufs <= -40;
          }
        }
      });
      return newAlarms;
    });

    setHasRealtimeData(prev => {
      const newHasData = [...prev];
      data.forEach(item => {
        const channelId = Number(item.channelId ?? item.id ?? item.channel ?? item.ch);
        if (Number.isFinite(channelId)) {
          const pageChannelIndex = isOutput ? (pageConfig.inputChannels + channelId) : channelId;
          if (pageChannelIndex >= 1 && pageChannelIndex <= pageConfig.totalChannels) {
            newHasData[pageChannelIndex - 1] = true;
          }
        }
      });
      return newHasData;
    });
  }, [pageConfig]);

  // Handle WebSocket messages
  const handleWebSocketMessage = useCallback((event) => {
    try {
      const data = JSON.parse(event.data);
      
      // Handle UDP data format: array of 19 values (float or "-inf")
      if (Array.isArray(data) && data.length === 19) {
        // Convert the UDP array format to the expected format
        const processedData = data.map((value, index) => ({
          channelId: index + 1,
          lufs: value === "-inf" ? -100 : parseFloat(value), // Convert "-inf" to very low value
          value: value === "-inf" ? -100 : parseFloat(value),
          db: value === "-inf" ? -100 : parseFloat(value),
          l: value === "-inf" ? -100 : parseFloat(value)
        }));
        
        // If pageConfig is available, process immediately, otherwise store for later
        if (pageConfig) {
          updateRealtimeData(processedData, false);
        } else {
          setPendingData(processedData);
        }
      }
    } catch (error) {
      console.error('WebSocket message parsing error:', error);
    }
  }, [updateRealtimeData, pageConfig]);

  // WebSocket connection for real-time data
  const { isConnected, sendMessage } = useWebSocket(getUdpReadingWebSocketUrl(), {
    enabled: true, // Always enabled
    onMessage: handleWebSocketMessage,
    onOpen: () => {
      // WebSocket connected
    },
    onClose: (event) => {
      // WebSocket disconnected
    },
    onError: (error) => {
      console.error('WebSocket connection failed:', error);
    },
    reconnectInterval: 5000, // 增加重连间隔到5秒
    maxReconnectAttempts: 3, // 减少重连次数
  });

  // Initialize page configuration
  useEffect(() => {
    const config = getPageConfig(pageOrder);
    setPageConfig(config);
    
    if (config) {
      const totalChannels = config.totalChannels;
      setRealtimeTargets(new Array(totalChannels).fill(null));
      setRealtimeAlarmTargets(new Array(totalChannels).fill(false));
      setDisplayedLevels(new Array(totalChannels).fill(null));
      setHasRealtimeData(new Array(totalChannels).fill(false));
    }
  }, [pageOrder]);

  // Process pending data when pageConfig becomes available
  useEffect(() => {
    if (pageConfig && pendingData.length > 0) {
      updateRealtimeData(pendingData, false);
      setPendingData([]); // Clear pending data
    }
  }, [pageConfig, pendingData, updateRealtimeData]);





  // Handle navigation between pages
  const handlePageNavigation = (targetPage) => {
    navigate(`/page/${targetPage}`);
  };

  // Get page title based on page order
  const getPageTitle = () => {
    const titles = {
      '1': '翻译-电平监控',
      '2': '备-鲁谷707-城楼-1-2',
      '3': '主备-东华表-3',
      '4': '主备-86号-4',
      '5': '主备-西华表-5'
    };
    return titles[pageOrder] || '翻译-电平监控';
  };

  if (!pageConfig) {
    return <div>Loading...</div>;
  }

  return (
    <div className="viewport">
      <div className="container">
        <PageHeader
          pageOrder={pageOrder}
          currentPath={location.pathname}
          onPageNavigation={handlePageNavigation}
        />
        
        <ChannelsGrid
          pageConfig={pageConfig}
          pageOrder={pageOrder}
          realtimeTargets={realtimeTargets}
          realtimeAlarmTargets={realtimeAlarmTargets}
          displayedLevels={displayedLevels}
          setDisplayedLevels={setDisplayedLevels}
          hasRealtimeData={hasRealtimeData}
        />
      </div>
    </div>
  );
};

export default AudioLevelMonitor;
