# DevOps & tools track

Track `devops` · "DevOps & tools" · icon `cloud` · color `sw-3` · "Git, Linux and Bash, Docker, CI/CD and cloud basics."

**Pins:** Git 2.40+ (`git switch`/`restore` alongside `checkout`), Bash 5 on Linux, Docker Engine with Compose v2 (`docker compose`, no hyphen), GitHub Actions, and vendor-neutral cloud concepts. Name AWS, GCP or Azure services only as examples, never as the thing being tested.

## Sources

| Source                                                                                                                                | License                 | Use                                               |
| ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------- |
| [git-scm.com](https://git-scm.com/docs) (reference and Pro Git)                                                                       | GPL / CC BY-NC-SA 3.0   | Facts and references only: write your own wording |
| [docs.docker.com](https://docs.docker.com)                                                                                            | Apache 2.0              | Source of truth and references                    |
| [docs.github.com](https://docs.github.com)                                                                                            | CC BY 4.0               | Source of truth and references                    |
| [GNU Bash manual](https://www.gnu.org/software/bash/manual/), [man7.org](https://man7.org/linux/man-pages/)                           | GFDL / various          | Facts and references                              |
| [FAQGURU/FAQGURU](https://github.com/FAQGURU/FAQGURU) (git, aws topics)                                                               | MIT                     | Adapt                                             |
| [12factor.net](https://12factor.net)                                                                                                  | MIT                     | Facts and references                              |
| [NIST SP 800-145](https://csrc.nist.gov/pubs/sp/800/145/final), [HashiCorp Terraform docs](https://developer.hashicorp.com/terraform) | US government / various | Facts and references                              |
| AWS, Google Cloud and Microsoft Learn concept pages                                                                                   | proprietary             | Facts and references only: write your own wording |

Not used: `bregman-arie/devops-exercises` (CC BY-NC-ND forbids derivatives).

**Reference hosts:** `git-scm.com`, `docs.docker.com`, `docs.github.com`, `gnu.org`, `man7.org`, `12factor.net`, `kubernetes.io`, `opencontainers.org`, `sre.google`, `csrc.nist.gov` (the NIST definition of cloud computing), `developer.hashicorp.com` (Terraform concepts), and `docs.aws.amazon.com`, `aws.amazon.com`, `cloud.google.com` and `learn.microsoft.com` for concept pages only (the shared responsibility model, storage classes, availability zones): the question itself stays vendor-neutral.

**Code:** `bash`, `dockerfile`, `yaml` (Compose, Actions workflows).

## Categories

### Git (`git`) · icon `git` · color `sw-3`

"Commits, branches, merging and rebasing, remotes, undoing things and history."

- `model` (5): working tree vs. index vs. repository, commits as snapshots, `HEAD`, refs, detached `HEAD`.
- `basics` (4): `add`, `commit`, `status`, `diff` vs. `diff --staged`, `.gitignore` (and already-tracked files).
- `branching` (5): branches as pointers, `switch`/`checkout`, fast-forward vs. merge commits.
- `merging` (5): three-way merges, conflicts and resolving them, `--no-ff`, `--squash`.
- `rebasing` (6): rebase vs. merge, interactive rebase, the golden rule (don't rebase shared history), `--onto`.
- `undoing` (7): `restore`, `reset --soft`/`--mixed`/`--hard`, `revert` vs. `reset`, `commit --amend`, `reflog` to recover.
- `remotes` (5): `fetch` vs. `pull`, `pull --rebase`, tracking branches, `push --force-with-lease`.
- `tools` (3): `stash`, `cherry-pick`, `bisect`, `blame`, tags.

### Linux & Bash (`linux`) · icon `keyboard` · color `sw-1`

"The filesystem, permissions, processes, pipes and redirection, text tools and shell scripting."

- `filesystem` (4): the directory layout, absolute vs. relative paths, links (hard vs. symbolic), `find`.
- `permissions` (6): `rwx` for user/group/other, octal modes, `chmod`/`chown`, the execute bit on directories, `sudo`, setuid (concept).
- `processes` (5): `ps`, `top`, signals (`SIGTERM` vs. `SIGKILL`), `kill`, background jobs, exit codes.
- `redirection` (6): `>` vs. `>>`, `2>&1` and its order, pipes, `/dev/null`, here-docs, `tee`.
- `text` (6): `grep`, `sed`, `awk`, `cut`, `sort | uniq -c`, `wc`, `xargs`.
- `scripting` (8): variables and quoting (word splitting), `$?`, `set -euo pipefail`, `if`/`[[ ]]`, loops, functions, `$@` vs. `$*`.
- `environment` (3): environment vs. shell variables, `export`, `PATH`, dotfiles.
- `networking` (2): `curl`, ports and `ss`, `ssh` keys.

### Docker (`docker`) · icon `box` · color `sw-10`

"Images and containers, Dockerfiles, layers and caching, volumes, networking and Compose."

- `concepts` (5): containers vs. VMs, images vs. containers, registries, the OCI standard.
- `dockerfile` (8): `FROM`, `RUN`, `COPY` vs. `ADD`, `CMD` vs. `ENTRYPOINT` (exec vs. shell form), `ARG` vs. `ENV`, `WORKDIR`, `USER`.
- `layers` (6): layer caching and instruction order, `.dockerignore`, multi-stage builds, image size.
- `runtime` (5): `docker run` flags (`-p`, `-e`, `-d`, `--rm`), container lifecycle, PID 1 and signals, logs.
- `storage` (5): volumes vs. bind mounts vs. tmpfs, data that disappears with the container.
- `networking` (4): bridge networks, container DNS by service name, published vs. exposed ports.
- `compose` (5): services, `depends_on` (and health checks), environment files, volumes in Compose, `docker compose up`/`down`.
- `security` (2): running as non-root, secrets in images, minimal base images.

### CI/CD (`ci-cd`) · icon `zap` · color `sw-6`

"Continuous integration and delivery, GitHub Actions, pipelines, testing and deployment strategies."

- `concepts` (5): CI vs. continuous delivery vs. continuous deployment, trunk-based development, fast feedback.
- `actions` (9): workflows, events (`push`, `pull_request`, `workflow_dispatch`), jobs vs. steps, runners, `uses` vs. `run`, `needs`.
- `actions-advanced` (6): matrix builds, caching dependencies, artifacts, reusable workflows, concurrency groups.
- `secrets` (5): secrets and variables, `GITHUB_TOKEN` permissions, OIDC to cloud providers, secrets from forks.
- `pipelines` (5): stages (lint, test, build, deploy), failing fast, flaky tests, build once and promote.
- `deployments` (6): rolling, blue-green, canary, feature flags, rollbacks.
- `environments` (4): staging vs. production, environment protection rules, the twelve-factor config.

### Cloud basics (`cloud`) · icon `cloud` · color `sw-11`

"Service models, compute options, storage, networking, IAM, scaling and cost, vendor-neutral."

- `models` (5): IaaS vs. PaaS vs. SaaS vs. FaaS, the shared responsibility model.
- `compute` (6): VMs vs. containers vs. serverless functions, cold starts, managed Kubernetes (concept).
- `storage` (6): object vs. block vs. file storage, storage classes, managed databases.
- `networking` (6): regions and availability zones, VPCs and subnets, security groups, load balancers, CDNs, DNS.
- `iam` (5): identities, roles and policies, least privilege, short-lived credentials.
- `scaling` (5): autoscaling, horizontal vs. vertical, stateless services, health checks.
- `iac` (4): infrastructure as code, declarative vs. imperative, drift, Terraform concepts.
- `cost` (3): pay-as-you-go, egress costs, reserved vs. on-demand vs. spot.

## Attribution and provenance

The questions were written with AI assistance for DevQuiz, against the official docs, and are all original: no question bank was adapted. A separate agent then fact-checked each file:

- ran every Git command in throwaway repositories (with local bare remotes), and every Bash snippet in a clean shell with GNU tools
- built and ran every Dockerfile and Compose example with Docker Engine and Compose v2, and showed their real output
- parsed every GitHub Actions workflow and checked it against the GitHub docs (Actions can't run locally)
- checked every cloud claim against at least two providers, so the questions stay vendor-neutral

A maintainer reviewed a sample. Pro Git and the GNU manuals are copyleft, and the cloud vendors' pages are proprietary, so they supplied facts only.
