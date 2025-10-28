/**
 * @file math.js
 * @brief Core mathematics library for DynamicBlocks.js
 *
 * Quaternion, vector, and matrix operations ported from attitudeMathLibrary C code.
 * Maintains same conventions and algorithms for consistency.
 */

// ============================================================================
// Quaternion Operations
// ============================================================================

/**
 * Convert Euler angles to quaternion (ZYX convention)
 * @param {number} roll - Roll angle (radians)
 * @param {number} pitch - Pitch angle (radians)
 * @param {number} yaw - Yaw angle (radians)
 * @returns {Array<number>} Quaternion [w, x, y, z]
 */
export function eulerToQuaternion(roll, pitch, yaw) {
  const cy = Math.cos(yaw * 0.5);
  const sy = Math.sin(yaw * 0.5);
  const cp = Math.cos(pitch * 0.5);
  const sp = Math.sin(pitch * 0.5);
  const cr = Math.cos(roll * 0.5);
  const sr = Math.sin(roll * 0.5);

  const w = cr * cp * cy + sr * sp * sy;
  const x = sr * cp * cy - cr * sp * sy;
  const y = cr * sp * cy + sr * cp * sy;
  const z = cr * cp * sy - sr * sp * cy;

  return [w, x, y, z];
}

/**
 * Convert quaternion to Euler angles (ZYX convention)
 * @param {Array<number>} q - Quaternion [w, x, y, z]
 * @returns {Object} Euler angles {roll, pitch, yaw} in radians
 */
export function quaternionToEuler(q) {
  const [w, x, y, z] = q;

  // Roll (x-axis rotation)
  const sinr_cosp = 2 * (w * x + y * z);
  const cosr_cosp = 1 - 2 * (x * x + y * y);
  const roll = Math.atan2(sinr_cosp, cosr_cosp);

  // Pitch (y-axis rotation)
  const sinp = 2 * (w * y - z * x);
  const pitch = Math.abs(sinp) >= 1
    ? Math.sign(sinp) * Math.PI / 2  // Gimbal lock case
    : Math.asin(sinp);

  // Yaw (z-axis rotation)
  const siny_cosp = 2 * (w * z + x * y);
  const cosy_cosp = 1 - 2 * (y * y + z * z);
  const yaw = Math.atan2(siny_cosp, cosy_cosp);

  return { roll, pitch, yaw };
}

/**
 * Multiply two quaternions: result = q1 * q2
 * @param {Array<number>} q1 - First quaternion [w, x, y, z]
 * @param {Array<number>} q2 - Second quaternion [w, x, y, z]
 * @returns {Array<number>} Product quaternion [w, x, y, z]
 */
export function quaternionMultiply(q1, q2) {
  const [w1, x1, y1, z1] = q1;
  const [w2, x2, y2, z2] = q2;

  const w = w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2;
  const x = w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2;
  const y = w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2;
  const z = w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2;

  return [w, x, y, z];
}

/**
 * Compute quaternion conjugate
 * @param {Array<number>} q - Quaternion [w, x, y, z]
 * @returns {Array<number>} Conjugate [w, -x, -y, -z]
 */
export function quaternionConjugate(q) {
  return [q[0], -q[1], -q[2], -q[3]];
}

/**
 * Normalize quaternion to unit length
 * @param {Array<number>} q - Quaternion [w, x, y, z]
 * @returns {Array<number>} Normalized quaternion
 */
export function quaternionNormalize(q) {
  const norm = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);

  if (norm < 1e-10) {
    console.warn('Quaternion norm too small, returning identity');
    return [1, 0, 0, 0];
  }

  return [q[0] / norm, q[1] / norm, q[2] / norm, q[3] / norm];
}

/**
 * Spherical linear interpolation between two quaternions
 * @param {Array<number>} q1 - Start quaternion [w, x, y, z]
 * @param {Array<number>} q2 - End quaternion [w, x, y, z]
 * @param {number} t - Interpolation parameter [0, 1]
 * @returns {Array<number>} Interpolated quaternion
 */
export function quaternionSlerp(q1, q2, t) {
  // Compute dot product
  let dot = q1[0] * q2[0] + q1[1] * q2[1] + q1[2] * q2[2] + q1[3] * q2[3];

  // If negative dot, negate one quaternion (shortest path)
  let q2Adjusted = [...q2];
  if (dot < 0) {
    dot = -dot;
    q2Adjusted = [-q2[0], -q2[1], -q2[2], -q2[3]];
  }

  // If quaternions are very close, use linear interpolation
  if (dot > 0.9995) {
    const result = [
      q1[0] + t * (q2Adjusted[0] - q1[0]),
      q1[1] + t * (q2Adjusted[1] - q1[1]),
      q1[2] + t * (q2Adjusted[2] - q1[2]),
      q1[3] + t * (q2Adjusted[3] - q1[3])
    ];
    return quaternionNormalize(result);
  }

  // SLERP formula
  const theta = Math.acos(dot);
  const sinTheta = Math.sin(theta);
  const w1 = Math.sin((1 - t) * theta) / sinTheta;
  const w2 = Math.sin(t * theta) / sinTheta;

  return [
    w1 * q1[0] + w2 * q2Adjusted[0],
    w1 * q1[1] + w2 * q2Adjusted[1],
    w1 * q1[2] + w2 * q2Adjusted[2],
    w1 * q1[3] + w2 * q2Adjusted[3]
  ];
}

// ============================================================================
// Vector Operations
// ============================================================================

/**
 * Vector dot product
 * @param {Array<number>} v1 - First vector [x, y, z]
 * @param {Array<number>} v2 - Second vector [x, y, z]
 * @returns {number} Dot product
 */
export function vec3Dot(v1, v2) {
  return v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2];
}

/**
 * Vector cross product
 * @param {Array<number>} v1 - First vector [x, y, z]
 * @param {Array<number>} v2 - Second vector [x, y, z]
 * @returns {Array<number>} Cross product [x, y, z]
 */
export function vec3Cross(v1, v2) {
  return [
    v1[1] * v2[2] - v1[2] * v2[1],
    v1[2] * v2[0] - v1[0] * v2[2],
    v1[0] * v2[1] - v1[1] * v2[0]
  ];
}

/**
 * Vector magnitude
 * @param {Array<number>} v - Vector [x, y, z]
 * @returns {number} Magnitude
 */
export function vec3Magnitude(v) {
  return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
}

/**
 * Normalize vector to unit length
 * @param {Array<number>} v - Vector [x, y, z]
 * @returns {Array<number>} Normalized vector
 */
export function vec3Normalize(v) {
  const mag = vec3Magnitude(v);
  if (mag < 1e-10) {
    console.warn('Vector magnitude too small, returning zero vector');
    return [0, 0, 0];
  }
  return [v[0] / mag, v[1] / mag, v[2] / mag];
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Convert degrees to radians
 * @param {number} deg - Angle in degrees
 * @returns {number} Angle in radians
 */
export function degToRad(deg) {
  return deg * Math.PI / 180;
}

/**
 * Convert radians to degrees
 * @param {number} rad - Angle in radians
 * @returns {number} Angle in degrees
 */
export function radToDeg(rad) {
  return rad * 180 / Math.PI;
}

/**
 * Clamp value between min and max
 * @param {number} value - Value to clamp
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {number} Clamped value
 */
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Linear interpolation
 * @param {number} a - Start value
 * @param {number} b - End value
 * @param {number} t - Interpolation parameter [0, 1]
 * @returns {number} Interpolated value
 */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// ============================================================================
// Validation and Testing
// ============================================================================

/**
 * Check if quaternion is valid (near unit length)
 * @param {Array<number>} q - Quaternion [w, x, y, z]
 * @param {number} tolerance - Tolerance for unit check (default 1e-6)
 * @returns {boolean} True if valid
 */
export function isQuaternionValid(q, tolerance = 1e-6) {
  const norm = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  return Math.abs(norm - 1.0) < tolerance;
}

/**
 * Format quaternion for display
 * @param {Array<number>} q - Quaternion [w, x, y, z]
 * @param {number} decimals - Number of decimal places (default 3)
 * @returns {string} Formatted string
 */
export function formatQuaternion(q, decimals = 3) {
  const [w, x, y, z] = q.map(v => v.toFixed(decimals));
  return `[${w}, ${x}, ${y}, ${z}]`;
}

/**
 * Format Euler angles for display
 * @param {Object} euler - Euler angles {roll, pitch, yaw} in radians
 * @param {number} decimals - Number of decimal places (default 1)
 * @returns {string} Formatted string
 */
export function formatEuler(euler, decimals = 1) {
  const roll = radToDeg(euler.roll).toFixed(decimals);
  const pitch = radToDeg(euler.pitch).toFixed(decimals);
  const yaw = radToDeg(euler.yaw).toFixed(decimals);
  return `Roll: ${roll}°, Pitch: ${pitch}°, Yaw: ${yaw}°`;
}
