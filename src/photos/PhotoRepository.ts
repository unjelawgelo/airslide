export interface PhotoItem {
  id: string;
  name: string;
  url: string;
  isLocalBlob?: boolean;
  width?: number;
  height?: number;
}

export class PhotoRepository {
  private photos: PhotoItem[] = [];

  public getAll(): PhotoItem[] {
    return [...this.photos];
  }

  public getCount(): number {
    return this.photos.length;
  }

  public getAt(index: number): PhotoItem | null {
    if (this.photos.length === 0) return null;
    const normalizedIndex = ((index % this.photos.length) + this.photos.length) % this.photos.length;
    return this.photos[normalizedIndex];
  }

  public addPhotos(newPhotos: PhotoItem[]): void {
    this.photos.push(...newPhotos);
  }

  public setPhotos(photos: PhotoItem[]): void {
    this.clear();
    this.photos = [...photos];
  }

  public clear(): void {
    // Revoke any created blob URLs to prevent memory leaks
    for (const photo of this.photos) {
      if (photo.isLocalBlob && photo.url.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(photo.url);
        } catch (e) {
          console.warn('Error revoking blob URL:', e);
        }
      }
    }
    this.photos = [];
  }
}
