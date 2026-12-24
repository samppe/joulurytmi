import * as THREE from 'three';
import { createMaterial, createTexture } from '../ps1/materials.ts';

const PIECE_COUNT = 36;
const PIECE_SIZE = 1 / 9;
const LIFETIME_SECONDS = 0.8;
const GRAVITY = 9;
const COLORS = ['#ffd23c', '#ff4c5c', '#50e08c', '#70b8ff'];

interface Piece {
  readonly mesh: THREE.Mesh;
  readonly velocity: THREE.Vector3;
  secondsLeft: number;
}

export class Confetti {
  readonly object = new THREE.Group();
  private readonly pieces: Piece[];
  private nextPiece = 0;

  constructor() {
    const texture = createWhiteTexture();
    const geometry = new THREE.PlaneGeometry(PIECE_SIZE, PIECE_SIZE);
    this.pieces = Array.from({ length: PIECE_COUNT }, (_, index) => {
      const color = COLORS[index % COLORS.length];
      const mesh = new THREE.Mesh(geometry, createMaterial(texture, { color }));
      mesh.visible = false;
      this.object.add(mesh);
      return { mesh, velocity: new THREE.Vector3(), secondsLeft: 0 };
    });
  }

  /** Throws pieces into the air. The oldest pieces are reused when all are flying. */
  burst(x: number, y: number, z: number, count: number) {
    for (let i = 0; i < count; i++) {
      const piece = this.pieces[this.nextPiece];
      this.nextPiece = (this.nextPiece + 1) % this.pieces.length;
      piece.mesh.position.set(x, y, z);
      piece.mesh.visible = true;
      piece.secondsLeft = LIFETIME_SECONDS;
      piece.velocity.set((Math.random() - 0.5) * 5, 2 + Math.random() * 3.5, Math.random() * 1.5);
    }
  }

  update(deltaSeconds: number) {
    for (const piece of this.pieces) {
      if (!piece.mesh.visible) continue;
      piece.secondsLeft -= deltaSeconds;
      piece.velocity.y -= GRAVITY * deltaSeconds;
      piece.mesh.position.addScaledVector(piece.velocity, deltaSeconds);
      piece.mesh.rotation.x += deltaSeconds * 11;
      piece.mesh.rotation.y += deltaSeconds * 8;
      piece.mesh.visible = piece.secondsLeft > 0;
    }
  }
}

function createWhiteTexture(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, 2, 2);
  return createTexture(canvas);
}
