# SodaVerse - Interactive 3D Beverage Model Viewer

SodaVerse is an interactive web application that showcases 3D beverage can models with stunning visual quality. Built with Three.js and WebGL, it provides an immersive viewing experience across all devices.

## Features

- **Interactive 3D Viewer** - Rotate, zoom, and explore models with smooth controls
- **Multiple Models** - Three pre-loaded beverage can designs
- **Custom Model Upload** - Upload your own GLB/GLTF files
- **Auto-Rotation** - Automatic rotation for hands-free viewing
- **Wireframe Mode** - Toggle wireframe view to examine geometry
- **Camera Presets** - Quick view from front, back, top, and bottom angles
- **Responsive Design** - Works on desktop, tablet, and mobile devices
- **Touch Support** - Touch gestures for mobile users

## Technologies Used

- **Three.js** - 3D graphics library
- **WebGL** - Hardware-accelerated rendering
- **HTML5/CSS3** - Modern responsive layout with glassmorphism effects
- **GLB/GLTF** - 3D model format
- **Font Awesome** - Icon library
- **Google Fonts (Outfit)** - Typography

## Getting Started

### Prerequisites

- A modern web browser (Chrome, Firefox, Safari, Edge)
- Local web server (for loading GLB files due to CORS)

### Installation

1. Clone the repository:
```bash
https://github.com/Chengkang1022/sodaverse-3d-viewer.git
```

2. Serve the files using a local server. Examples:

**Using Python:**
```bash
# Python 3
python -m http.server 8000

# Python 2
python -m SimpleHTTPServer 8000
```

**Using VS Code Live Server:**
- Install the "Live Server" extension
- Right-click `index.html` and select "Open with Live Server"

**Using Node.js:**
```bash
npx serve
```

3. Open `http://localhost:8000` in your browser

## Usage Guide

| Action | Desktop | Mobile |
|--------|---------|--------|
| Rotate model | Click + drag | Touch + drag |
| Zoom | Scroll/pinch | Pinch |
| Select model | Click model buttons | Tap model buttons |
| Toggle auto-rotate | Click auto-rotate button | Tap auto-rotate button |
| Toggle wireframe | Click wireframe button | Tap wireframe button |
| Camera presets | Click F/B/T buttons | Tap F/B/T buttons |

## Model Creation

All 3D models were created using Blender. The modeling process involved:

- Base geometry using cylinders
- Material and texture mapping
- UV unwrapping for labeling
- Lighting and camera setup
- Export to GLB format

## Browser Support

| Browser | Version |
|---------|---------|
| Chrome | 90+ |
| Firefox | 88+ |
| Safari | 14+ |
| Edge | 90+ |
| Chrome Mobile | 90+ |
| iOS Safari | 14+ |

## 📄 License

This project is created for academic purposes. Third-party libraries are used under their respective licenses:
- **Three.js** - MIT License
- **Font Awesome** - Font Awesome Free License

## Acknowledgements

- [Three.js Documentation](https://threejs.org/docs/)
- [WebGL Fundamentals](https://webglfundamentals.org/)
- [Blender](https://www.blender.org/) - 3D modeling software
