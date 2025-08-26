// WebSocket configuration utility
// Handles environment-based WebSocket URL generation

/**
 * Get the WebSocket base URL based on the current environment
 * @returns {string} The WebSocket base URL
 */
export const getWebSocketBaseUrl = () => {
  // Get the WebSocket URL from environment variables
  const envUrl = import.meta.env.VITE_WEBSOCKET_BASE_URL;
  
  if (envUrl) {
    // Handle dynamic location.host replacement in production
    if (envUrl.includes('$(location.host)')) {
      return envUrl.replace('$(location.host)', location.host);
    }
    return envUrl;
  }
  
  // Fallback to original logic if environment variable is not set
  const isDevelopment = import.meta.env.DEV;
  
  if (isDevelopment) {
    // Development environment - use localhost with specific port
    return 'ws://localhost:52097';
  } else {
    // Production environment - use current location host
    return `ws://${location.host}`;
  }
};

/**
 * Generate a WebSocket URL for a specific page
 * @param {string|number} pageOrder - The page number/order
 * @returns {string} Complete WebSocket URL
 */
export const getPageWebSocketUrl = (pageOrder) => {
  const baseUrl = getWebSocketBaseUrl();
  return `${baseUrl}/page/${pageOrder}`;
};

/**
 * Generate a WebSocket URL for UDP reading
 * @returns {string} Complete WebSocket URL for UDP reading
 */
export const getUdpReadingWebSocketUrl = () => {
  const baseUrl = getWebSocketBaseUrl();
  return `${baseUrl}/udpReading`;
};

// Legacy support - replace the template string pattern
export const replaceWebSocketTemplate = (templateUrl) => {
  if (templateUrl.includes('$(location.host)')) {
    const baseUrl = getWebSocketBaseUrl();
    return templateUrl.replace('ws://$(location.host)', baseUrl);
  }
  return templateUrl;
};
