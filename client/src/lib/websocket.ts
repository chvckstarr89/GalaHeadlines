// WebSocket utilities for real-time communication

export interface WebSocketMessage {
  type: string;
  payload?: any;
}

export interface ViewUpdateMessage extends WebSocketMessage {
  type: 'view_updated';
  payload: {
    headlineId: string;
    views: number;
  };
}

export type WebSocketEventType = 'connected' | 'view_updated' | 'pong' | 'error' | 'disconnected';

export interface WebSocketEventHandlers {
  connected?: () => void;
  view_updated?: (data: { headlineId: string; views: number }) => void;
  pong?: () => void;
  error?: (error: Event) => void;
  disconnected?: (event: CloseEvent) => void;
}

export class WebSocketClient {
  private ws: WebSocket | null = null;
  private url: string;
  private eventHandlers: WebSocketEventHandlers = {};
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000; // Start with 1 second
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private isManuallyDisconnected = false;

  constructor(url?: string) {
    // Construct WebSocket URL based on current page URL
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    this.url = url || `${protocol}//${host}/ws`;
  }

  public connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.isManuallyDisconnected = false;
        this.ws = new WebSocket(this.url);

        this.ws.onopen = () => {
          console.log('WebSocket connected to', this.url);
          this.reconnectAttempts = 0;
          this.reconnectDelay = 1000;
          this.startHeartbeat();
          this.eventHandlers.connected?.();
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const message: WebSocketMessage = JSON.parse(event.data);
            this.handleMessage(message);
          } catch (error) {
            console.error('Failed to parse WebSocket message:', error);
          }
        };

        this.ws.onclose = (event) => {
          console.log('WebSocket disconnected:', event.code, event.reason);
          this.stopHeartbeat();
          this.eventHandlers.disconnected?.(event);
          
          // Attempt to reconnect if not manually disconnected
          if (!this.isManuallyDisconnected && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.attemptReconnect();
          }
        };

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          this.eventHandlers.error?.(error);
          reject(error);
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  public disconnect(): void {
    this.isManuallyDisconnected = true;
    this.stopHeartbeat();
    
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  public send(message: WebSocketMessage): boolean {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(message));
        return true;
      } catch (error) {
        console.error('Failed to send WebSocket message:', error);
        return false;
      }
    }
    return false;
  }

  public on<T extends WebSocketEventType>(
    event: T,
    handler: T extends 'view_updated' 
      ? (data: { headlineId: string; views: number }) => void
      : T extends 'connected' | 'pong'
      ? () => void
      : T extends 'error'
      ? (error: Event) => void
      : T extends 'disconnected'
      ? (event: CloseEvent) => void
      : never
  ): void {
    (this.eventHandlers as any)[event] = handler;
  }

  public off(event: WebSocketEventType): void {
    delete (this.eventHandlers as any)[event];
  }

  public isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  public getConnectionState(): string {
    if (!this.ws) return 'CLOSED';
    
    switch (this.ws.readyState) {
      case WebSocket.CONNECTING:
        return 'CONNECTING';
      case WebSocket.OPEN:
        return 'OPEN';
      case WebSocket.CLOSING:
        return 'CLOSING';
      case WebSocket.CLOSED:
        return 'CLOSED';
      default:
        return 'UNKNOWN';
    }
  }

  private handleMessage(message: WebSocketMessage): void {
    switch (message.type) {
      case 'connected':
        // Connection confirmation handled in onopen
        break;
        
      case 'view_updated':
        if (message.payload?.headlineId && typeof message.payload?.views === 'number') {
          this.eventHandlers.view_updated?.(message.payload);
        }
        break;
        
      case 'pong':
        this.eventHandlers.pong?.();
        break;
        
      default:
        console.log('Received unknown message type:', message.type);
    }
  }

  private attemptReconnect(): void {
    if (this.isManuallyDisconnected) return;
    
    this.reconnectAttempts++;
    console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
    
    setTimeout(() => {
      this.connect().catch((error) => {
        console.error('Reconnection failed:', error);
        
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          console.error('Max reconnection attempts reached');
        }
      });
    }, this.reconnectDelay);
    
    // Exponential backoff with jitter
    this.reconnectDelay = Math.min(this.reconnectDelay * 2 + Math.random() * 1000, 30000);
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      if (this.isConnected()) {
        this.send({ type: 'ping' });
      }
    }, 30000); // Ping every 30 seconds
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  public subscribe(headlineId: string): void {
    this.send({
      type: 'subscribe',
      payload: { headlineId }
    });
  }

  public unsubscribe(headlineId: string): void {
    this.send({
      type: 'unsubscribe', 
      payload: { headlineId }
    });
  }
}

// Global WebSocket client instance
let globalWebSocketClient: WebSocketClient | null = null;

export function getWebSocketClient(): WebSocketClient {
  if (!globalWebSocketClient) {
    globalWebSocketClient = new WebSocketClient();
  }
  return globalWebSocketClient;
}

export function createWebSocketClient(url?: string): WebSocketClient {
  return new WebSocketClient(url);
}