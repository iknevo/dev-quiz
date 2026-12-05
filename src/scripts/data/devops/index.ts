/** The DevOps & tools track. Sources, pins and syllabus: README.md. */
import { definePack } from "../pack";

import ciCd from "./ci-cd.json";
import cloud from "./cloud.json";
import docker from "./docker.json";
import git from "./git.json";
import linux from "./linux.json";

export const devops = definePack({
  track: {
    name: "DevOps & tools",
    slug: "devops",
    description: "Git, Linux and Bash, Docker, CI/CD and cloud basics.",
    icon: "cloud",
    color: "sw-3",
    isPublished: true,
  },
  categories: [
    {
      name: "Git",
      slug: "git",
      description: "Commits, branches, merging and rebasing, remotes, undoing things and history.",
      icon: "git",
      color: "sw-3",
      isPublished: true,
    },
    {
      name: "Linux & Bash",
      slug: "linux",
      description:
        "The filesystem, permissions, processes, pipes and redirection, text tools and shell scripting.",
      icon: "keyboard",
      color: "sw-1",
      isPublished: true,
    },
    {
      name: "Docker",
      slug: "docker",
      description:
        "Images and containers, Dockerfiles, layers and caching, volumes, networking and Compose.",
      icon: "box",
      color: "sw-10",
      isPublished: true,
    },
    {
      name: "CI/CD",
      slug: "ci-cd",
      description:
        "Continuous integration and delivery, GitHub Actions, pipelines, testing and deployment strategies.",
      icon: "zap",
      color: "sw-6",
      isPublished: true,
    },
    {
      name: "Cloud basics",
      slug: "cloud",
      description:
        "Service models, compute options, storage, networking, IAM, scaling and cost, vendor-neutral.",
      icon: "cloud",
      color: "sw-11",
      isPublished: true,
    },
  ],
  files: [
    { name: "devops/git", data: git },
    { name: "devops/linux", data: linux },
    { name: "devops/docker", data: docker },
    { name: "devops/ci-cd", data: ciCd },
    { name: "devops/cloud", data: cloud },
  ],
  tags: {
    git: ["model", "basics", "branching", "merging", "rebasing", "undoing", "remotes", "tools"],
    linux: [
      "filesystem",
      "permissions",
      "processes",
      "redirection",
      "text",
      "scripting",
      "environment",
      "networking",
    ],
    docker: [
      "concepts",
      "dockerfile",
      "layers",
      "runtime",
      "storage",
      "networking",
      "compose",
      "security",
    ],
    "ci-cd": [
      "concepts",
      "actions",
      "actions-advanced",
      "secrets",
      "pipelines",
      "deployments",
      "environments",
    ],
    cloud: ["models", "compute", "storage", "networking", "iam", "scaling", "iac", "cost"],
  },
  referenceHosts: [
    "git-scm.com",
    "docs.docker.com",
    "docs.github.com",
    "gnu.org",
    "man7.org",
    "12factor.net",
    "kubernetes.io",
    "opencontainers.org",
    "sre.google",
    "csrc.nist.gov",
    "developer.hashicorp.com",
    // Concept pages only; questions stay vendor-neutral (README.md).
    "docs.aws.amazon.com",
    "aws.amazon.com",
    "cloud.google.com",
    "learn.microsoft.com",
  ],
});
