import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import PageHeader from './PageHeader';
import ChannelsGrid from './ChannelsGrid';
import useWebSocket from '../hooks/useWebSocket';
import { getPageWebSocketUrl } from '../config/websocket';
import { getPageConfig } from '../utils/pageConfigs';

const TranslationMonitorPage = ({ pageOrder }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [pageConfig, setPageConfig] = useState(null);
  const [simulatedLevelsState, setSimulatedLevelsState] = useState([]);
  const [realtimeTargets, setRealtimeTargets] = useState([]);
  const [realtimeAlarmTargets, setRealtimeAlarmTargets] = useState([]);
  const [displayedLevels, setDisplayedLevels] = useState([]);
  const [hasRealtimeData, setHasRealtimeData] = useState([]);
  const [useRealData, setUseRealData] = useState(false);
  
  // WebSocket connection for real-time data
  const { isConnected, sendMessage } = useWebSocket(getPageWebSocketUrl(pageOrder), {
    onMessage: handleWebSocketMessage,
    onOpen: () => setUseRealData(true),
    onClose: () => setUseRealData(false),
  });

  // Initialize page configuration
  useEffect(() => {
    const config = getPageConfig(pageOrder);
    setPageConfig(config);
    
    if (config) {
      const totalChannels = config.totalChannels;
      setSimulatedLevelsState(new Array(totalChannels).fill(-10));
      setRealtimeTargets(new Array(totalChannels).fill(null));
      setRealtimeAlarmTargets(new Array(totalChannels).fill(false));
      setDisplayedLevels(new Array(totalChannels).fill(-10));
      setHasRealtimeData(new Array(totalChannels).fill(false));
    }
  }, [pageOrder]);

  // Handle WebSocket messages
  function handleWebSocketMessage(event) {
    try {
      const obj = JSON.parse(event.data);
      let inputs = [], outputs = [];
      
      if (obj && obj.type === 'levels') {
        inputs = Array.isArray(obj.inputs) ? obj.inputs : [];
        outputs = Array.isArray(obj.outputs) ? obj.outputs : [];
      } else if (obj && obj.type === 'levels-delta') {
        if (obj.domain === 'inputs') inputs = Array.isArray(obj.levels) ? obj.levels : [];
        if (obj.domain === 'outputs') outputs = Array.isArray(obj.levels) ? obj.levels : [];
      }
      
      if (inputs.length > 0 || outputs.length > 0) {
        setUseRealData(true);
        updateRealtimeData(inputs, false);
        updateRealtimeData(outputs, true);
      }
    } catch (error) {
      console.error('WebSocket message parsing error:', error);
    }
  }

  // Update real-time data
  const updateRealtimeData = useCallback((data, isOutput) => {
    if (!pageConfig) return;
    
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
          simulatedLevelsState={simulatedLevelsState}
          setSimulatedLevelsState={setSimulatedLevelsState}
          realtimeTargets={realtimeTargets}
          realtimeAlarmTargets={realtimeAlarmTargets}
          displayedLevels={displayedLevels}
          setDisplayedLevels={setDisplayedLevels}
          hasRealtimeData={hasRealtimeData}
          useRealData={useRealData}
        />
      </div>
    </div>
  );
};

export default TranslationMonitorPage;
