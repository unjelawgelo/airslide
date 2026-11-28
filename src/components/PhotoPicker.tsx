import React, { useRef } from 'react';
import { PhotoItem } from '../photos/PhotoRepository';
import { isSupportedImageFile } from '../utils/imageUtils';
import { PhotoStorage } from '../photos/PhotoStorage';

export interface PhotoPickerProps {
  onPhotosSelected: (photos: PhotoItem[]) => void;
  className?: string;
  children?: React.ReactNode;
}

export const PhotoPicker: React.FC<PhotoPickerProps> = ({
  onPhotosSelected,
  className = 'btn btn-white',
  children,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const validFiles: File[] = [];
    for (let i = 0; i < fileList.length; i++) {
      if (isSupportedImageFile(fileList[i])) validFiles.push(fileList[i]);
    }

    if (validFiles.length > 0) {
      const items = await PhotoStorage.saveNewFiles(validFiles);
      if (items.length > 0) onPhotosSelected(items);
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/jpg"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />
      <button type="button" className={className} onClick={handleClick}>
        {children ?? 'Select photos'}
      </button>
    </>
  );
};
