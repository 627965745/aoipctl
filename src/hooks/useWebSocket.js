import { useEffect, useRef, useState, useCallback } from 'react';

const useWebSocket = (url, options = {}) => {
  const {
    onOpen,
    onMessage,
    onClose,
    onError,
    reconnectInterval = 2000,
    maxReconnectAttempts = Infinity,
    enabled = true, // 新增：是否启用连接
  } = options;

  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);

  const connect = useCallback(() => {
    try {      
      // Clean up any existing connection first
      if (wsRef.current) {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          console.log('WebSocket already open, skipping connection');
          return;
        }
        // Close any connecting/closing websockets
        if (wsRef.current.readyState === WebSocket.CONNECTING || wsRef.current.readyState === WebSocket.CLOSING) {
          console.log('Cleaning up previous WebSocket connection');
          wsRef.current.close();
        }
      }

      console.log('Creating new WebSocket connection to:', url);
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.addEventListener('open', (event) => {
        setIsConnected(true);
        setError(null);
        reconnectAttemptsRef.current = 0;
        console.log(`WebSocket connected: ${url}`);
        
        if (onOpen) {
          onOpen(event);
        }
      });

      ws.addEventListener('message', (event) => {
        if (onMessage) {
          onMessage(event);
        }
      });

      ws.addEventListener('close', (event) => {
        setIsConnected(false);
        console.log(`WebSocket disconnected: ${url}`);
        
        if (onClose) {
          onClose(event);
        }

        // Attempt reconnection if within limits and enabled
        if (enabled && reconnectAttemptsRef.current < maxReconnectAttempts) {
          reconnectAttemptsRef.current += 1;
          console.log(`Attempting to reconnect... (${reconnectAttemptsRef.current}/${maxReconnectAttempts})`);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, reconnectInterval);
        }
      });

      ws.addEventListener('error', (event) => {
        console.error(`WebSocket error: ${url}`, event);
        setError(event);
        
        if (onError) {
          onError(event);
        }

        try {
          ws.close();
        } catch (e) {
          // Ignore errors when closing
        }
      });

    } catch (err) {
      console.error('WebSocket connection failed:', err);
      setError(err);
      
      // Retry connection after interval if enabled
      if (enabled && reconnectAttemptsRef.current < maxReconnectAttempts) {
        reconnectAttemptsRef.current += 1;
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, reconnectInterval);
      }
    }
  }, [url, onOpen, onMessage, onClose, onError, reconnectInterval, maxReconnectAttempts, enabled]);

  const disconnect = useCallback(() => {
    console.log('Disconnecting WebSocket...');
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (wsRef.current) {
      // Only close if not already closed
      if (wsRef.current.readyState !== WebSocket.CLOSED) {
        wsRef.current.close();
      }
      wsRef.current = null;
    }

    setIsConnected(false);
  }, []);

  const sendMessage = useCallback((message) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      try {
        const data = typeof message === 'string' ? message : JSON.stringify(message);
        wsRef.current.send(data);
        return true;
      } catch (err) {
        console.error('Failed to send WebSocket message:', err);
        setError(err);
        return false;
      }
    }
    return false;
  }, []);

  // Store enabled state in ref to avoid recreating callbacks
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  // Initialize connection
  useEffect(() => {
    let connectTimer;
    
    if (enabled) {
      // Add a small delay to prevent rapid connect/disconnect cycles in React development mode
      connectTimer = setTimeout(() => {
        if (enabledRef.current) { // Check current enabled state
          connect();
        }
      }, 200);
    } else {
      disconnect();
    }
    
    return () => {
      if (connectTimer) {
        clearTimeout(connectTimer);
      }
      disconnect();
    };
  }, [enabled, url]); // Only depend on enabled and url

  return {
    isConnected,
    error,
    sendMessage,
    connect,
    disconnect,
  };
};

export default useWebSocket;
