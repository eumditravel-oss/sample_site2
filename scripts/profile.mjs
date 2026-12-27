import { readFileSync, realpathSync } from "node:fs";
import { isAbsolute, relative, sep } from "node:path";
import { launchIssues } from "./publication.mjs";

// The preview must not even read an approved file. Vite only receives these public fields.
export function publishedProfile({ mode, file, url, site, project, sample, pages }) {
  if (mode === "preview") return {};
  if (mode !== "live" || pages) throw Error("GitHub Pages only supports review builds");
  if (!file || !isAbsolute(file))
    throw Error("Set SITE_PROFILE_FILE to an absolute path outside the project");
  const location = realpathSync(file);
  const rel = relative(realpathSync(project), location);
  if (!rel.startsWith(".." + sep) && !isAbsolute(rel)) throw Error("Store approvals outside the project");
  const profile = JSON.parse(readFileSync(location, "utf8").replace(/^\uFEFF/, ""));
  if (!profile || profile.site !== site || profile.origin !== new URL(url).origin)
    throw Error("Approval does not match this site or origin");
  for (const key of Object.keys(profile)) {
    if (!Object.hasOwn(sample, key)) throw Error("Unrecognized approval field. Public fields only.");
  }
  for (const key of ["name", "nameEn", "legalName"]) {
    if (profile[key] !== sample[key])
      throw Error("Update brand text, images and sample before changing " + key);
  }
  const { site: _site, origin: _origin, ...fields } = profile;
  if (fields.delivery === "mail" && fields.inboxDays != null)
    throw Error("Mail mode requires inboxDays=null");
  const issues = launchIssues(fields, url);
  if (issues.length) throw Error("정식 운영 불가 · " + issues.join(", "));
  return fields;
}
