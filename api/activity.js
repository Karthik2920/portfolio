// GET /api/activity: my latest public commits, for the "Recently shipped" list.
// GitHub's events feed no longer carries commit messages, so this asks the most
// recently pushed public repos for their latest commits. Only the repo, first line
// of the message, short sha, date and link are returned: never author names or emails.
// The CDN caches the answer for 30 minutes, which keeps us far under GitHub's
// 60-requests-an-hour limit for unauthenticated calls. GITHUB_TOKEN is optional.

const USER = 'Karthik2920';
const REPOS = 5;          // most recently pushed repos to look at
const SHOW = 10;          // commits returned
const DAY = 24 * 60 * 60 * 1000;

const gh = async path => {
  const headers = { 'User-Agent': 'portfolio-activity', Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const r = await fetch(`https://api.github.com${path}`, { headers });
  if (!r.ok) throw new Error(`GitHub ${r.status}`);
  return r.json();
};

export default async function handler(req, res) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'GET only' }); }
  try {
    const repos = (await gh(`/users/${USER}/repos?sort=pushed&per_page=${REPOS + 3}&type=owner`))
      .filter(r => !r.fork && !r.private && r.name !== USER)   // skip the profile README repo
      .slice(0, REPOS);
    const since = new Date(Date.now() - 30 * DAY).toISOString();
    const lists = await Promise.all(repos.map(r => gh(`/repos/${USER}/${r.name}/commits?per_page=100&since=${since}`).catch(() => [])));
    const commits = lists.flatMap((list, i) => list.map(c => ({
      repo: repos[i].name,
      message: String(c.commit?.message || '').split('\n')[0].slice(0, 110),
      sha: String(c.sha || '').slice(0, 7),
      date: c.commit?.committer?.date || c.commit?.author?.date,
      url: c.html_url
    }))).filter(c => c.message && c.date).sort((a, b) => b.date.localeCompare(a.date));
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400');
    return res.status(200).json({
      user: USER,
      last30: { commits: commits.length, repos: new Set(commits.map(c => c.repo)).size },
      commits: commits.slice(0, SHOW)
    });
  } catch (e) {
    res.setHeader('Cache-Control', 'public, s-maxage=300');
    return res.status(502).json({ error: 'GitHub is not answering right now.' });
  }
}
