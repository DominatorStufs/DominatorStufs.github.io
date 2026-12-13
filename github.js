(() => {
  const stats = document.getElementById('stats-grid');
  if (!stats) return;
  const trophies = document.getElementById('trophy-grid');
  const languages = document.getElementById('language-list');
  const source = document.getElementById('github-source');
  const get = url => fetch(url).then(response => { if (!response.ok) throw new Error('Request failed'); return response.json(); });
  function element(tag, className, text) { const node = document.createElement(tag); node.className = className; node.textContent = text; return node; }
  function render(profile, repos, live) {
    if (!profile || !Array.isArray(repos)) throw new Error('Invalid GitHub data');
    const totalStars = repos.reduce((sum, repo) => sum + (Number(repo.stargazers_count) || 0), 0);
    const originals = repos.filter(repo => !repo.fork).length;
    source.textContent = live ? 'Live public data from GitHub.' : 'Showing saved public data (snapshot).';
    stats.replaceChildren();
    [[profile.public_repos, 'PUBLIC REPOSITORIES', '📦'], [totalStars, 'REPOSITORY STARS', '⭐'], [profile.followers, 'FOLLOWERS', '👥'], [profile.following, 'FOLLOWING', '🤝']].forEach(([value, label, icon]) => {
      const card = element('div', 'stat-card', ''); card.append(element('span', 'stat-icon', icon), element('strong', 'stat-value', Number(value || 0).toLocaleString()), element('span', 'stat-label', label)); stats.append(card);
    });
    const milestones = [
      { icon: '🚀', title: 'First launch', detail: 'Published a public repository', unlocked: repos.length >= 1 },
      { icon: '🛠️', title: 'Builder', detail: '10 public repositories', unlocked: Number(profile.public_repos) >= 10 },
      { icon: '🌟', title: 'Star collector', detail: '10 stars across public repositories', unlocked: totalStars >= 10 },
      { icon: '🤝', title: 'Community', detail: '10 GitHub followers', unlocked: Number(profile.followers) >= 10 },
      { icon: '🌱', title: 'Making things', detail: '5 repositories that are not marked as forks', unlocked: originals >= 5 },
      { icon: '🎵', title: 'Music maker', detail: 'A public DollBloom repository', unlocked: repos.some(repo => repo.name.toLowerCase() === 'dollbloom') }
    ];
    trophies.replaceChildren(); milestones.forEach(item => { const card = element('article', `trophy-card${item.unlocked ? '' : ' locked'}`, ''); card.append(element('span', 'trophy-icon', item.icon), element('span', 'trophy-status', item.unlocked ? 'UNLOCKED ✦' : 'IN PROGRESS'), element('h3', '', item.title), element('p', '', item.detail)); trophies.append(card); });
    const counts = new Map(); repos.forEach(repo => { if (repo.language) counts.set(repo.language, (counts.get(repo.language) || 0) + 1); });
    const sorted = [...counts].sort((a, b) => b[1] - a[1]); languages.replaceChildren();
    if (!sorted.length) languages.append(element('p', 'repo-message', 'No primary languages reported yet.'));
    sorted.forEach(([language, count]) => { const row = element('div', 'language-row', ''); const top = element('div', 'language-top', ''); top.append(element('span', '', language), element('span', '', `${count} ${count === 1 ? 'repo' : 'repos'}`)); const track = element('div', 'language-track', ''); const fill = element('span', 'language-fill', ''); fill.style.width = `${count / sorted[0][1] * 100}%`; track.append(fill); row.append(top, track); languages.append(row); });
  }
  // The public repository count is currently below one page (100); use the snapshot if requests are rate-limited.
  Promise.all([get('https://api.github.com/users/DominatorStufs'), get('https://api.github.com/users/DominatorStufs/repos?per_page=100&sort=updated')]).then(([profile, repos]) => render(profile, repos, true)).catch(() => Promise.all([get('profile.json'), get('repos.json')]).then(([profile, repos]) => render(profile, repos, false))).catch(() => { source.textContent = 'GitHub data is unavailable right now.'; stats.textContent = 'Could not load GitHub stats. Visit the GitHub profile to see the latest.'; trophies.textContent = ''; languages.textContent = ''; });
})();
