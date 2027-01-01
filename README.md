# ANIMEVERSE — Local-First Real-Time Gesture Power Simulator

ANIMEVERSE is a local-first React + Vite web application that uses your laptop's built-in webcam, **MediaPipe Hand & Face Landmarker**, and procedural **HTML Canvas 2D** effects to let you wield anime-inspired energy abilities in real time.



 

## Installation & Startup (Windows PowerShell)

```powershell
cd c:\Users\rahul.pandey\OneDrive\Desktop\animeverse
npm.cmd install
npm.cmd run dev
```

Open **http://localhost:5173/** in Chrome or Edge.

For a production build:
```powershell
npm.cmd run build
npm.cmd run preview
```

## Camera Permissions & Privacy

- All webcam frames, MediaPipe WASM models (`public/mediapipe/`), and Canvas 2D rendering run **100% locally in your browser**.
- No cloud AI services, remote backends, or external video uploads are used.
- When prompted by the browser, allow **Camera** access. If denied, click **Retry Camera** or check browser site permissions.

## Recognized Hand Gestures

- **Open Palm**: Spread all five fingers toward the camera.
- **Thumb-Index Pinch**: Pinch thumb and index fingertips together.
- **Index Point**: Extend index finger with middle, ring, and pinky curled.
- **Two-Finger Seal**: Extend index and middle fingers together.
- **Closed Fist**: Curl all fingers into a closed fist.

## Known Limitations

- Real-device webcam hand/face tracking requires a physical camera and adequate lighting; browser automation environments without a physical webcam will show the camera-permission/fallback prompt.
- Local WebM recording (`MediaRecorder` on Canvas stream) captures the procedural VFX canvas layer and requires a Chromium-based browser supporting `video/webm`.
