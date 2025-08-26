import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DynamicChannelsGrid from './DynamicChannelsGrid';
import useWebSocket from '../hooks/useWebSocket';
import './ChannelStyles.css';

const RouteMonitor = () => {
  const navigate = useNavigate();
  const [routesData, setRoutesData] = useState(null);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [channelData, setChannelData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastDataReceived, setLastDataReceived] = useState(null);
  const [isDataConnected, setIsDataConnected] = useState(false);

  // Fetch routes data on component mount
  const fetchRoutes = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`${process.env.NODE_ENV === 'development' ? 'http://localhost:52097' : window.location.origin}/getRoutes`);
      const result = await response.json();
      
      if (result.status === 0 && result.data) {
        setRoutesData(result.data);
        
        // Auto-select first route and first channel
        const firstRouteKey = Object.keys(result.data)[0];
        if (firstRouteKey && result.data[firstRouteKey].length > 0) {
          setSelectedRoute(firstRouteKey);
          setSelectedChannel(result.data[firstRouteKey][0]);
        }
      } else {
        setError(result.message || 'Failed to load routes');
      }
    } catch (err) {
      setError('Failed to fetch routes: ' + err.message);
      console.error('Error fetching routes:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoutes();
  }, [fetchRoutes]);

  // Monitor data timeout - mark as disconnected if no data for 3 seconds
  useEffect(() => {
    if (!lastDataReceived) return;

    const timeoutId = setTimeout(() => {
      setIsDataConnected(false);
    }, 3000); // 3 seconds timeout

    return () => clearTimeout(timeoutId);
  }, [lastDataReceived]);

  // Reset data connection status when channel changes and initialize empty channels
  useEffect(() => {
    setLastDataReceived(null);
    setIsDataConnected(false);
    
    // Initialize channels based on selected channel range
    if (selectedChannel && selectedChannel.range) {
      const [inCount, outCount] = selectedChannel.range;
      
      // Helper function to get channel name based on array length and index
      const getChannelName = (arrayLength, index, isInput) => {
        const number = index + 1;
        const suffix = isInput ? `in${number}` : `out${number}`;
        
        if (arrayLength === 2) {
          // 2-element array is always "中文" and "原声"
          return index === 0 ? `中文 analog ${suffix}` : `原声 analog ${suffix}`;
        } else if (arrayLength === 19) {
          // 19-element array is always the 19 languages
          const languageLabels = [
            "英语", "俄语", "朝鲜语", "阿拉伯语", "法语", "西班牙语",
            "柬埔寨语", "印尼语", "老挝语", "马来语", "泰语", "缅甸语",
            "波斯语", "塞尔维亚语", "斯洛伐克语", "越南语", "韩语", "土耳其语", "葡萄牙语"
          ];
          return `${languageLabels[index] || `语言${number}`} analog ${suffix}`;
        } else {
          // Fallback for other array lengths
          return `信号${number} analog ${suffix}`;
        }
      };
      
      // Create input channels
      const inputChannels = Array.from({ length: inCount }, (_, index) => ({
        channelId: index + 1,
        channelName: getChannelName(inCount, index, true),
        lufs: null, // No data initially
        isAlarm: false,
        type: 'input'
      }));
      
      // Create output channels
      const outputChannels = Array.from({ length: outCount }, (_, index) => ({
        channelId: inCount + index + 1,
        channelName: getChannelName(outCount, index, false),
        lufs: null, // No data initially
        isAlarm: false,
        type: 'output'
      }));
      
      // Set initial empty channels
      const initialChannels = [...inputChannels, ...outputChannels];
      setChannelData(initialChannels);
    } else {
      setChannelData([]);
    }
  }, [selectedChannel]);

  // WebSocket URL based on selected channel
  const getWebSocketUrl = useCallback(() => {
    if (!selectedChannel) return null;
    
    const baseUrl = process.env.NODE_ENV === 'development' 
      ? `ws://localhost:52097` 
      : `ws://${window.location.host}`;
    
    return `${baseUrl}/udpReading?host=${selectedChannel.host}&port=${selectedChannel.port}`;
  }, [selectedChannel]);

  // Handle WebSocket messages
  const handleWebSocketMessage = useCallback((event) => {
    try {
      const data = JSON.parse(event.data);
      
      // Handle new UDP data format: {in: [], out: []}
      if (data && typeof data === 'object' && data.in && data.out) {
        // Update last data received timestamp
        setLastDataReceived(Date.now());
        setIsDataConnected(true);
        
        // Update existing channel data with new values
        setChannelData(prevChannels => {
          return prevChannels.map(channel => {
            let newValue = null;
            
            if (channel.type === 'input') {
              // For input channels, get value from 'in' array
              const inputIndex = channel.channelId - 1;
              if (inputIndex < data.in.length) {
                newValue = data.in[inputIndex];
              }
            } else if (channel.type === 'output') {
              // For output channels, get value from 'out' array
              // Calculate output index based on total input channels
              const inputChannelCount = prevChannels.filter(ch => ch.type === 'input').length;
              const outputIndex = channel.channelId - inputChannelCount - 1;
              if (outputIndex >= 0 && outputIndex < data.out.length) {
                newValue = data.out[outputIndex];
              }
            }
            
            if (newValue !== null) {
              const lufsValue = newValue === "-inf" ? -100 : parseFloat(newValue);
              return {
                ...channel,
                lufs: lufsValue,
                isAlarm: lufsValue <= -40
              };
            }
            
            return channel;
          });
        });
      }
      // Fallback for old array format (backward compatibility)
      else if (Array.isArray(data)) {
        // Update last data received timestamp
        setLastDataReceived(Date.now());
        setIsDataConnected(true);
        
        // Update existing channels with array data
        setChannelData(prevChannels => {
          return prevChannels.map((channel, index) => {
            if (index < data.length) {
              const value = data[index];
              const lufsValue = value === "-inf" ? -100 : parseFloat(value);
              return {
                ...channel,
                lufs: lufsValue,
                isAlarm: lufsValue <= -40
              };
            }
            return channel;
          });
        });
      }
    } catch (error) {
      console.error('WebSocket message parsing error:', error);
    }
  }, []);

  // WebSocket connection
  const { isConnected } = useWebSocket(getWebSocketUrl(), {
    enabled: !!selectedChannel,
    onMessage: handleWebSocketMessage,
    onOpen: () => {
      console.log('WebSocket connected for channel:', selectedChannel?.name);
    },
    onClose: () => {
      console.log('WebSocket disconnected');
    },
    onError: (error) => {
      console.error('WebSocket connection failed:', error);
    },
  });

  // Handle route selection
  const handleRouteSelect = (routeKey) => {
    setSelectedRoute(routeKey);
    // Auto-select first channel of the new route
    if (routesData[routeKey] && routesData[routeKey].length > 0) {
      setSelectedChannel(routesData[routeKey][0]);
    }
  };

  // Handle channel selection
  const handleChannelSelect = (channel) => {
    setSelectedChannel(channel);
    
    // Find and update the route that contains this channel
    if (routesData) {
      Object.keys(routesData).forEach(routeKey => {
        if (routesData[routeKey].includes(channel)) {
          setSelectedRoute(routeKey);
        }
      });
    }
  };

  if (loading) {
    return (
      <div className="viewport">
        <div className="loading-state">
          <div>Loading routes...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="viewport">
        <div className="error-state">
          <div>Error: {error}</div>
        </div>
      </div>
    );
  }

  if (!routesData) {
    return (
      <div className="viewport">
        <div className="empty-state">
          <div>No routes data available</div>
        </div>
      </div>
    );
  }

  return (
    <div className="viewport">
      <div style={{ display: 'flex', height: '100vh' }}>
        {/* Left sidebar for routes */}
        <div className="route-sidebar">
          <div className="route-sidebar-header">
            线路选择
          </div>
          
          <div className="route-list">
            {Object.keys(routesData).map((routeKey) => (
              <div key={routeKey}>
                <div
                  onClick={() => handleRouteSelect(routeKey)}
                  className={`route-item ${selectedRoute === routeKey ? 'selected' : ''}`}
                >
                  {routeKey}
                </div>
                
                {/* Always show channels for all routes */}
                <div className="channel-list">
                  {routesData[routeKey].map((channel, index) => (
                    <div
                      key={index}
                      onClick={() => handleChannelSelect(channel)}
                      className={`channel-item ${selectedChannel === channel ? 'selected' : ''}`}
                    >
                      {channel.name}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          

        </div>

        {/* Main content area */}
        <div className="main-content">
          {/* Header */}
          <div className="content-header">
            <h2 className="header-left">
              {selectedChannel ? `${selectedRoute} - ${selectedChannel.name}` : '请选择频道'}
            </h2>
            <div className="header-center">
              <h1>电平监控</h1>
            </div>
            {selectedChannel && (
              <div className="header-right">
                <div className="host-info">
                  {selectedChannel.host}:{selectedChannel.port}
                </div>
                <div className={`connection-status ${isConnected && isDataConnected ? 'connected' : 'disconnected'}`}>
                  {isConnected && isDataConnected ? '● 已连接' : '○ 已断开'}
                </div>
              </div>
            )}
          </div>

          {/* Channels display */}
          <div className="content-body">
            {selectedChannel && channelData.length > 0 ? (
              <DynamicChannelsGrid
                channelData={channelData}
                totalChannels={channelData.length}
                selectedChannel={selectedChannel}
                isConnected={isConnected && isDataConnected}
              />
            ) : (
              <div className="empty-state">
                {selectedChannel ? '等待数据...' : '请选择一个频道'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RouteMonitor;
