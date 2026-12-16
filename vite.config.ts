import process from 'node:process';
import nodeAdapter from '@sveltejs/adapter-node';
import vercelAdapter from '@sveltejs/adapter-vercel';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// adapter-vercel creates POSIX symlinks that fail on Windows without Developer Mode.
const useNodeAdapterLocally = process.platform === 'win32' && !process.env.VERCEL;

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      adapter: useNodeAdapterLocally ? nodeAdapter() : vercelAdapter({ regions: ['sin1'] })
    })
  ]
});
