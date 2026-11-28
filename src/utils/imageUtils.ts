import { PhotoItem } from '../photos/PhotoRepository';

const SUPPORTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const SUPPORTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

export function isSupportedImageFile(file: File): boolean {
  if (SUPPORTED_MIME_TYPES.has(file.type.toLowerCase())) {
    return true;
  }
  const name = file.name.toLowerCase();
  return SUPPORTED_EXTENSIONS.some((ext) => name.endsWith(ext));
}

export function createPhotoItemsFromFiles(files: FileList | File[]): PhotoItem[] {
  const result: PhotoItem[] = [];
  const fileArray = Array.from(files);

  for (let i = 0; i < fileArray.length; i++) {
    const file = fileArray[i];
    if (!isSupportedImageFile(file)) {
      console.warn(`Skipping unsupported file: ${file.name} (${file.type})`);
      continue;
    }

    try {
      const url = URL.createObjectURL(file);
      result.push({
        id: `local-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 7)}`,
        name: file.name,
        url,
        isLocalBlob: true,
      });
    } catch (e) {
      console.error(`Failed to create URL for file: ${file.name}`, e);
    }
  }

  return result;
}

/**
 * Generates beautiful, lightweight, offline sample landscape and portrait photographs
 * using HTML5 Canvas so the user can immediately experience AirSlide out-of-the-box.
 */
export function generateSamplePhotos(): PhotoItem[] {
  const samples = [
    {
      name: 'Aurora Borealis (Landscape)',
      width: 1920,
      height: 1080,
      draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#020b14');
        grad.addColorStop(0.6, '#08253a');
        grad.addColorStop(1, '#020810');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Aurora ribbons
        ctx.save();
        ctx.globalAlpha = 0.6;
        const aurora = ctx.createRadialGradient(w * 0.5, h * 0.4, 50, w * 0.5, h * 0.4, w * 0.6);
        aurora.addColorStop(0, '#00ffaa');
        aurora.addColorStop(0.4, '#00cc88');
        aurora.addColorStop(0.8, '#0b3b4f');
        aurora.addColorStop(1, 'transparent');
        ctx.fillStyle = aurora;
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.35, w * 0.45, h * 0.25, -0.1, 0, Math.PI * 2);
        ctx.fill();

        // Second curtain
        const aurora2 = ctx.createRadialGradient(w * 0.35, h * 0.3, 30, w * 0.35, h * 0.3, w * 0.4);
        aurora2.addColorStop(0, '#7928ca');
        aurora2.addColorStop(0.5, '#00dfd8');
        aurora2.addColorStop(1, 'transparent');
        ctx.fillStyle = aurora2;
        ctx.beginPath();
        ctx.ellipse(w * 0.38, h * 0.28, w * 0.35, h * 0.18, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Mountains silhouette
        ctx.fillStyle = '#01050a';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, h * 0.72);
        ctx.lineTo(w * 0.18, h * 0.55);
        ctx.lineTo(w * 0.32, h * 0.65);
        ctx.lineTo(w * 0.48, h * 0.48);
        ctx.lineTo(w * 0.64, h * 0.68);
        ctx.lineTo(w * 0.82, h * 0.52);
        ctx.lineTo(w, h * 0.7);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Stars
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 70; i++) {
          const sx = (Math.sin(i * 99) * 0.5 + 0.5) * w;
          const sy = (Math.cos(i * 37) * 0.5 + 0.5) * (h * 0.5);
          ctx.beginPath();
          ctx.arc(sx, sy, (i % 3) + 1, 0, Math.PI * 2);
          ctx.fill();
        }
      },
    },
    {
      name: 'Golden Hour Coast (Landscape)',
      width: 1920,
      height: 1080,
      draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => {
        const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
        sky.addColorStop(0, '#2b1055');
        sky.addColorStop(0.3, '#75225b');
        sky.addColorStop(0.7, '#d35400');
        sky.addColorStop(1, '#f39c12');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h * 0.65);

        // Sun
        const sun = ctx.createRadialGradient(w * 0.7, h * 0.55, 10, w * 0.7, h * 0.55, 250);
        sun.addColorStop(0, '#fff4cc');
        sun.addColorStop(0.2, '#f39c12');
        sun.addColorStop(1, 'transparent');
        ctx.fillStyle = sun;
        ctx.fillRect(0, 0, w, h * 0.7);

        // Ocean
        const sea = ctx.createLinearGradient(0, h * 0.65, 0, h);
        sea.addColorStop(0, '#b85e19');
        sea.addColorStop(0.2, '#1a365d');
        sea.addColorStop(1, '#0a192f');
        ctx.fillStyle = sea;
        ctx.fillRect(0, h * 0.65, w, h * 0.35);

        // Sun reflection on water
        ctx.fillStyle = 'rgba(255, 220, 140, 0.35)';
        ctx.beginPath();
        ctx.moveTo(w * 0.68, h * 0.65);
        ctx.lineTo(w * 0.72, h * 0.65);
        ctx.lineTo(w * 0.82, h);
        ctx.lineTo(w * 0.58, h);
        ctx.closePath();
        ctx.fill();
      },
    },
    {
      name: 'Monolithic Canyon (Portrait)',
      width: 1080,
      height: 1920,
      draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => {
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#0f2027');
        sky.addColorStop(0.5, '#203a43');
        sky.addColorStop(1, '#2c5364');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Towering rock cliffs
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w * 0.35, 0);
        ctx.lineTo(w * 0.42, h * 0.4);
        ctx.lineTo(w * 0.28, h * 0.75);
        ctx.lineTo(w * 0.38, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#1f2937';
        ctx.beginPath();
        ctx.moveTo(w, 0);
        ctx.lineTo(w * 0.65, 0);
        ctx.lineTo(w * 0.58, h * 0.35);
        ctx.lineTo(w * 0.72, h * 0.65);
        ctx.lineTo(w * 0.62, h);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Moonlight beam down center
        const beam = ctx.createLinearGradient(w * 0.5, 0, w * 0.5, h);
        beam.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
        beam.addColorStop(1, 'rgba(0, 200, 255, 0.05)');
        ctx.fillStyle = beam;
        ctx.fillRect(w * 0.42, 0, w * 0.16, h);
      },
    },
    {
      name: 'Cherry Blossom Mist (Landscape)',
      width: 1920,
      height: 1080,
      draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => {
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#1a1c29');
        bg.addColorStop(0.5, '#2d1b33');
        bg.addColorStop(1, '#3a1e3b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Distant mountains
        ctx.fillStyle = '#221528';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, h * 0.6);
        ctx.lineTo(w * 0.3, h * 0.45);
        ctx.lineTo(w * 0.55, h * 0.65);
        ctx.lineTo(w * 0.8, h * 0.4);
        ctx.lineTo(w, h * 0.55);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Cherry blossoms glowing particles
        for (let i = 0; i < 90; i++) {
          const px = (Math.sin(i * 73) * 0.5 + 0.5) * w;
          const py = (Math.cos(i * 47) * 0.5 + 0.5) * h;
          const radius = (i % 4) + 2;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 183, 197, 0.7)' : 'rgba(255, 218, 224, 0.5)';
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      },
    },
  ];

  return samples.map((sample, idx) => {
    const canvas = document.createElement('canvas');
    canvas.width = sample.width;
    canvas.height = sample.height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      sample.draw(ctx, sample.width, sample.height);
    }
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    return {
      id: `sample-${idx + 1}`,
      name: sample.name,
      url: dataUrl,
      width: sample.width,
      height: sample.height,
      isLocalBlob: false,
    };
  });
}
