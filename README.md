# DynamicBlocks.js

> **Interactive control systems and dynamics visualizations for documentation and education**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Overview

DynamicBlocks.js is a JavaScript library for creating interactive visualizations of control systems, quaternion mathematics, and flight dynamics. Built specifically for embedding in technical documentation (Doxygen, GitHub Pages) and educational content.

**Philosophy**: Simple, composable blocks using D3.js, Three.js, and GSAP to explain complex control theory concepts.

## Live Demos

- 🔄 [Quaternion 3D Rotation](https://antshiv.github.io/dynamicblocks.js/quaternion.html)
- 📊 [PID Controller Tuning](https://antshiv.github.io/dynamicblocks.js/pid.html)
- 🚁 [Propeller Dynamics](https://antshiv.github.io/dynamicblocks.js/propeller.html)

## Features

### Visualizers

- **Quaternion3D** - Interactive 3D attitude visualization with Euler angle conversion
- **PIDTuner** - Real-time step response with adjustable gains
- **PropellerViz** - Spinning propellers with thrust/torque visualization
- **BlockDiagram** - Animated control system block diagrams
- **BodePlot** - Interactive frequency response plots

### Core Math

- Quaternion operations (multiply, conjugate, SLERP, conversions)
- PID controller simulation
- First-order system dynamics
- Rotor physics (thrust/torque from angular velocity)

## Quick Start

### CDN Usage (No Build Required)

```html
<!DOCTYPE html>
<html>
<head>
  <title>Quaternion Demo</title>
</head>
<body>
  <div id="quaternion-viz"></div>

  <!-- Load dependencies from CDN -->
  <script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/d3@7.8.5/dist/d3.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>

  <!-- Load DynamicBlocks.js -->
  <script src="https://antshiv.github.io/dynamicblocks.js/dist/dynamicblocks.min.js"></script>

  <script>
    // Create quaternion visualizer
    const viz = new DynamicBlocks.Quaternion3D('#quaternion-viz');
  </script>
</body>
</html>
```

### NPM Usage (Optional)

```bash
npm install dynamicblocks.js
```

```javascript
import { Quaternion3D, PIDTuner } from 'dynamicblocks.js';

const viz = new Quaternion3D('#container');
const pid = new PIDTuner('#pid-container', { Kp: 1, Ki: 0.1, Kd: 0.5 });
```

## Integration with Doxygen

Add interactive demos to your Doxygen documentation:

```cpp
/**
 * @page quaternions Quaternion Mathematics
 *
 * ## Interactive Visualization
 *
 * <script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js"></script>
 * <script src="https://antshiv.github.io/dynamicblocks.js/dist/dynamicblocks.min.js"></script>
 *
 * <div id="quat-demo" style="width: 600px; height: 400px;"></div>
 *
 * <script>
 *   new DynamicBlocks.Quaternion3D('#quat-demo');
 * </script>
 *
 * Adjust Roll/Pitch/Yaw sliders to see quaternion representation update!
 */
```

## Examples

### Quaternion Rotation

```javascript
const viz = new DynamicBlocks.Quaternion3D('#container', {
  initialEuler: { roll: 0, pitch: 0, yaw: 0 },
  showAxes: true,
  showValues: true
});

// Programmatically set rotation
viz.setEuler(Math.PI/4, 0, 0);  // 45° roll

// Or set quaternion directly
viz.setQuaternion([0.924, 0.383, 0, 0]);
```

### PID Tuning

```javascript
const pid = new DynamicBlocks.PIDTuner('#pid-container', {
  plant: {
    // Second-order system: 1/(s^2 + 2s + 1)
    numerator: [1],
    denominator: [1, 2, 1]
  },
  initialGains: { Kp: 1, Ki: 0.1, Kd: 0.5 },
  timeWindow: 10  // seconds
});

// Listen for gain changes
pid.on('gainsChanged', (gains) => {
  console.log('New gains:', gains);
});
```

## Technology Stack

- **Three.js** - 3D rendering (quaternion visualization, drone models)
- **D3.js** - Data visualization (charts, graphs, diagrams)
- **GSAP** - Smooth animations (propeller spinning, transitions)
- **MathJax** - LaTeX equation rendering

## Use Cases

### Documentation Enhancement
- Embed in Doxygen HTML pages
- GitHub Pages documentation sites
- Technical blog posts

### Educational Content
- YouTube video demonstrations
- Interactive tutorials
- Conference presentations

### Web Applications
- ANTSAND platform dashboards
- Real-time telemetry visualization
- Control system design tools

## Philosophy

### Inspired by 3Blue1Brown

Grant Sanderson's [quaternion visualization](https://eater.net/quaternions/video/intro) set the standard for mathematical visualization. DynamicBlocks.js applies similar principles:

- **Interactive over static** - Users learn by doing
- **Smooth animations** - Guide attention, show relationships
- **Mathematical clarity** - Connect equations to geometry

### Differences from 3Blue1Brown

| Aspect | 3Blue1Brown | DynamicBlocks.js |
|--------|-------------|------------------|
| Goal | Deep 4D mathematical intuition | Practical engineering applications |
| Tech | Custom WebGL shaders | Three.js + D3.js (higher level) |
| Scope | Quaternion geometry exploration | Control systems + flight dynamics |
| Audience | Math enthusiasts | Engineers, roboticists, students |

**We focus on practical control systems engineering, not pure mathematics.**

## Development

### Project Structure

```
dynamicblocks.js/
├── docs/                  # GitHub Pages demos
│   ├── index.html        # Demo gallery
│   ├── quaternion.html   # Quaternion demo
│   ├── pid.html          # PID tuning demo
│   └── propeller.html    # Propeller demo
├── src/
│   ├── core/             # Core math libraries
│   │   ├── math.js       # Quaternion, matrix, vector math
│   │   ├── physics.js    # Dynamics, integration
│   │   └── control.js    # PID, LQR controllers
│   ├── visualizers/      # Visualization components
│   │   ├── quaternion-viz.js
│   │   ├── pid-tuner.js
│   │   └── propeller.js
│   └── utils/            # Utilities
│       ├── chart.js      # Reusable D3 charts
│       └── controls.js   # UI controls (sliders, etc.)
└── examples/             # Usage examples
```

### Building

No build step required! Use directly from CDN or copy source files.

Optional bundling:
```bash
# Install dependencies
npm install

# Bundle for distribution
npm run build

# Output: dist/dynamicblocks.min.js
```

### Testing

```bash
# Run unit tests
npm test

# Test against C library math
npm run test:math
```

## Roadmap

### Phase 1: Core Visualizers (Current)
- [x] Project structure
- [ ] Quaternion 3D visualization
- [ ] PID step response tuner
- [ ] Propeller dynamics animation

### Phase 2: Advanced Visualizers
- [ ] Block diagram builder
- [ ] Bode plot (frequency response)
- [ ] Root locus plotter
- [ ] State space visualization

### Phase 3: Integration
- [ ] Doxygen integration examples
- [ ] ANTSAND platform embedding
- [ ] Real-time telemetry adapters

## Related Projects

Part of the ANTSAND conservation technology ecosystem:

- **[AeroDynControlRig](https://github.com/antshiv/AeroDynControlRig)** - Hardware-in-the-loop flight control test bench (OpenGL + C++)
- **[attitudeMathLibrary](https://github.com/antshiv/attitudeMathLibrary)** - Production quaternion math library (C)
- **[controlSystems](https://github.com/antshiv/controlSystems)** - Flight control algorithms (C)

**DynamicBlocks.js**: Documentation and education layer
**AeroDynControlRig**: Production testing and validation

## License

MIT License - See [LICENSE](LICENSE) file

## Contributing

Contributions welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## Acknowledgments

- **Grant Sanderson (3Blue1Brown)** - Inspiration for interactive math visualization
- **Ben Eater** - Quaternion interactive collaboration
- **Three.js, D3.js, GSAP communities** - Excellent libraries

---

**Built with first principles. Designed for education. Optimized for understanding.**

*Part of the ANTSAND conservation technology platform.*
