import { useEffect, useState } from 'react';
import { gql, useLazyQuery, useMutation } from '@apollo/client';
import api from '../lib/api';

const PAGE_ATTACHMENTS = gql`
  query PageAttachments($pageId: String!) {
    pageAttachments(pageId: $pageId) { 
      id filename mimetype size url createdAt uploadedById 
    }
  }
`;

const ATTACH_FILE = gql`
  mutation AttachFile($pageId: String!, $fileId: String!) {
    attachFile(pageId: $pageId, fileId: $fileId) { id filename url }
  }
`;

const REMOVE_ATTACHMENT = gql`
  mutation RemoveAttachment($id: String!) {
    removeAttachment(id: $id)
  }
`;

export default function AttachmentsPanel({ pageId }: { pageId: string }) {
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  
  const [loadAttachments, { data: attData, loading: attLoading, refetch }] = useLazyQuery(PAGE_ATTACHMENTS);
  const [attachFile, { loading: attaching }] = useMutation(ATTACH_FILE);
  const [removeAttachment, { loading: removing }] = useMutation(REMOVE_ATTACHMENT);

  useEffect(() => {
    if (pageId) loadAttachments({ variables: { pageId } });
  }, [pageId]);

  const attachments = attData?.pageAttachments || [];

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const uploadRes = await api.post('/api/uploads/single', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (uploadRes.data?.filename) {
        await attachFile({ 
          variables: { 
            pageId, 
            fileId: uploadRes.data.filename 
          } 
        });
        await refetch?.();
        setSelectedFile(null);
      }
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async (id: string) => {
    await removeAttachment({ variables: { id } });
    await refetch?.();
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="border-t border-gray-200 mt-6 pt-4">
      <h4 className="text-lg font-medium mb-4">Attachments</h4>
      
      {/* Upload Section */}
      <div className="mb-4 p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center gap-4">
          <input
            type="file"
            onChange={handleFileSelect}
            className="flex-1 text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
          <button
            onClick={handleUpload}
            disabled={!selectedFile || uploading || attaching}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploading || attaching ? 'Uploading...' : 'Upload'}
          </button>
        </div>
        {selectedFile && (
          <div className="mt-2 text-sm text-gray-600">
            Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
          </div>
        )}
      </div>

      {/* Attachments List */}
      {attLoading ? (
        <div className="text-gray-500">Loading attachments...</div>
      ) : attachments.length === 0 ? (
        <div className="text-gray-500 text-center py-8">No attachments yet</div>
      ) : (
        <div className="space-y-2">
          {attachments.map((att: any) => (
            <div key={att.id} className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gray-100 rounded flex items-center justify-center">
                  <span className="text-xs text-gray-500">
                    {att.mimetype?.startsWith('image/') ? '🖼️' : '📎'}
                  </span>
                </div>
                <div>
                  <div className="font-medium text-sm">{att.filename}</div>
                  <div className="text-xs text-gray-500">
                    {formatFileSize(att.size)} • {new Date(att.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={att.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 text-sm"
                >
                  View
                </a>
                <button
                  onClick={() => handleRemove(att.id)}
                  disabled={removing}
                  className="text-red-600 hover:text-red-800 text-sm disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
} 