import { useEffect, useState } from 'react';
import { gql, useLazyQuery } from '@apollo/client';

const PAGE_ANALYTICS = gql`
  query PageAnalytics($pageId: String!) {
    pageAnalytics(pageId: $pageId) {
      viewCount
      likeCount
      commentCount
      wordCount
      readingTime
      lastViewedAt
      createdAt
      lastEditedAt
    }
  }
`;

export default function AnalyticsPanel({ pageId }: { pageId: string }) {
  const [loadAnalytics, { data: analyticsData, loading: analyticsLoading }] = useLazyQuery(PAGE_ANALYTICS);

  useEffect(() => {
    if (pageId) loadAnalytics({ variables: { pageId } });
  }, [pageId]);

  const analytics = analyticsData?.pageAnalytics;

  if (analyticsLoading) {
    return (
      <div className="border-t border-gray-200 mt-6 pt-4">
        <h4 className="text-lg font-medium mb-4">Analytics</h4>
        <div className="text-gray-500">Loading analytics...</div>
      </div>
    );
  }

  if (!analytics) {
    return null;
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="border-t border-gray-200 mt-6 pt-4">
      <h4 className="text-lg font-medium mb-4">Analytics</h4>
      
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-blue-50 p-4 rounded-lg">
          <div className="text-2xl font-bold text-blue-600">{analytics.viewCount || 0}</div>
          <div className="text-sm text-blue-700">Views</div>
        </div>
        
        <div className="bg-green-50 p-4 rounded-lg">
          <div className="text-2xl font-bold text-green-600">{analytics.likeCount || 0}</div>
          <div className="text-sm text-green-700">Likes</div>
        </div>
        
        <div className="bg-purple-50 p-4 rounded-lg">
          <div className="text-2xl font-bold text-purple-600">{analytics.commentCount || 0}</div>
          <div className="text-sm text-purple-700">Comments</div>
        </div>
        
        <div className="bg-orange-50 p-4 rounded-lg">
          <div className="text-2xl font-bold text-orange-600">{analytics.wordCount || 0}</div>
          <div className="text-sm text-orange-700">Words</div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex justify-between items-center py-2 border-b border-gray-100">
          <span className="text-sm text-gray-600">Reading time</span>
          <span className="text-sm font-medium">{analytics.readingTime || 0} min</span>
        </div>
        
        <div className="flex justify-between items-center py-2 border-b border-gray-100">
          <span className="text-sm text-gray-600">Created</span>
          <span className="text-sm font-medium">{formatDate(analytics.createdAt)}</span>
        </div>
        
        <div className="flex justify-between items-center py-2 border-b border-gray-100">
          <span className="text-sm text-gray-600">Last edited</span>
          <span className="text-sm font-medium">{formatDate(analytics.lastEditedAt)}</span>
        </div>
        
        {analytics.lastViewedAt && (
          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <span className="text-sm text-gray-600">Last viewed</span>
            <span className="text-sm font-medium">{formatDate(analytics.lastViewedAt)}</span>
          </div>
        )}
      </div>
    </div>
  );
} 