# AirSlide — Offline Gesture-Controlled Photo Viewer

AirSlide is an offline-first, gesture-controlled photo viewer designed for both desktop (Windows PC / modern browsers) and mobile (Android APK via Capacitor).

It turns any screen into an immersive digital photo frame where users navigate photographs purely using in-air hand gestures detected via a webcam or front-facing camera.

---

## 🌟 Key Features

- **In-Air Gesture Navigation & Zoom:**
  - **Natural Open Palm Wave Right:** Advances to the **Next Photo**.
  - **Natural Open Palm Wave Left:** Returns to the **Previous Photo**.
  - **Air Pinch-to-Zoom (👌):** Pinch thumb and index finger together at any specific area of the photograph to zoom into that exact location (`2.6x`).
  - **Release / Open Palm:** Opening your hand smoothly resets zoom back to normal view (`1.0x`) and re-arms photo navigation.
  - **Stationary Hand:** Holds still without triggering false advances.
  - **Single Trigger Guarantee:** One intentional air wave triggers exactly one photo change with automatic cooldown (suppressing the return backswing) and neutral re-arming.
- **Zero-UI Immersive Viewing:**
  - Pure black background (`#000000`).
  - No visible buttons, navigation controls, progress bars, thumbnails, or captions.
  - Camera preview is completely hidden during normal photo viewing.
  - Preserves original photo aspect ratio (`object-fit: contain`) without distortion.
  - Smooth, subtle transition animations.
- **100% Offline-First:**
  - Bundled local MediaPipe Hand Landmarker model (`public/models/hand_landmarker.task`, 7.8 MB).
  - Bundled local MediaPipe WASM runtime (`public/mediapipe/`).
  - No remote API calls, no CDN scripts, no cloud uploads, no user accounts.
  - Works completely offline without internet or Wi-Fi.
- **Cross-Platform:**
  - **Windows PC / Web:** Runs in Chrome/Edge, uses the local webcam, supports browser file picker and keyboard fallbacks (`ArrowRight`, `ArrowLeft`, `Escape`).
  - **Android:** Fully generated Capacitor Android project (`com.example.airslide`), supports front camera, immersive sticky fullscreen hiding system bars, and Android photo selection.

---

## 📁 Project Architecture

```
airslide/
├── android/                         # Complete Capacitor Android project
│   ├── app/src/main/
│   │   ├── AndroidManifest.xml      # Camera permissions & hardware features
│   │   ├── assets/public/           # Offline web build + models + WASM
│   │   └── java/.../MainActivity    # Immersive fullscreen & camera prompt
│   └── gradlew, gradlew.bat         # Gradle build wrapper
├── public/
│   ├── mediapipe/                   # Offline MediaPipe WASM runtime binaries
│   └── models/                      # Offline hand_landmarker.task model
├── src/
│   ├── app/
│   │   └── App.tsx                  # Root state & view orchestration
│   ├── camera/
│   │   ├── CameraManager.ts         # Unified cross-platform camera selector
│   │   ├── WebCameraProvider.ts     # getUserMedia implementation
│   │   └── AndroidCameraProvider.ts # Front-camera & lifecycle handler
│   ├── components/
│   │   ├── HomeScreen.tsx           # Elegant photo selection & demo loader
│   │   ├── PhotoViewer.tsx          # Zero-UI fullscreen viewer
│   │   ├── PhotoPicker.tsx          # System photo picker integration
│   │   └── DebugPanel.tsx           # Diagnostics HUD & landmarks overlay
│   ├── gesture/
│   │   ├── AirSwipeDetector.ts      # Core point-and-swipe state machine
│   │   ├── HandLandmarker.ts        # MediaPipe Tasks Vision wrapper
│   │   ├── PointingDetector.ts      # Index finger pointing pose validator
│   │   ├── GestureTypes.ts          # Landmark and gesture contracts
│   │   └── __tests__/               # Automated Vitest test suite
│   ├── hooks/
│   │   ├── useAirGesture.ts         # Throttled 24 FPS inference pipeline
│   │   └── useCamera.ts             # Camera lifecycle hook
│   ├── photos/
│   │   ├── PhotoController.ts       # Index wrapping & adjacent preloading
│   │   ├── PhotoRepository.ts       # Collection storage & blob memory cleanup
│   │   └── __tests__/               # Unit tests for controller wrapping
│   ├── styles/
│   │   ├── global.css               # Dark theme & home layout
│   │   └── viewer.css               # Pure black zero-UI viewer & debug HUD
│   └── utils/
│       ├── imageUtils.ts            # Image validation & canvas demo generator
│       └── performanceUtils.ts      # Throttler & FPS counter
├── capacitor.config.ts              # Capacitor configuration
├── vite.config.ts                   # Vite & Vitest configuration
└── package.json                     # Scripts & dependencies
```

---

## 🚀 Getting Started (Windows PC Development)

### 1. Prerequisites
- Existing Node.js (`v22.14.0`) and npm (`10.9.2`).
- A functional webcam.

### 2. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in Chrome, Edge, or another modern browser.

### 3. Build & Run Production Preview
```bash
npm run build
npm run preview
```

### 4. Running Automated Tests
```bash
npm test
```
The test suite includes 17 automated tests covering:
- Valid index finger pointing detection.
- Open palm / curled finger rejection.
- Right air swipe detection.
- Left air swipe detection.
- Stationary finger rejection.
- Small sub-threshold jitter rejection.
- Cooldown suppression.
- Re-arming state transition.
- Hand disappearance recovery.
- Coordinate normalization and selfie mirroring.
- Photo index circular wrapping (forward, backward, out-of-bounds, empty collections).

---

## 📷 PC Webcam Permissions & Usage

1. When you select photos or click **Launch with Demo Photos**, your browser will request permission to access your webcam.
2. Grant camera permission.
3. Place yourself roughly 1.5–3 feet (0.5–1 meter) in front of your webcam.
4. **Extend your index finger** forward while curling your other fingers (middle, ring, pinky) into your palm.
5. Move your extended index finger horizontally:
   - **Move finger to your RIGHT** ➡️ Advances to **Next Photo**.
   - **Move finger to your LEFT** ⬅️ Goes back to **Previous Photo**.
6. **Keyboard Fallbacks:**
   - `ArrowRight`: Next Photo.
   - `ArrowLeft`: Previous Photo.
   - `Escape`: Exit viewer and return to Home.

---

## 🛠️ Debug Mode

On the Home Screen, toggle the **Debug Overlay** checkbox before entering the viewer.

When enabled, a developer HUD appears in the top-right corner showing:
- Live camera video feed with 21 skeletal hand landmarks.
- Highlighted index fingertip (green/cyan).
- Pointing pose confidence percentage (`ACTIVE (YES)` vs `NO`).
- Fingertip normalized coordinates `(X, Y)`.
- Tracking phase (`IDLE`, `TRACKING`, `COOLDOWN`, `WAITING_REARM`).
- Current FPS and camera inference latency.
- Last detected gesture direction and displacement.
- Current photo index.

In production / normal mode, this overlay is completely disabled and the viewer remains 100% black and uncluttered.

---

## 📱 Android Packaging & Cloud Compilation

The Android project is pre-configured with Capacitor in the `android/` directory (`com.example.airslide`).

### Syncing Web Changes to Android
Whenever web source code is modified:
```bash
npm run cap:sync
```
This builds the latest web assets (`npm run build`) and copies them directly into `android/app/src/main/assets/public/`.

---

## ☁️ Compiling APK via GitHub Actions (Cloud Build)

Because local Android Studio and Android SDK are not required locally, you can compile the APK automatically in the cloud using GitHub Actions.

When you push the project to a GitHub repository, create the file `.github/workflows/build-apk.yml` with the following workflow:

```yaml
name: Build Android APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout Source Code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Setup Java (JDK 21)
        uses: actions/setup-java@v4
        with:
          distribution: 'zulu'
          java-version: '21'

      - name: Setup Android SDK
        uses: android-actions/setup-android@v3

      - name: Install Dependencies
        run: npm ci

      - name: Build Web Application
        run: npm run build

      - name: Sync Capacitor Android
        run: npx cap sync android

      - name: Grant Execute Permission to Gradle Wrapper
        run: chmod +x android/gradlew

      - name: Build Release/Debug APK
        run: |
          cd android
          ./gradlew assembleDebug --stacktrace

      - name: Upload Debug APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: AirSlide-Debug-APK
          path: android/app/build/outputs/apk/debug/app-debug.apk
```

Once completed, the downloadable installable APK (`app-debug.apk`) will be available under the **Artifacts** section of the GitHub Actions run.

---

## 🧪 Manual Testing Instructions

### Desktop Browser Testing:
1. Start dev server: `npm run dev`.
2. Open `http://localhost:3000`.
3. Click **"Launch with Demo Photos"** or select local images (`.jpg`, `.png`, `.webp`).
4. Allow webcam access.
5. Extend your index finger towards the camera (curl your other fingers).
6. Perform an intentional horizontal swipe to your right: observe the photograph transition forward.
7. Perform an intentional horizontal swipe to your left: observe the photograph transition backward.
8. Hold your finger still: observe that no swipe fires.
9. Withdraw your hand and re-introduce it: observe tracking re-acquires cleanly without jumping.
10. Press `Escape` or hover top-left to click the subtle "Exit" button to return to Home.
