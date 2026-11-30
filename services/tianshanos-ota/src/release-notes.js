import MarkdownIt from 'markdown-it';

const markdown = new MarkdownIt({ html: false, linkify: true });
const githubReleases = 'https://api.github.com/repos/RMinte/TianshanOS/releases';

export async function readReleaseNotes(release, fetcher = fetch) {
  // A visitor can still open notes for the release shown on a page loaded before synchronization.
  const releaseId = release.snapshot.split('-')[0];
  if (!/^\d+$/.test(releaseId)) throw new Error('Invalid GitHub release ID');
  const response = await fetcher(`${githubReleases}/${releaseId}`, {
    headers: { 'User-Agent': 'RMinte-OTA', Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
    cf: { cacheEverything: true, cacheTtlByStatus: { '200': 300, '400-599': -1 } },
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
  const source = await response.json();
  if (String(source.id) !== releaseId || source.tag_name !== release.tag || source.draft || source.prerelease) {
    throw new Error('GitHub release does not match the OTA record');
  }

  const body = source.body ?? '';
  const tokens = markdown.parse(body, {});
  // The dialog already shows this exact release heading above the scroll area.
  if (tokens[0]?.type === 'heading_open' && tokens[0].tag === 'h1' &&
      tokens[1].content.toLowerCase() === `tianshanos ${release.tag}`.toLowerCase()) {
    tokens.splice(0, 3);
  }
  for (const token of tokens) {
    if (token.type === 'heading_open' || token.type === 'heading_close') {
      token.tag = `h${Math.min(6, Math.max(3, Number(token.tag[1]) + 1))}`;
    }
  }
  return markdown.renderer.render(tokens, markdown.options, {});
}
