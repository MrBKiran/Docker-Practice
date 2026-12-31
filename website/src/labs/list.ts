// Which lessons have a lab. Kept apart from the labs, so that the menu does not load them.
// `npm run check:labs` fails when this list and the labs differ.

export const LABS: Record<string, string[]> = {
  free: ['free', 'free-swarm'],
  zero: ['what-is-an-image', 'what-is-a-container', 'what-is-a-dockerfile', 'what-is-a-registry', 'reading-a-command', 'ports-and-localhost', 'keeping-data', 'apps-with-parts', 'the-whole-picture'],
  basics: ['why-containers', 'containers-vs-vms', 'architecture', 'first-run', 'images-and-containers'],
  containers: ['container-lifecycle', 'exec-and-attach', 'publish-ports', 'environment-variables', 'logs-and-inspect', 'stop-signals', 'restart-policies', 'clean-up'],
  images: ['image-layers', 'tags-and-digests', 'registries', 'dockerfile-basics', 'build-context', 'copy-and-workdir', 'cmd-and-entrypoint', 'arg-and-env', 'image-config', 'build-cache', 'cache-optimization', 'multi-stage-builds', 'base-images'],
  storage: ['container-data', 'volumes', 'bind-mounts', 'tmpfs-and-image-mounts', 'volume-backup'],
  networking: ['bridge-network', 'container-dns', 'network-isolation', 'port-publishing-nat', 'host-and-none-networks'],
  compose: ['compose-basics', 'compose-networking', 'compose-startup-order', 'compose-environment', 'compose-profiles', 'compose-watch', 'compose-multiple-files', 'compose-secrets', 'compose-hooks-and-jobs', 'compose-updates'],
  buildkit: ['build-mounts', 'build-secrets', 'named-contexts', 'build-checks'],
  internals: ['namespaces', 'resource-limits'],
  security: ['non-root-user', 'capabilities', 'locked-down-container'],
  production: ['health-checks', 'logging-drivers'],
  swarm: ['swarm-nodes', 'swarm-services', 'swarm-raft', 'swarm-rolling-updates', 'swarm-ingress', 'overlay-networks', 'swarm-secrets', 'swarm-stacks'],
};
const where = new Map(Object.entries(LABS).flatMap(([m, ids]) => ids.map((id) => [id, m])));
export const hasLab = (id: string) => where.has(id);
export const moduleOf = (id: string) => where.get(id)!;
