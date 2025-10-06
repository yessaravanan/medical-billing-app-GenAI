export interface ChatMessage {
  id: string;
  content: string;
  sender: 'user' | 'ai';
  timestamp: Date;
  rating: 'positive' | 'negative' | null;
  isUser?: boolean;
  text?: string;
  userRating?: 'positive' | 'negative' | null;
  reported?: boolean;
  suggestions?: string[];
  responseTime?: number;
  patternMatched?: string;
  dataSources?: string;
  parsedResponse?: {
    html?: string;
    indicator?: string;
    hasTable?: boolean;
    hasList?: boolean;
  };
}
