import { defineConfig } from 'vite';
import appLog from './app-log.js';

export default defineConfig({ plugins: [appLog()] });
