import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' — сайт работает из любой папки на GitHub Pages
export default defineConfig({ base: './', plugins: [react()] })
