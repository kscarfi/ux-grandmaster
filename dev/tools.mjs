// Loads the development tools installed in this folder. Imports resolve from the
// importing file, so scripts elsewhere in the repository go through this module.
// Returns null when the tools are not installed: run `npm run setup:dev`.

const load = (name) => import(name).catch((err) => (err.code === "ERR_MODULE_NOT_FOUND" ? null : Promise.reject(err)));

/** colorjs.io, the independent color implementation the tests compare with. */
export const loadColorOracle = async () => (await load("colorjs.io"))?.default ?? null;

/** The linter the awesome-copilot intake runs. */
export const loadVally = () => load("@microsoft/vally");
