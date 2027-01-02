import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_DIR = path.join(__dirname, "data");
const OUTPUT_PATH = path.join(DATA_DIR, "github.json");

const GRAPHQL_ENDPOINT = "https://api.github.com/graphql";

const PROFILE_QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    name
    followers {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
            weekday
          }
        }
      }
    }
    pullRequests {
      totalCount
    }
    issues {
      totalCount
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: { field: STARGAZERS, direction: DESC }) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        name
        stargazerCount
        isPrivate
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`;

const REPOS_PAGE_QUERY = `
query($login: String!, $cursor: String!) {
  user(login: $login) {
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: { field: STARGAZERS, direction: DESC }, after: $cursor) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        name
        stargazerCount
        isPrivate
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`;

async function graphql(query, variables, token) {
  const res = await fetch(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "profile-cards-fetcher",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${body.slice(0, 300)}`);
  }

  const json = await res.json();
  if (json.errors && json.errors.length > 0) {
    throw new Error(`GitHub GraphQL error: ${json.errors.map((e) => e.message).join("; ")}`);
  }
  return json.data;
}

function computeStreaks(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));

  let longest = { count: 0, start: null, end: null };
  let runCount = 0;
  let runStart = null;
  let runEnd = null;

  for (const day of sorted) {
    if (day.contributionCount > 0) {
      if (runCount === 0) runStart = day.date;
      runCount += 1;
      runEnd = day.date;
      if (runCount > longest.count) {
        longest = { count: runCount, start: runStart, end: runEnd };
      }
    } else {
      runCount = 0;
      runStart = null;
      runEnd = null;
    }
  }

  // Current streak: allow today to have 0 contributions if yesterday had > 0
  let current = { count: 0, start: null, end: null };
  if (sorted.length > 0) {
    let idx = sorted.length - 1;
    if (sorted[idx].contributionCount === 0 && idx > 0) {
      idx -= 1;
    }
    let end = null;
    let start = null;
    let count = 0;
    while (idx >= 0 && sorted[idx].contributionCount > 0) {
      if (count === 0) end = sorted[idx].date;
      start = sorted[idx].date;
      count += 1;
      idx -= 1;
    }
    if (count > 0) {
      current = { count, start, end };
    }
  }

  return { current, longest };
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log("No GITHUB_TOKEN provided; skipping GitHub API fetch and exiting cleanly.");
    process.exit(0);
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, "utf8"));
  const login = config.username;
  if (!login) {
    throw new Error("Missing 'username' in profile/config.json");
  }

  console.log(`Fetching GitHub profile data for ${login}...`);
  const data = await graphql(PROFILE_QUERY, { login }, token);
  const user = data.user;
  if (!user) {
    throw new Error(`GitHub user '${login}' not found.`);
  }

  const repoNodes = [...(user.repositories.nodes || [])];
  let pageInfo = user.repositories.pageInfo;
  while (pageInfo?.hasNextPage && pageInfo?.endCursor) {
    const next = await graphql(REPOS_PAGE_QUERY, { login, cursor: pageInfo.endCursor }, token);
    const repoPage = next.user?.repositories;
    if (!repoPage) break;
    repoNodes.push(...(repoPage.nodes || []));
    pageInfo = repoPage.pageInfo;
  }

  let stars = 0;
  const languageTotals = new Map();
  for (const repo of repoNodes) {
    if (!repo) continue;
    stars += repo.stargazerCount || 0;
    for (const edge of repo.languages?.edges || []) {
      const name = edge?.node?.name;
      const size = edge?.size || 0;
      if (!name || size <= 0) continue;
      const prev = languageTotals.get(name) || { name, size: 0, color: edge.node.color || null };
      prev.size += size;
      languageTotals.set(name, prev);
    }
  }

  const languages = [...languageTotals.values()].sort((a, b) => b.size - a.size);
  const weeks = user.contributionsCollection.contributionCalendar.weeks || [];
  const days = weeks.flatMap((w) => w.contributionDays || []);
  const streaks = computeStreaks(days);

  const commits =
    (user.contributionsCollection.totalCommitContributions || 0) +
    (user.contributionsCollection.restrictedContributionsCount || 0);

  const output = {
    source: "github-graphql",
    fetchedAt: new Date().toISOString(),
    username: user.login,
    stats: {
      commits,
      prs: user.pullRequests.totalCount || 0,
      issues: user.issues.totalCount || 0,
      stars,
      repos: user.repositories.totalCount || 0,
      followers: user.followers.totalCount || 0,
    },
    languages,
    calendar: {
      totalContributions: user.contributionsCollection.contributionCalendar.totalContributions || 0,
      weeks,
      streaks,
    },
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(output, null, 2) + "\n", "utf8");
  console.log(`Saved GitHub data to ${path.relative(ROOT, OUTPUT_PATH)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
