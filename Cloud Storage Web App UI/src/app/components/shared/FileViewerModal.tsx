import React from 'react';
import { FilePreviewModal } from './FilePreviewModal';

interface FileViewerModalProps {
  open: boolean;
  onClose: () => void;
  fileId: number;
}

export const FileViewerModal: React.FC<FileViewerModalProps> = ({ open, onClose, fileId }) => {
  return (
    <FilePreviewModal
      open={open}
      fileId={fileId}
      onClose={onClose}
    />
  );
};

export default FileViewerModal;

