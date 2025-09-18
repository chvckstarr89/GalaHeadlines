import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import { log } from './vite';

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

export class WebSocketManager {
  private wss: WebSocketServer;
  private clients: Set<WebSocket> = new Set();
  private heartbeatInterval: NodeJS.Timeout;

  constructor(server: Server) {
    this.wss = new WebSocketServer({ 
      server,
      path: '/ws'
    });

    this.setupWebSocketServer();
    this.startHeartbeat();
    
    log('WebSocket server initialized on /ws', 'websocket');
  }

  private setupWebSocketServer() {
    this.wss.on('connection', (ws: WebSocket, request) => {
      log(`New WebSocket connection from ${request.socket.remoteAddress}`, 'websocket');
      
      // Add client to active connections
      this.clients.add(ws);

      // Send welcome message
      this.sendToClient(ws, {
        type: 'connected',
        payload: { message: 'WebSocket connection established' }
      });

      // Handle incoming messages
      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString()) as WebSocketMessage;
          this.handleClientMessage(ws, message);
        } catch (error) {
          log(`Invalid WebSocket message format: ${error}`, 'websocket');
        }
      });

      // Handle client disconnect
      ws.on('close', (code, reason) => {
        this.clients.delete(ws);
        log(`WebSocket client disconnected: ${code} ${reason}`, 'websocket');
      });

      // Handle errors
      ws.on('error', (error) => {
        log(`WebSocket error: ${error.message}`, 'websocket');
        this.clients.delete(ws);
      });

      // Setup ping/pong for connection health
      ws.on('pong', () => {
        (ws as any).isAlive = true;
      });
    });
  }

  private handleClientMessage(ws: WebSocket, message: WebSocketMessage) {
    switch (message.type) {
      case 'ping':
        this.sendToClient(ws, { type: 'pong' });
        break;
      case 'subscribe':
        // Handle subscription to specific headlines if needed
        log(`Client subscribed to: ${JSON.stringify(message.payload)}`, 'websocket');
        break;
      default:
        log(`Unknown message type: ${message.type}`, 'websocket');
    }
  }

  private sendToClient(ws: WebSocket, message: WebSocketMessage) {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(message));
      } catch (error) {
        log(`Failed to send message to client: ${error}`, 'websocket');
      }
    }
  }

  private startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      this.clients.forEach((ws) => {
        if ((ws as any).isAlive === false) {
          log('Terminating unresponsive WebSocket connection', 'websocket');
          this.clients.delete(ws);
          return ws.terminate();
        }

        (ws as any).isAlive = false;
        if (ws.readyState === WebSocket.OPEN) {
          ws.ping();
        }
      });
    }, 30000); // 30 seconds
  }

  public broadcastViewUpdate(headlineId: string, views: number) {
    const message: ViewUpdateMessage = {
      type: 'view_updated',
      payload: {
        headlineId,
        views
      }
    };

    let successCount = 0;
    let failCount = 0;

    this.clients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify(message));
          successCount++;
        } catch (error) {
          failCount++;
          log(`Failed to broadcast to client: ${error}`, 'websocket');
        }
      } else {
        // Clean up dead connections
        this.clients.delete(ws);
        failCount++;
      }
    });

    log(`Broadcasted view update for headline ${headlineId}: ${successCount} success, ${failCount} failed`, 'websocket');
  }

  public broadcast(message: WebSocketMessage) {
    this.clients.forEach((ws) => {
      this.sendToClient(ws, message);
    });
  }

  public getConnectionCount(): number {
    return this.clients.size;
  }

  public close() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
    
    this.clients.forEach((ws) => {
      ws.close();
    });
    
    this.wss.close();
    log('WebSocket server closed', 'websocket');
  }
}

// Global WebSocket manager instance
let wsManager: WebSocketManager | null = null;

export function initWebSocketManager(server: Server): WebSocketManager {
  if (!wsManager) {
    wsManager = new WebSocketManager(server);
  }
  return wsManager;
}

export function getWebSocketManager(): WebSocketManager | null {
  return wsManager;
}