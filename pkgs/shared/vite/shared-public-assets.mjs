import { cpSync, createReadStream, existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const sharedPublicRoot = join(dirname(fileURLToPath(import.meta.url)), "../../assets/public");
const CONTENT_TYPES = {
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".ttf": "font/ttf",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
};

function isFile(path) {
  return existsSync(path) && statSync(path).isFile();
}

function syncToPublic(appRoot) {
  const target = join(appRoot, "public");
  mkdirSync(target, { recursive: true });
  cpSync(sharedPublicRoot, target, { recursive: true });
}

/**
 * Serves the brand/font assets shared by every web app from `pkgs/assets/public`
 * during dev and copies them into the app public directory for builds.
 */
export function sharedPublicAssets() {
  let appRoot = process.cwd();

  return {
    name: "shared-public-assets",
    enforce: /** @type {"pre"} */ ("pre"),
    configResolved(config) {
      appRoot = config.root;
      if (config.command === "build") syncToPublic(appRoot);
    },
    configureServer(server) {
      const appPublicRoot = resolve(appRoot, "public");
      const sharedRoot = resolve(sharedPublicRoot);

      server.middlewares.use((request, response, next) => {
        if (request.method !== "GET" && request.method !== "HEAD") return next();
        if (!request.url) return next();

        let pathname;
        try {
          pathname = decodeURIComponent(request.url.split("?")[0] ?? "");
        } catch {
          return next();
        }

        if (!pathname.startsWith("/")) return next();
        const relativePath = normalize(pathname).replace(/^[/\\]+/, "");
        if (!relativePath || relativePath.startsWith("..")) return next();

        const appFile = resolve(appPublicRoot, relativePath);
        if (appFile.startsWith(`${appPublicRoot}${sep}`) && isFile(appFile)) {
          return next();
        }

        const sharedFile = resolve(sharedRoot, relativePath);
        if (!sharedFile.startsWith(`${sharedRoot}${sep}`) || !isFile(sharedFile)) {
          return next();
        }

        response.statusCode = 200;
        response.setHeader(
          "Content-Type",
          CONTENT_TYPES[extname(sharedFile)] ?? "application/octet-stream",
        );
        if (request.method === "HEAD") {
          response.end();
          return;
        }
        createReadStream(sharedFile).pipe(response);
      });
    },
  };
}
