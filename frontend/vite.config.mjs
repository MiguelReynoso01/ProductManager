import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

const frontendRoot = dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, frontendRoot, '');

    return {
        root: frontendRoot,
        server: {
            proxy: {
                '/api': {
                    target: env.VITE_API_PROXY_TARGET || 'http://localhost:3000',
                    changeOrigin: true
                }
            }
        },
        build: {
            outDir: 'dist',
            emptyOutDir: true
        }
    };
});
