/**
 * @file quaternion-viz.js
 * @brief Interactive 3D quaternion visualization
 *
 * Shows quadcopter 3D model with real-time quaternion rotation.
 * User can adjust Euler angles (Roll/Pitch/Yaw) and see quaternion update.
 */

import {
  eulerToQuaternion,
  quaternionToEuler,
  quaternionNormalize,
  degToRad,
  radToDeg,
  formatQuaternion,
  formatEuler,
  isQuaternionValid
} from '../core/math.js';

export class Quaternion3D {
  constructor(selector, options = {}) {
    this.container = document.querySelector(selector);
    if (!this.container) {
      throw new Error(`Container not found: ${selector}`);
    }

    // Configuration
    this.config = {
      initialEuler: options.initialEuler || { roll: 0, pitch: 0, yaw: 0 },
      showAxes: options.showAxes !== undefined ? options.showAxes : true,
      showValues: options.showValues !== undefined ? options.showValues : true,
      showControls: options.showControls !== undefined ? options.showControls : true,
      cameraDistance: options.cameraDistance || 3,
      backgroundColor: options.backgroundColor || 0x2a2a2a
    };

    // Current state
    this.currentQuaternion = [1, 0, 0, 0];  // Identity
    this.currentEuler = { roll: 0, pitch: 0, yaw: 0 };

    // Event callbacks
    this.callbacks = {};

    // Initialize
    this.setupDOM();
    this.setupScene();
    this.createDroneModel();
    if (this.config.showAxes) this.addAxes();
    this.setupCamera();
    this.setupControls();
    this.animate();

    // Set initial rotation
    this.setEulerDegrees(
      this.config.initialEuler.roll || 0,
      this.config.initialEuler.pitch || 0,
      this.config.initialEuler.yaw || 0
    );
  }

  setupDOM() {
    // Create canvas container
    this.canvasContainer = document.createElement('div');
    this.canvasContainer.className = 'dynamicblocks-canvas';
    this.canvasContainer.style.cssText = `
      width: 100%;
      height: 400px;
      border: 1px solid #444;
      border-radius: 4px;
      background: #2a2a2a;
    `;
    this.container.appendChild(this.canvasContainer);

    if (this.config.showControls) {
      this.createControlsDOM();
    }

    if (this.config.showValues) {
      this.createValuesDOM();
    }
  }

  createControlsDOM() {
    this.controlsContainer = document.createElement('div');
    this.controlsContainer.className = 'dynamicblocks-controls';
    this.controlsContainer.style.cssText = `
      margin-top: 20px;
      padding: 15px;
      background: #1e1e1e;
      border-radius: 4px;
      color: #d4d4d4;
      font-family: Arial, sans-serif;
    `;

    const title = document.createElement('h3');
    title.textContent = 'Euler Angles (ZYX Convention)';
    title.style.cssText = 'margin: 0 0 15px 0; color: #569cd6;';
    this.controlsContainer.appendChild(title);

    // Create sliders for roll, pitch, yaw
    const axes = [
      { name: 'roll', label: 'Roll (°)', min: -180, max: 180, color: '#e74c3c' },
      { name: 'pitch', label: 'Pitch (°)', min: -90, max: 90, color: '#2ecc71' },
      { name: 'yaw', label: 'Yaw (°)', min: -180, max: 180, color: '#3498db' }
    ];

    this.sliders = {};

    axes.forEach(axis => {
      const group = document.createElement('div');
      group.style.cssText = 'margin-bottom: 15px;';

      const label = document.createElement('label');
      label.textContent = axis.label;
      label.style.cssText = `
        display: inline-block;
        width: 100px;
        font-weight: bold;
        color: ${axis.color};
      `;
      group.appendChild(label);

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = axis.min;
      slider.max = axis.max;
      slider.value = 0;
      slider.step = 1;
      slider.style.cssText = 'width: 300px; margin: 0 10px;';
      slider.addEventListener('input', () => this.onSliderInput());
      group.appendChild(slider);

      const valueSpan = document.createElement('span');
      valueSpan.textContent = '0';
      valueSpan.style.cssText = 'display: inline-block; width: 40px; text-align: right;';
      group.appendChild(valueSpan);

      this.sliders[axis.name] = { slider, valueSpan };
      this.controlsContainer.appendChild(group);
    });

    this.container.appendChild(this.controlsContainer);
  }

  createValuesDOM() {
    this.valuesContainer = document.createElement('div');
    this.valuesContainer.className = 'dynamicblocks-values';
    this.valuesContainer.style.cssText = `
      margin-top: 15px;
      padding: 15px;
      background: #1e1e1e;
      border-radius: 4px;
      color: #d4d4d4;
      font-family: 'Courier New', monospace;
    `;

    const quatTitle = document.createElement('h4');
    quatTitle.textContent = 'Quaternion [w, x, y, z]:';
    quatTitle.style.cssText = 'margin: 0 0 10px 0; color: #ce9178;';
    this.valuesContainer.appendChild(quatTitle);

    this.quaternionDisplay = document.createElement('p');
    this.quaternionDisplay.textContent = '[1.000, 0.000, 0.000, 0.000]';
    this.quaternionDisplay.style.cssText = 'margin: 0 0 15px 0; font-size: 14px;';
    this.valuesContainer.appendChild(this.quaternionDisplay);

    const eulerTitle = document.createElement('h4');
    eulerTitle.textContent = 'Equivalent Euler Angles:';
    eulerTitle.style.cssText = 'margin: 0 0 10px 0; color: #ce9178;';
    this.valuesContainer.appendChild(eulerTitle);

    this.eulerDisplay = document.createElement('p');
    this.eulerDisplay.textContent = 'Roll: 0.0°, Pitch: 0.0°, Yaw: 0.0°';
    this.eulerDisplay.style.cssText = 'margin: 0; font-size: 14px;';
    this.valuesContainer.appendChild(this.eulerDisplay);

    this.container.appendChild(this.valuesContainer);
  }

  setupScene() {
    // Create Three.js scene
    this.scene = new THREE.Scene();

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(
      this.canvasContainer.clientWidth,
      this.canvasContainer.clientHeight
    );
    this.renderer.setClearColor(this.config.backgroundColor);
    this.canvasContainer.appendChild(this.renderer.domElement);

    // Lighting
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(1, 1, 1);
    this.scene.add(light);

    const ambientLight = new THREE.AmbientLight(0x404040);
    this.scene.add(ambientLight);

    // Handle window resize
    window.addEventListener('resize', () => this.onResize());
  }

  createDroneModel() {
    this.drone = new THREE.Group();

    // Body (center cube)
    const bodyGeometry = new THREE.BoxGeometry(0.3, 0.1, 0.3);
    const bodyMaterial = new THREE.MeshPhongMaterial({ color: 0x44aa44 });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    this.drone.add(body);

    // Arms (4 arms in X configuration)
    const armGeometry = new THREE.BoxGeometry(0.8, 0.05, 0.05);
    const armMaterial = new THREE.MeshPhongMaterial({ color: 0x333333 });

    const arm1 = new THREE.Mesh(armGeometry, armMaterial);
    arm1.rotation.z = Math.PI / 4;
    this.drone.add(arm1);

    const arm2 = new THREE.Mesh(armGeometry, armMaterial);
    arm2.rotation.z = -Math.PI / 4;
    this.drone.add(arm2);

    // Propellers (small cylinders at arm ends)
    const propGeometry = new THREE.CylinderGeometry(0.15, 0.15, 0.02, 32);
    const propMaterial = new THREE.MeshPhongMaterial({ color: 0xaaaaaa });

    const propPositions = [
      [0.5, 0, 0.5],
      [0.5, 0, -0.5],
      [-0.5, 0, 0.5],
      [-0.5, 0, -0.5]
    ];

    propPositions.forEach(pos => {
      const prop = new THREE.Mesh(propGeometry, propMaterial);
      prop.position.set(...pos);
      this.drone.add(prop);
    });

    // Forward indicator (red nose)
    const noseGeometry = new THREE.ConeGeometry(0.08, 0.2, 8);
    const noseMaterial = new THREE.MeshPhongMaterial({ color: 0xff0000 });
    const nose = new THREE.Mesh(noseGeometry, noseMaterial);
    nose.position.set(0.4, 0, 0);
    nose.rotation.z = -Math.PI / 2;
    this.drone.add(nose);

    this.scene.add(this.drone);
  }

  addAxes() {
    // World coordinate frame
    const axesHelper = new THREE.AxesHelper(1.5);
    this.scene.add(axesHelper);

    // Body frame axes (follow drone rotation)
    this.bodyAxes = new THREE.AxesHelper(0.8);
    this.drone.add(this.bodyAxes);
  }

  setupCamera() {
    this.camera = new THREE.PerspectiveCamera(
      75,
      this.canvasContainer.clientWidth / this.canvasContainer.clientHeight,
      0.1,
      1000
    );

    this.camera.position.set(
      this.config.cameraDistance,
      this.config.cameraDistance,
      this.config.cameraDistance
    );
    this.camera.lookAt(0, 0, 0);
  }

  setupControls() {
    // Optional: Add OrbitControls if available
    if (window.THREE && THREE.OrbitControls) {
      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.05;
    }
  }

  onSliderInput() {
    const roll = parseFloat(this.sliders.roll.slider.value);
    const pitch = parseFloat(this.sliders.pitch.slider.value);
    const yaw = parseFloat(this.sliders.yaw.slider.value);

    this.sliders.roll.valueSpan.textContent = roll;
    this.sliders.pitch.valueSpan.textContent = pitch;
    this.sliders.yaw.valueSpan.textContent = yaw;

    this.setEulerDegrees(roll, pitch, yaw);
  }

  setEulerDegrees(rollDeg, pitchDeg, yawDeg) {
    const roll = degToRad(rollDeg);
    const pitch = degToRad(pitchDeg);
    const yaw = degToRad(yawDeg);

    this.setEuler(roll, pitch, yaw);
  }

  setEuler(roll, pitch, yaw) {
    this.currentEuler = { roll, pitch, yaw };
    const q = eulerToQuaternion(roll, pitch, yaw);
    this.setQuaternion(q);
  }

  setQuaternion(q) {
    this.currentQuaternion = quaternionNormalize([...q]);

    if (!isQuaternionValid(this.currentQuaternion)) {
      console.warn('Invalid quaternion after normalization');
    }

    // Update Three.js drone model (Three.js uses x,y,z,w order)
    const [w, x, y, z] = this.currentQuaternion;
    this.drone.quaternion.set(x, y, z, w);

    // Update displays
    this.updateDisplays();

    // Trigger callback
    if (this.callbacks.onRotationChange) {
      this.callbacks.onRotationChange(this.currentQuaternion, this.currentEuler);
    }
  }

  updateDisplays() {
    if (this.quaternionDisplay) {
      this.quaternionDisplay.textContent = formatQuaternion(this.currentQuaternion);
    }

    if (this.eulerDisplay) {
      this.eulerDisplay.textContent = formatEuler(this.currentEuler);
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    if (this.controls) {
      this.controls.update();
    }

    this.renderer.render(this.scene, this.camera);
  }

  onResize() {
    const width = this.canvasContainer.clientWidth;
    const height = this.canvasContainer.clientHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
  }

  // Event handling
  on(event, callback) {
    this.callbacks[event] = callback;
  }

  // Cleanup
  destroy() {
    window.removeEventListener('resize', () => this.onResize());
    this.renderer.dispose();
    this.canvasContainer.removeChild(this.renderer.domElement);
  }
}
