import { context } from "esbuild";
import fs from "node:fs";
const ctx = await context({
  entryPoints: ["main.tsx"],
  bundle: true,
  minify: true,
  write: false,
  loader: { ".ttf": "dataurl" },
  define: { "process.env.NODE_ENV": '"production"' },
  outdir: "dist",
  plugins: [
    {
      name: "standalone",
      setup(build) {
        build.onEnd(({ outputFiles, errors }) => {
          if (errors.length) return;
          const file = (ext) =>
            outputFiles.find((f) => f.path.endsWith(ext)).text;
          fs.mkdirSync("dist", { recursive: true });
          fs.writeFileSync(
            "dist/Zachetka.html",
            `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0b5ed7"><title>Зачётка · Подготовка к сессии</title><style>${file(".css")}</style></head><body><div id="root"></div><script>${file(".js").replace(/<\/script/gi, "<\\/script")}</script></body></html>`,
          );
          console.log("Готово: dist/Zachetka.html");
        });
      },
    },
  ],
});
if (process.argv.includes("--watch")) await ctx.watch();
else {
  await ctx.rebuild();
  await ctx.dispose();
}
