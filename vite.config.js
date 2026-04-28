import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  server: {
    port: 5173,
    open: false,
    host: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main:      resolve(__dirname, 'index.html'),
        meeting:   resolve(__dirname, 'meeting.html'),
        member:    resolve(__dirname, 'member.html'),
        schedule:  resolve(__dirname, 'schedule.html'),
        committee: resolve(__dirname, 'committee.html'),
        search:    resolve(__dirname, 'search.html'),
      },
    },
  },
});
