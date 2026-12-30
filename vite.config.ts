import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const STRICT_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data:; connect-src 'none'; font-src 'self'; form-action 'none'; " +
  "base-uri 'self'; object-src 'none'";

const DEV_CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data:; connect-src 'self' ws: wss:; font-src 'self'; object-src 'none'";

function cspPlugin(): Plugin {
  return {
    name: 'inject-csp',
    apply: 'serve',
    transformIndexHtml(html) {
      return html.replace('<!-- __CSP__ -->', `<meta http-equiv="Content-Security-Policy" content="${DEV_CSP}" />`);
    },
  };
}

function strictCspBuildPlugin(): Plugin {
  return {
    name: 'inject-strict-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace('<!-- __CSP__ -->', `<meta http-equiv="Content-Security-Policy" content="${STRICT_CSP}" />`);
    },
  };
}

export default defineConfig({
  plugins: [react(), cspPlugin(), strictCspBuildPlugin()],
  base: './',
  build: { target: 'es2022' },
});
