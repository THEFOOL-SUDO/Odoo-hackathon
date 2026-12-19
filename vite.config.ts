import { readFileSync, existsSync } from "node:fs";
import tailwind from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";
export default defineConfig(({ mode }) => ({
  plugins: [
    tailwind(),
    {
      name: "local-school-api",
      configureServer(server) {
        Object.assign(process.env, loadEnv(mode, process.cwd(), ""));
        const path = process.env.LOCALAPPDATA + "/FirstGear/server.key";
        if (
          process.env.VITE_SUPABASE_URL ===
            "https://yveoyrrfgcyahacwtmyx.supabase.co" &&
          existsSync(path)
        )
          process.env.SUPABASE_SERVICE_ROLE_KEY = readFileSync(
            path,
            "utf8",
          ).trim();
        server.middlewares.use("/api/school", async (req, res) => {
          const api = await server.ssrLoadModule("/api/school.mjs");
          await api.default(req, res);
        });
      },
    },
  ],
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "**/.git/**",
        "**/server/**",
        "**/api/**",
        "**/supabase/**",
      ],
    },
  },
  build: {
    rollupOptions: {
      onwarn(w, warn) {
        if (w.code !== "MODULE_LEVEL_DIRECTIVE") warn(w);
      },
    },
  },
}));
