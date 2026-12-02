import { dexieRepos } from "@/api/repo/dexie";
import { setDefaultRepos } from "@/api/repo/registry";
import { installDemoRuntime } from "@/demo/runtime";

export * from "@/api/repo/ports";
export { repos, useRepos } from "@/api/repo/registry";

// Demo mode: Dexie behind the repositories, and the demo’s own set-up around every call.
setDefaultRepos(dexieRepos);
installDemoRuntime();
