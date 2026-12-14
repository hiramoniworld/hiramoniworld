import React, { useEffect, useRef } from 'react';

type Props = { reducedMotion?: boolean };

const VERTEX_SHADER = [
  'attribute vec3 a_position;',
  'attribute vec4 a_tintSize;',
  'uniform float u_time;',
  'uniform float u_aspect;',
  'varying vec3 v_color;',
  'varying float v_alpha;',
  'void main() {',
  '  vec3 p = a_position;',
  '  p.x += sin(u_time * 0.22 + p.y * 1.4 + p.z) * 0.045;',
  '  p.y += cos(u_time * 0.16 + p.x * 1.1) * 0.035;',
  '  float depth = max(1.4, 8.2 - p.z);',
  '  float perspective = 5.3 / depth;',
  '  gl_Position = vec4(p.x * perspective / u_aspect, p.y * perspective, p.z * 0.035, 1.0);',
  '  gl_PointSize = a_tintSize.a * perspective;',
  '  v_color = a_tintSize.rgb;',
  '  v_alpha = clamp(perspective * 0.8, 0.18, 0.9);',
  '}'
].join('\\n');

const FRAGMENT_SHADER = [
  'precision mediump float;',
  'varying vec3 v_color;',
  'varying float v_alpha;',
  'void main() {',
  '  vec2 point = gl_PointCoord - vec2(0.5);',
  '  float distanceFromCenter = length(point);',
  '  float glow = exp(-distanceFromCenter * 10.0);',
  '  float core = 1.0 - smoothstep(0.04, 0.17, distanceFromCenter);',
  '  float edge = 1.0 - smoothstep(0.22, 0.5, distanceFromCenter);',
  '  float alpha = (glow * 0.34 + core * 0.64) * edge * v_alpha;',
  '  gl_FragColor = vec4(v_color * (0.58 + core * 1.35), alpha);',
  '}'
].join('\\n');

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export const RoomWebGLBackdrop: React.FC<Props> = ({ reducedMotion = false }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      depth: true,
      powerPreference: 'low-power',
    });
    if (!gl) return;

    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vertexShader || !fragmentShader) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    const vertices: number[] = [];
    const addPoint = (x: number, y: number, z: number, r: number, g: number, b: number, size: number) => {
      vertices.push(x, y, z, r, g, b, size);
    };

    // Deterministic starfield: small 3D points at different camera depths.
    let seed = 72931;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let index = 0; index < 360; index += 1) {
      const tint = random();
      const palette = tint > 0.83
        ? [1.0, 0.79, 0.57]
        : tint > 0.53
        ? [0.66, 0.72, 1.0]
        : [0.83, 0.85, 1.0];
      addPoint(
        (random() - 0.5) * 15.5,
        (random() - 0.48) * 8.5,
        (random() - 0.5) * 7.0,
        palette[0],
        palette[1],
        palette[2],
        1.4 + random() * 4.4
      );
    }

    // A dotted, slowly turning planet and its tilted orbital halo.
    const planetCenter = { x: -2.15, y: 1.2, z: -1.6 };
    for (let latIndex = 1; latIndex < 18; latIndex += 1) {
      const latitude = (latIndex / 18) * Math.PI;
      for (let longitudeIndex = 0; longitudeIndex < 34; longitudeIndex += 1) {
        const longitude = (longitudeIndex / 34) * Math.PI * 2;
        const radius = 0.83;
        const x = Math.sin(latitude) * Math.cos(longitude) * radius;
        const y = Math.cos(latitude) * radius;
        const z = Math.sin(latitude) * Math.sin(longitude) * radius;
        const shade = 0.48 + ((x + 0.83) / 1.66) * 0.5;
        addPoint(
          planetCenter.x + x,
          planetCenter.y + y,
          planetCenter.z + z,
          0.42 * shade + 0.22,
          0.48 * shade + 0.2,
          0.82 * shade + 0.13,
          4.5 + shade * 3.8
        );
      }
    }
    for (let index = 0; index < 120; index += 1) {
      const angle = (index / 120) * Math.PI * 2;
      const radius = 1.18;
      addPoint(
        planetCenter.x + Math.cos(angle) * radius,
        planetCenter.y + Math.sin(angle) * radius * 0.43,
        planetCenter.z + Math.sin(angle) * radius * 0.48,
        0.76,
        0.67,
        0.94,
        2.0 + (index % 4) * 0.45
      );
    }

    // Floating 3D dust motes in the room.
    for (let index = 0; index < 75; index += 1) {
      const tint = random();
      addPoint(
        (random() - 0.5) * 9,
        (random() - 0.5) * 4.8,
        (random() - 0.5) * 4,
        tint > 0.5 ? 0.95 : 0.61,
        tint > 0.5 ? 0.79 : 0.67,
        tint > 0.5 ? 0.56 : 0.95,
        3.0 + random() * 7.0
      );
    }

    const buffer = gl.createBuffer();
    if (!buffer) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);

    const positionLocation = gl.getAttribLocation(program, 'a_position');
    const tintLocation = gl.getAttribLocation(program, 'a_tintSize');
    const timeLocation = gl.getUniformLocation(program, 'u_time');
    const aspectLocation = gl.getUniformLocation(program, 'u_aspect');
    const stride = 7 * Float32Array.BYTES_PER_ELEMENT;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(program);
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(tintLocation);
    gl.vertexAttribPointer(tintLocation, 4, gl.FLOAT, false, stride, 3 * Float32Array.BYTES_PER_ELEMENT);

    let animationFrame = 0;
    let lastWidth = 0;
    let lastHeight = 0;
    let disposed = false;
    const render = (now: number) => {
      if (disposed) return;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.65);
      const width = Math.max(1, Math.floor(canvas.clientWidth * pixelRatio));
      const height = Math.max(1, Math.floor(canvas.clientHeight * pixelRatio));
      if (width !== lastWidth || height !== lastHeight) {
        canvas.width = width;
        canvas.height = height;
        lastWidth = width;
        lastHeight = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(program);
      gl.uniform1f(timeLocation, reducedMotion ? 0 : now * 0.001);
      gl.uniform1f(aspectLocation, width / height);
      gl.drawArrays(gl.POINTS, 0, vertices.length / 7);
      if (!reducedMotion) animationFrame = window.requestAnimationFrame(render);
    };
    const handleResize = () => {
      lastWidth = 0;
      lastHeight = 0;
      if (reducedMotion) render(0);
    };
    window.addEventListener('resize', handleResize);
    render(0);

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      window.cancelAnimationFrame(animationFrame);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
    };
  }, [reducedMotion]);

  return <canvas ref={canvasRef} className="room-webgl-canvas" aria-hidden="true" />;
};
