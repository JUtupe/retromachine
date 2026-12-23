import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import EnvironmentPlugin from "vite-plugin-environment";
import svgr from "vite-plugin-svgr";

/**
 * Puts the Google Analytics id into the built index.html. Analytics and its
 * consent banner stay off without it, so only builds that set the variable
 * (production, see docs/analytics.md) have them; the dev server never does.
 */
const analyticsPlugin = (): Plugin => {
  const measurementId = process.env.RETRO_WEB_GA_MEASUREMENT_ID;
  if (measurementId && !/^G-[A-Z0-9]+$/.test(measurementId)) {
    throw new Error("RETRO_WEB_GA_MEASUREMENT_ID must look like G-XXXXXXXXXX");
  }

  return {
    name: "retromachina:analytics",
    apply: "build",
    transformIndexHtml: () =>
      measurementId
        ? [
            {
              tag: "meta",
              attrs: { name: "ga-measurement-id", content: measurementId },
              injectTo: "head",
            },
          ]
        : [],
  };
};

// https://vitejs.dev/config/
export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // `import Icon from "./icon.svg"` yields a React component (see
      // src/types/svg.d.ts); `?inline` imports stay data URLs.
      svgr({ include: "**/*.svg", svgrOptions: { exportType: "default" } }),
      EnvironmentPlugin("all", { prefix: "RETRO_WEB" }),
      analyticsPlugin(),
    ],
    resolve: {
      // Hoisted dependencies (e.g. react-router) must use the app's React,
      // not another copy that other workspace tools pull into the root.
      dedupe: ["react", "react-dom"],
      alias: {
        "@": path.resolve(import.meta.dirname, "src"),
      },
    },
    optimizeDeps: {
      include: ["shared/**"],
      force: true,
    },
    ssr: {
      // react-router is hoisted to the root node_modules next to another
      // React copy; bundle it so the prerender uses the app's React.
      noExternal: ["react-router"],
    },
    envDir: "../",
    root: "src",
    build: {
      outDir: "../dist",
      emptyOutDir: true,
      // Generated for debugging, but not referenced from the served bundles.
      sourcemap: "hidden" as const,
      commonjsOptions: {
        include: [/node_modules/, /packages\/shared/],
      },
    },
    server: {
      host: "0.0.0.0",
      port: 8080,
    },
  };
});
