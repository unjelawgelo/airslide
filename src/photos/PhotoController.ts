import { PhotoItem, PhotoRepository } from './PhotoRepository';

export class PhotoController {
  private repository: PhotoRepository;
  private currentIndex: number = 0;
  private listeners: Set<(index: number, currentPhoto: PhotoItem | null) => void> = new Set();
  private preloadedCache: Map<string, HTMLImageElement> = new Map();

  constructor(repository: PhotoRepository) {
    this.repository = repository;
  }

  public getRepository(): PhotoRepository {
    return this.repository;
  }

  public getCurrentIndex(): number {
    return this.currentIndex;
  }

  public getCurrentPhoto(): PhotoItem | null {
    return this.repository.getAt(this.currentIndex);
  }

  public getTotal(): number {
    return this.repository.getCount();
  }

  public next(): PhotoItem | null {
    const total = this.repository.getCount();
    if (total <= 1) return this.getCurrentPhoto();
    this.currentIndex = (this.currentIndex + 1) % total;
    this.notify();
    this.preloadAdjacent();
    return this.getCurrentPhoto();
  }

  public prev(): PhotoItem | null {
    const total = this.repository.getCount();
    if (total <= 1) return this.getCurrentPhoto();
    this.currentIndex = ((this.currentIndex - 1) % total + total) % total;
    this.notify();
    this.preloadAdjacent();
    return this.getCurrentPhoto();
  }

  public setIndex(index: number): void {
    const total = this.repository.getCount();
    if (total === 0) {
      this.currentIndex = 0;
    } else {
      this.currentIndex = ((index % total) + total) % total;
    }
    this.notify();
    this.preloadAdjacent();
  }

  public subscribe(listener: (index: number, currentPhoto: PhotoItem | null) => void): () => void {
    this.listeners.add(listener);
    listener(this.currentIndex, this.getCurrentPhoto());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    const current = this.getCurrentPhoto();
    this.listeners.forEach((listener) => {
      try {
        listener(this.currentIndex, current);
      } catch (e) {
        console.error('Error in photo listener:', e);
      }
    });
  }

  /**
   * Preload adjacent images (next and previous) for zero-latency transitions
   */
  public preloadAdjacent(): void {
    const total = this.repository.getCount();
    if (total <= 1) return;

    const nextIndex = (this.currentIndex + 1) % total;
    const prevIndex = ((this.currentIndex - 1) % total + total) % total;

    const nextPhoto = this.repository.getAt(nextIndex);
    const prevPhoto = this.repository.getAt(prevIndex);

    [nextPhoto, prevPhoto].forEach((photo) => {
      if (photo && !this.preloadedCache.has(photo.id)) {
        if (typeof Image !== 'undefined') {
          const img = new Image();
          img.src = photo.url;
          this.preloadedCache.set(photo.id, img);
        }
        // Limit cache size to 10 images
        if (this.preloadedCache.size > 10) {
          const firstKey = this.preloadedCache.keys().next().value;
          if (firstKey) this.preloadedCache.delete(firstKey);
        }
      }
    });
  }
}
