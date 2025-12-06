
export enum SyncStatus {
  PENDING = 'PENDING',
  UPLOADING = 'UPLOADING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED'
}

export interface AIAnalysis {
  tags: string[];
  rating: number; // 1-10
  suggestedFilename: string;
  lightingCondition: string;
}

export interface PhotoData {
  id: string;
  url: string; // Base64 or Object URL
  timestamp: number;
  syncStatus: SyncStatus;
  aiAnalysis?: AIAnalysis;
}

export interface DashboardStats {
  totalShots: number;
  pendingSync: number;
  averageRating: number;
}

export interface AppSettings {
  resolution: 'high' | 'medium' | 'low';
  aspectRatio: '16:9' | '4:3' | '1:1';
  timerDelay: number; // 0, 3, 5, 10
}
