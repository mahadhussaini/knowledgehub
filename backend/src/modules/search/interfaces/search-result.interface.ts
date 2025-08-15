import { User } from '../../users/entities/user.entity';
import { Workspace } from '../../workspaces/entities/workspace.entity';
import { Page } from '../../pages/entities/page.entity';
import { Comment } from '../../comments/entities/comment.entity';

export interface SearchResult {
  query: string;
  total: number;
  pages: Page[];
  workspaces: Workspace[];
  comments: Comment[];
  users: User[];
  suggestions: string[];
  filters: {
    applied: any;
    available: any;
  };
}

export interface SearchFilters {
  pageType?: string;
  status?: string;
  authorId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  visibility?: string;
  ownerId?: string;
  commentType?: string;
  role?: string;
}

export interface SearchAnalytics {
  totalSearches: number;
  popularQueries: string[];
  searchTrends: any[];
  noResultsQueries: string[];
} 