import { useEffect, useRef, useState, useCallback } from 'react';
import { getWebSocketClient, WebSocketClient, WebSocketEventType } from '@/lib/websocket';

export interface UseWebSocketOptions {
  autoConnect?: boolean;
  reconnectOnMount?: boolean;
}

export interface WebSocketState {
  isConnected: boolean;
  connectionState: string;
  error: Event | null;
  lastMessage: any;
}

export function useWebSocket(options: UseWebSocketOptions = {}) {
  const { autoConnect = true, reconnectOnMount = true } = options;
  
  const [state, setState] = useState<WebSocketState>({
    isConnected: false,
    connectionState: 'CLOSED',
    error: null,
    lastMessage: null,
  });

  const clientRef = useRef<WebSocketClient | null>(null);
  const isInitializedRef = useRef(false);

  // Initialize client
  useEffect(() => {
    if (!isInitializedRef.current) {
      clientRef.current = getWebSocketClient();
      isInitializedRef.current = true;

      // Set up event handlers
      clientRef.current.on('connected', () => {
        setState(prev => ({
          ...prev,
          isConnected: true,
          connectionState: 'OPEN',
          error: null,
        }));
      });

      clientRef.current.on('disconnected', (event) => {
        setState(prev => ({
          ...prev,
          isConnected: false,
          connectionState: 'CLOSED',
        }));
      });

      clientRef.current.on('error', (error) => {
        setState(prev => ({
          ...prev,
          error,
          isConnected: false,
        }));
      });

      // Auto-connect if requested
      if (autoConnect) {
        clientRef.current.connect().catch((error) => {
          console.error('Failed to auto-connect WebSocket:', error);
        });
      }
    }
  }, [autoConnect]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (clientRef.current && !reconnectOnMount) {
        clientRef.current.disconnect();
      }
    };
  }, [reconnectOnMount]);

  const connect = useCallback(async () => {
    if (clientRef.current) {
      try {
        await clientRef.current.connect();
      } catch (error) {
        console.error('Failed to connect WebSocket:', error);
        throw error;
      }
    }
  }, []);

  const disconnect = useCallback(() => {
    if (clientRef.current) {
      clientRef.current.disconnect();
    }
  }, []);

  const send = useCallback((message: any) => {
    if (clientRef.current) {
      return clientRef.current.send(message);
    }
    return false;
  }, []);

  return {
    ...state,
    connect,
    disconnect,
    send,
    client: clientRef.current,
  };
}

export interface UseViewUpdatesOptions {
  headlineId?: string;
  onViewUpdate?: (headlineId: string, views: number) => void;
}

export function useViewUpdates(options: UseViewUpdatesOptions = {}) {
  const { headlineId, onViewUpdate } = options;
  const [viewCounts, setViewCounts] = useState<Record<string, number>>({});
  const websocket = useWebSocket();

  // Subscribe to view updates
  useEffect(() => {
    if (!websocket.client) return;

    const handleViewUpdate = (data: { headlineId: string; views: number }) => {
      setViewCounts(prev => ({
        ...prev,
        [data.headlineId]: data.views,
      }));
      
      // Call the callback if provided
      onViewUpdate?.(data.headlineId, data.views);
    };

    websocket.client.on('view_updated', handleViewUpdate);

    // Subscribe to specific headline if provided
    if (headlineId && websocket.isConnected) {
      websocket.client.subscribe(headlineId);
    }

    return () => {
      if (websocket.client) {
        websocket.client.off('view_updated');
        if (headlineId) {
          websocket.client.unsubscribe(headlineId);
        }
      }
    };
  }, [websocket.client, websocket.isConnected, headlineId, onViewUpdate]);

  // Re-subscribe when connection is established
  useEffect(() => {
    if (websocket.isConnected && headlineId && websocket.client) {
      websocket.client.subscribe(headlineId);
    }
  }, [websocket.isConnected, headlineId, websocket.client]);

  const getViewCount = useCallback((id: string): number | undefined => {
    return viewCounts[id];
  }, [viewCounts]);

  const getAllViewCounts = useCallback(() => {
    return { ...viewCounts };
  }, [viewCounts]);

  return {
    viewCounts,
    getViewCount,
    getAllViewCounts,
    isConnected: websocket.isConnected,
    connectionState: websocket.connectionState,
  };
}

export interface UseHeadlineViewsOptions {
  headlineId: string;
  onViewUpdate?: (views: number) => void;
  autoSubscribe?: boolean;
}

export function useHeadlineViews(options: UseHeadlineViewsOptions) {
  const { headlineId, onViewUpdate, autoSubscribe = true } = options;
  const [views, setViews] = useState<number | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  
  const websocket = useWebSocket();

  // Handle view updates for this specific headline
  useEffect(() => {
    if (!websocket.client) return;

    const handleViewUpdate = (data: { headlineId: string; views: number }) => {
      if (data.headlineId === headlineId) {
        setViews(data.views);
        onViewUpdate?.(data.views);
      }
    };

    websocket.client.on('view_updated', handleViewUpdate);

    return () => {
      if (websocket.client) {
        websocket.client.off('view_updated');
      }
    };
  }, [websocket.client, headlineId, onViewUpdate]);

  // Subscribe/unsubscribe to headline updates
  useEffect(() => {
    if (!websocket.client || !autoSubscribe) return;

    if (websocket.isConnected && !isSubscribed) {
      websocket.client.subscribe(headlineId);
      setIsSubscribed(true);
    }

    return () => {
      if (websocket.client && isSubscribed) {
        websocket.client.unsubscribe(headlineId);
        setIsSubscribed(false);
      }
    };
  }, [websocket.client, websocket.isConnected, headlineId, autoSubscribe, isSubscribed]);

  const manualSubscribe = useCallback(() => {
    if (websocket.client && websocket.isConnected) {
      websocket.client.subscribe(headlineId);
      setIsSubscribed(true);
    }
  }, [websocket.client, websocket.isConnected, headlineId]);

  const manualUnsubscribe = useCallback(() => {
    if (websocket.client) {
      websocket.client.unsubscribe(headlineId);
      setIsSubscribed(false);
    }
  }, [websocket.client, headlineId]);

  return {
    views,
    isSubscribed,
    isConnected: websocket.isConnected,
    connectionState: websocket.connectionState,
    subscribe: manualSubscribe,
    unsubscribe: manualUnsubscribe,
  };
}