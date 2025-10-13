export interface ResolutionAction {
  id: string;
  exceptionId: string;
  userId: string;
  action: ResolutionActionType;
  reason?: string;
  timestamp: Date;
  previousState: ExceptionState;
  newState: ExceptionState;
  confidence?: number;
  isAutoApplied?: boolean;
  vendorId?: string;
  category?: string;
  amount?: number;
}

export type ResolutionActionType = 
  | 'APPROVE' 
  | 'REJECT' 
  | 'ADJUST' 
  | 'ESCALATE' 
  | 'PENDING_REVIEW' 
  | 'AUTO_RESOLVED';

export interface ExceptionState {
  status: 'OPEN' | 'RESOLVED' | 'ESCALATED' | 'PENDING_REVIEW';
  resolution?: string;
  resolvedBy?: string;
  resolvedAt?: Date;
  notes?: string;
}

export interface ResolutionPattern {
  id: string;
  vendorId?: string;
  category: string;
  amountRange: {
    min: number;
    max: number;
  };
  actionTaken: ResolutionActionType;
  frequency: number;
  successRate: number;
  confidence: number;
  lastUsed: Date;
  createdAt: Date;
}

export interface ResolutionRecommendation {
  exceptionId: string;
  suggestedAction: ResolutionActionType;
  confidence: number;
  reasoning: string;
  similarCases: number;
  userOverride?: boolean;
  patternId?: string;
}

export interface ResolutionContext {
  vendorId?: string;
  category?: string;
  amount?: number;
  severity?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  userId?: string;
}

export interface ResolutionFilter {
  vendorId?: string;
  category?: string;
  severity?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  actionType?: ResolutionActionType;
  userId?: string;
}

export interface ResolutionStatistics {
  totalResolutions: number;
  autoResolutions: number;
  manualResolutions: number;
  successRate: number;
  averageConfidence: number;
  topPatterns: ResolutionPattern[];
  recentActivity: ResolutionAction[];
  vendorBreakdown: VendorResolutionStats[];
  categoryBreakdown: CategoryResolutionStats[];
}

export interface VendorResolutionStats {
  vendorId: string;
  vendorName: string;
  totalResolutions: number;
  autoResolutions: number;
  successRate: number;
  averageConfidence: number;
}

export interface CategoryResolutionStats {
  category: string;
  totalResolutions: number;
  autoResolutions: number;
  successRate: number;
  averageConfidence: number;
}

export interface ResolutionOption {
  action: ResolutionActionType;
  label: string;
  description: string;
  icon: string;
  color: string;
  requiresReason: boolean;
  isRecommended?: boolean;
  confidence?: number;
}

export interface BulkResolutionRequest {
  exceptionIds: string[];
  action: ResolutionActionType;
  reason?: string;
  filters?: ResolutionFilter;
}

export interface ResolutionHistory {
  id: string;
  exceptionId: string;
  action: ResolutionAction;
  context: ResolutionContext;
  timestamp: Date;
  success: boolean;
  errorMessage?: string;
}

export interface LearningData {
  patterns: ResolutionPattern[];
  actions: ResolutionAction[];
  statistics: ResolutionStatistics;
  lastTraining: Date;
  modelVersion: string;
}

export interface CategoryResolutionGuideline {
  category: string;
  displayName: string;
  description: string;
  recommendations: string[];
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  estimatedResolutionTime: string;
  requiredActions: string[];
  escalationCriteria?: string;
}
