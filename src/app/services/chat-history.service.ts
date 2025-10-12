import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface ChatMessage {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
  isLoading?: boolean;
  suggestions?: string[];
  confidence?: number;
  dataSources?: string[];
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: Date;
  lastMessageAt: Date;
  messageCount: number;
  messages: ChatMessage[];
}

export interface ChatExport {
  exportDate: string;
  version: string;
  totalSessions: number;
  totalMessages: number;
  sessions: ChatSession[];
}

@Injectable({
  providedIn: 'root'
})
export class ChatHistoryService {
  private readonly STORAGE_KEY = 'genai-chat-history';
  private readonly MAX_MESSAGES_PER_SESSION = 100;
  private readonly MAX_SESSIONS = 10;
  private readonly MAX_TOTAL_MESSAGES = 500;

  private currentSessionSubject = new BehaviorSubject<ChatSession | null>(null);
  private sessionsSubject = new BehaviorSubject<ChatSession[]>([]);

  public currentSession$ = this.currentSessionSubject.asObservable();
  public sessions$ = this.sessionsSubject.asObservable();

  constructor() {
    this.loadSessions();
  }

  /**
   * Create a new chat session
   */
  createSession(title?: string): ChatSession {
    const session: ChatSession = {
      id: this.generateSessionId(),
      title: title || `Chat ${new Date().toLocaleDateString()}`,
      createdAt: new Date(),
      lastMessageAt: new Date(),
      messageCount: 0,
      messages: []
    };

    this.addSession(session);
    this.setCurrentSession(session);
    return session;
  }

  /**
   * Add a message to the current session
   */
  addMessage(message: ChatMessage): void {
    const currentSession = this.currentSessionSubject.value;
    if (!currentSession) {
      this.createSession();
      return this.addMessage(message);
    }

    // Add message to current session
    currentSession.messages.push(message);
    currentSession.messageCount = currentSession.messages.length;
    currentSession.lastMessageAt = new Date();

    // Update session title if it's the first user message
    if (currentSession.messages.length === 1 && message.isUser) {
      currentSession.title = this.generateSessionTitle(message.content);
    }

    // Trim messages if over limit
    if (currentSession.messages.length > this.MAX_MESSAGES_PER_SESSION) {
      currentSession.messages = currentSession.messages.slice(-this.MAX_MESSAGES_PER_SESSION);
      currentSession.messageCount = currentSession.messages.length;
    }

    this.updateSession(currentSession);
    this.saveSessions();
  }

  /**
   * Get messages from current session
   */
  getCurrentMessages(): ChatMessage[] {
    const currentSession = this.currentSessionSubject.value;
    return currentSession ? currentSession.messages : [];
  }

  /**
   * Set the current session
   */
  setCurrentSession(session: ChatSession): void {
    this.currentSessionSubject.next(session);
  }

  /**
   * Get all sessions
   */
  getSessions(): ChatSession[] {
    return this.sessionsSubject.value;
  }

  /**
   * Load a specific session
   */
  loadSession(sessionId: string): boolean {
    const sessions = this.sessionsSubject.value;
    const session = sessions.find(s => s.id === sessionId);
    
    if (session) {
      this.setCurrentSession(session);
      return true;
    }
    
    return false;
  }

  /**
   * Clear current session messages
   */
  clearCurrentSession(): void {
    const currentSession = this.currentSessionSubject.value;
    if (currentSession) {
      currentSession.messages = [];
      currentSession.messageCount = 0;
      this.updateSession(currentSession);
      this.saveSessions();
    }
  }

  /**
   * Delete a session
   */
  deleteSession(sessionId: string): boolean {
    const sessions = this.sessionsSubject.value;
    const filteredSessions = sessions.filter(s => s.id !== sessionId);
    
    if (filteredSessions.length !== sessions.length) {
      this.sessionsSubject.next(filteredSessions);
      this.saveSessions();
      
      // If we deleted the current session, create a new one
      const currentSession = this.currentSessionSubject.value;
      if (currentSession && currentSession.id === sessionId) {
        this.createSession();
      }
      
      return true;
    }
    
    return false;
  }

  /**
   * Clear all sessions
   */
  clearAllSessions(): void {
    this.sessionsSubject.next([]);
    this.currentSessionSubject.next(null);
    this.saveSessions();
  }

  /**
   * Export chat history
   */
  exportChat(format: 'json' | 'txt' = 'json'): void {
    const sessions = this.sessionsSubject.value;
    const totalMessages = sessions.reduce((sum, session) => sum + session.messageCount, 0);
    
    const exportData: ChatExport = {
      exportDate: new Date().toISOString(),
      version: '1.0',
      totalSessions: sessions.length,
      totalMessages,
      sessions: sessions.map(session => ({
        ...session,
        messages: session.messages.map(msg => ({
          ...msg,
          timestamp: msg.timestamp
        }))
      }))
    };

    if (format === 'json') {
      this.downloadJSON(exportData);
    } else {
      this.downloadTXT(exportData);
    }
  }

  /**
   * Import chat history
   */
  importChat(file: File): Promise<boolean> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string) as ChatExport;
          
          if (this.validateImportData(data)) {
            this.importSessions(data.sessions);
            resolve(true);
          } else {
            reject(new Error('Invalid import data format'));
          }
        } catch (error) {
          reject(error);
        }
      };
      
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  /**
   * Get chat statistics
   */
  getChatStatistics(): any {
    const sessions = this.sessionsSubject.value;
    const totalMessages = sessions.reduce((sum, session) => sum + session.messageCount, 0);
    const userMessages = sessions.reduce((sum, session) => 
      sum + session.messages.filter(msg => msg.isUser).length, 0);
    const aiMessages = totalMessages - userMessages;
    
    const oldestSession = sessions.length > 0 
      ? new Date(Math.min(...sessions.map(s => s.createdAt.getTime())))
      : null;
    
    const newestSession = sessions.length > 0
      ? new Date(Math.max(...sessions.map(s => s.lastMessageAt.getTime())))
      : null;

    return {
      totalSessions: sessions.length,
      totalMessages,
      userMessages,
      aiMessages,
      averageMessagesPerSession: sessions.length > 0 ? totalMessages / sessions.length : 0,
      oldestSession,
      newestSession,
      storageSize: this.getStorageSize()
    };
  }

  /**
   * Private methods
   */

  private addSession(session: ChatSession): void {
    const sessions = this.sessionsSubject.value;
    sessions.unshift(session); // Add to beginning
    
    // Limit number of sessions
    if (sessions.length > this.MAX_SESSIONS) {
      sessions.splice(this.MAX_SESSIONS);
    }
    
    this.sessionsSubject.next(sessions);
  }

  private updateSession(updatedSession: ChatSession): void {
    const sessions = this.sessionsSubject.value;
    const index = sessions.findIndex(s => s.id === updatedSession.id);
    
    if (index !== -1) {
      sessions[index] = updatedSession;
      this.sessionsSubject.next(sessions);
    }
  }

  private loadSessions(): void {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved) {
        const data = JSON.parse(saved);
        const sessions: ChatSession[] = data.sessions.map((session: any) => ({
          ...session,
          createdAt: new Date(session.createdAt),
          lastMessageAt: new Date(session.lastMessageAt),
          messages: session.messages.map((msg: any) => ({
            ...msg,
            timestamp: new Date(msg.timestamp)
          }))
        }));
        
        this.sessionsSubject.next(sessions);
        
        // Set the most recent session as current
        if (sessions.length > 0) {
          const mostRecent = sessions.reduce((latest, current) => 
            current.lastMessageAt > latest.lastMessageAt ? current : latest);
          this.setCurrentSession(mostRecent);
        }
      }
    } catch (error) {
      console.error('Error loading chat sessions:', error);
      this.sessionsSubject.next([]);
    }
  }

  private saveSessions(): void {
    try {
      const sessions = this.sessionsSubject.value;
      const data = {
        version: '1.0',
        exportDate: new Date().toISOString(),
        sessions: sessions.map(session => ({
          ...session,
          createdAt: session.createdAt,
          lastMessageAt: session.lastMessageAt,
          messages: session.messages.map(msg => ({
            ...msg,
            timestamp: msg.timestamp
          }))
        }))
      };
      
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving chat sessions:', error);
    }
  }

  private generateSessionId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  private generateSessionTitle(firstMessage: string): string {
    const words = firstMessage.split(' ').slice(0, 5);
    return words.join(' ') + (words.length < firstMessage.split(' ').length ? '...' : '');
  }

  private downloadJSON(data: ChatExport): void {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    this.downloadFile(blob, `genai-chat-export-${new Date().toISOString().split('T')[0]}.json`);
  }

  private downloadTXT(data: ChatExport): void {
    let content = `GenAI Chat Export\n`;
    content += `Export Date: ${data.exportDate}\n`;
    content += `Total Sessions: ${data.totalSessions}\n`;
    content += `Total Messages: ${data.totalMessages}\n\n`;
    
    data.sessions.forEach((session, index) => {
      content += `Session ${index + 1}: ${session.title}\n`;
      content += `Created: ${session.createdAt.toLocaleString()}\n`;
      content += `Messages: ${session.messageCount}\n\n`;
      
      session.messages.forEach(msg => {
        const sender = msg.isUser ? 'User' : 'AI';
        const timestamp = msg.timestamp.toLocaleString();
        content += `[${timestamp}] ${sender}: ${msg.content}\n`;
      });
      
      content += `\n---\n\n`;
    });
    
    const blob = new Blob([content], { type: 'text/plain' });
    this.downloadFile(blob, `genai-chat-export-${new Date().toISOString().split('T')[0]}.txt`);
  }

  private downloadFile(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  private validateImportData(data: any): boolean {
    return data && 
           data.version && 
           data.sessions && 
           Array.isArray(data.sessions) &&
           data.sessions.every((session: any) => 
             session.id && session.title && session.messages && Array.isArray(session.messages));
  }

  private importSessions(sessions: ChatSession[]): void {
    // Convert imported sessions to proper format
    const convertedSessions = sessions.map(session => ({
      ...session,
      createdAt: new Date(session.createdAt),
      lastMessageAt: new Date(session.lastMessageAt),
      messages: session.messages.map(msg => ({
        ...msg,
        timestamp: new Date(msg.timestamp)
      }))
    }));
    
    this.sessionsSubject.next(convertedSessions);
    this.saveSessions();
  }

  private getStorageSize(): string {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      if (data) {
        const sizeInBytes = new Blob([data]).size;
        const sizeInKB = sizeInBytes / 1024;
        return sizeInKB < 1024 ? `${sizeInKB.toFixed(1)} KB` : `${(sizeInKB / 1024).toFixed(1)} MB`;
      }
    } catch (error) {
      console.error('Error calculating storage size:', error);
    }
    return '0 KB';
  }
}
