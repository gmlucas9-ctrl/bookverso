import { build } from "esbuild";
import { writeFile, readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import * as lucide from "lucide";
const names =
  "House LibraryBig CalendarDays History UsersRound Search Plus UserRound Bookmark BookmarkCheck BookOpen BookOpenCheck BookMarked Bookshelf Check ChevronRight ChevronLeft ChevronDown ArrowRight ArrowLeft Ellipsis PencilLine X Menu ArrowUpRight Upload Download Cloud CloudOff HardDrive FileJson MonitorSmartphone Settings2 LogIn LogOut Trash2 Share2 Send Image Star CloudCheck CircleAlert Info SlidersHorizontal List LayoutGrid Calendar Clock3 Sparkles Compass SquarePen ArrowDownToLine RefreshCw BookPlus NotebookPen Pin Pause CircleCheck CheckCheck ShieldCheck Eye EyeOff CircleUserRound Feather Library Layers3 MessagesSquare RotateCcw Filter ListFilter FolderPlus CalendarPlus ArrowUpDown LoaderCircle LockKeyhole Mail ChevronUp DownloadCloud WifiOff CirclePlus ChartNoAxesColumn Files BookText Book Heart Lock ZoomIn Minus".split(
    " ",
  );
const svg = names
  .map((name) => {
    const icon = lucide[name];
    if (!icon) return "";
    return `<symbol id="${name}" viewBox="0 0 24 24">${icon
      .map(
        ([tag, a]) =>
          `<${tag} ${Object.entries(a)
            .map(([k, v]) => `${k}="${v}"`)
            .join(" ")}/>`,
      )
      .join("")}</symbol>`;
  })
  .join("");
await writeFile("public/assets/icons.svg", `<svg xmlns="http://www.w3.org/2000/svg">${svg}</svg>`);
await build({
  entryPoints: ["scripts/firebase.js"],
  bundle: true,
  format: "esm",
  minify: true,
  legalComments: "external",
  outfile: "public/assets/firebase.js",
  target: ["es2020"],
});
const files = (await readdir("public", { recursive: true, withFileTypes: true }))
  .filter((x) => x.isFile() && !["sw.js", ".nojekyll"].includes(x.name))
  .map((x) => (x.parentPath + "/" + x.name).replaceAll("\\", "/").replace(/^public\//, ""))
  .sort();
if (files.some((file) => /(^|\/)privado\/|(^|\/)books\.json$|bookverso-.*\.json$|\.zip$/i.test(file))) {
  throw new Error("Remova os dados pessoais e backups da pasta pública antes de compilar.");
}
const source = await readFile("scripts/sw-template.js", "utf8");
const hash = createHash("sha256").update(source);
for (const f of files) hash.update(f).update(await readFile("public/" + f));
const version = hash.digest("hex").slice(0, 12);
await writeFile(
  "public/sw.js",
  source.replace("CACHE_VERSION", version).replace("/*FILES*/[]", JSON.stringify(files, null, 2)),
);
await writeFile("public/.nojekyll", "");
console.log(files.length + " arquivos prontos para o GitHub Pages. Versão " + version);
