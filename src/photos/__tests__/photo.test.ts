import { describe, it, expect, beforeEach } from 'vitest';
import { PhotoRepository, PhotoItem } from '../PhotoRepository';
import { PhotoController } from '../PhotoController';

describe('PhotoRepository and PhotoController', () => {
  let repository: PhotoRepository;
  let controller: PhotoController;

  const testPhotos: PhotoItem[] = [
    { id: '1', name: 'photo-1.jpg', url: 'https://example.com/1.jpg' },
    { id: '2', name: 'photo-2.jpg', url: 'https://example.com/2.jpg' },
    { id: '3', name: 'photo-3.jpg', url: 'https://example.com/3.jpg' },
  ];

  beforeEach(() => {
    repository = new PhotoRepository();
    repository.setPhotos(testPhotos);
    controller = new PhotoController(repository);
  });

  it('navigates sequentially forward with next()', () => {
    expect(controller.getCurrentIndex()).toBe(0);
    expect(controller.getCurrentPhoto()?.id).toBe('1');

    controller.next();
    expect(controller.getCurrentIndex()).toBe(1);
    expect(controller.getCurrentPhoto()?.id).toBe('2');

    controller.next();
    expect(controller.getCurrentIndex()).toBe(2);
    expect(controller.getCurrentPhoto()?.id).toBe('3');
  });

  it('wraps around to the first photo when reaching the end', () => {
    controller.setIndex(2); // At last photo
    expect(controller.getCurrentIndex()).toBe(2);

    controller.next(); // Wrap to beginning
    expect(controller.getCurrentIndex()).toBe(0);
    expect(controller.getCurrentPhoto()?.id).toBe('1');
  });

  it('navigates backwards with prev()', () => {
    controller.setIndex(1);
    controller.prev();
    expect(controller.getCurrentIndex()).toBe(0);
    expect(controller.getCurrentPhoto()?.id).toBe('1');
  });

  it('wraps around to the last photo when going prev from the first photo', () => {
    controller.setIndex(0); // At first photo
    controller.prev(); // Wrap to end
    expect(controller.getCurrentIndex()).toBe(2);
    expect(controller.getCurrentPhoto()?.id).toBe('3');
  });

  it('handles negative or out-of-bounds indices in setIndex() with modulo wrapping', () => {
    controller.setIndex(5); // 5 % 3 = 2
    expect(controller.getCurrentIndex()).toBe(2);

    controller.setIndex(-1); // -1 wraps to 2
    expect(controller.getCurrentIndex()).toBe(2);

    controller.setIndex(-4); // -4 wraps to 2 (-4 % 3 = -1 -> 2)
    expect(controller.getCurrentIndex()).toBe(2);
  });

  it('handles empty photo collections gracefully without throwing', () => {
    const emptyRepo = new PhotoRepository();
    const emptyController = new PhotoController(emptyRepo);

    expect(emptyController.getTotal()).toBe(0);
    expect(emptyController.getCurrentPhoto()).toBeNull();
    expect(emptyController.getCurrentIndex()).toBe(0);

    // Should not throw
    expect(() => emptyController.next()).not.toThrow();
    expect(() => emptyController.prev()).not.toThrow();
    expect(() => emptyController.setIndex(4)).not.toThrow();
  });
});
