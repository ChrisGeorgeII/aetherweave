import './styles/main.css';
import { AetherweaveEngine } from './core/engine';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hudRoot = document.getElementById('hud-root') as HTMLElement;
const modalRoot = document.getElementById('modal-root') as HTMLElement;

const engine = new AetherweaveEngine(canvas, hudRoot, modalRoot);
engine.start();
