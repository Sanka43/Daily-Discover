(() => {
  'use strict';

  const CATEGORIES = [
    'news',
    'amazing-facts',
    'technology-ai',
    'lifestyle',
    'travel',
    'food',
    'science',
    'automotive',
    'home-diy',
    'psychology',
    'entertainment',
  ];

  const STORAGE_KEY = 'dd_admin_auth_v1';

  const state = {
    repo: 'Sanka43/Daily-Discover',
    branch: 'main',
    token: '',
    user: null,
    articles: [],
    authors: [],
    media: [],
    editingArticle: null, // null = new, or article object
    mediaPickMode: null,  // 'hero' | 'markdown' | null
    slugManual: false,
  };

  const $ = (id) => document.getElementById(id);

  // ---------- Utilities ----------
  function showToast(msg, type = '') {
    const el = $('toast');
    el.textContent = msg;
    el.className = `toast ${type}`.trim();
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), 3800);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function slugify(str) {
    return String(str || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  function toBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }

  function fromBase64Utf8(b64) {
    const clean = b64.replace(/\s/g, '');
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }

  // ---------- GitHub API ----------
  async function ghFetch(path, options = {}) {
    const url = path.startsWith('http') ? path : `https://api.github.com${path}`;
    const res = await fetch(url, {
      cache: 'no-store',
      ...options,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${state.token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      let errMsg = `GitHub API error (${res.status})`;
      try {
        const data = await res.json();
        if (data.message) errMsg = data.message;
      } catch (_) {}
      throw new Error(errMsg);
    }
    if (res.status === 204) return null;
    return res.json();
  }

  async function ghGetFile(path) {
    const data = await ghFetch(
      `/repos/${state.repo}/contents/${encodeURIComponent(path).replace(/%2F/g, '/')}?ref=${encodeURIComponent(state.branch)}`
    );
    return {
      sha: data.sha,
      content: fromBase64Utf8(data.content),
    };
  }

  async function ghPutFile(path, contentStr, message, sha = null, isBase64 = false) {
    const body = {
      message,
      content: isBase64 ? contentStr : toBase64Utf8(contentStr),
      branch: state.branch,
    };
    if (sha) body.sha = sha;
    return ghFetch(`/repos/${state.repo}/contents/${encodeURIComponent(path).replace(/%2F/g, '/')}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  async function ghDeleteFile(path, sha, message) {
    return ghFetch(`/repos/${state.repo}/contents/${encodeURIComponent(path).replace(/%2F/g, '/')}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        sha,
        branch: state.branch,
      }),
    });
  }

  // ---------- Frontmatter Parser & Serializer ----------
  function parseFrontmatter(raw) {
    const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    if (!match) return { data: {}, body: raw };
    const yaml = match[1];
    const body = match[2].replace(/^\r?\n/, '');
    const data = {};
    const lines = yaml.split(/\r?\n/);

    let currentKey = null;
    let currentList = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line.trim() || line.trim().startsWith('#')) continue;

      // List item under currentKey (e.g. faq or multiline sources)
      if (/^\s+-\s+/.test(line) && currentKey) {
        const itemText = line.replace(/^\s+-\s+/, '').trim();
        if (!Array.isArray(data[currentKey])) data[currentKey] = [];
        if (itemText.startsWith('q:') || itemText.startsWith('a:')) {
          const obj = {};
          const [k, ...rest] = itemText.split(':');
          obj[k.trim()] = unquoteYaml(rest.join(':').trim());
          // Check next line for paired key
          if (i + 1 < lines.length && /^\s+(q|a):/.test(lines[i + 1])) {
            i++;
            const nextLine = lines[i].trim();
            const [k2, ...rest2] = nextLine.split(':');
            obj[k2.trim()] = unquoteYaml(rest2.join(':').trim());
          }
          data[currentKey].push(obj);
        } else {
          data[currentKey].push(unquoteYaml(itemText));
        }
        continue;
      }

      const kv = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
      if (!kv) continue;
      const key = kv[1];
      let val = kv[2].trim();
      currentKey = key;

      if (val === '') {
        currentList = [];
        data[key] = currentList;
      } else if (val.startsWith('[') && val.endsWith(']')) {
        const inner = val.slice(1, -1).trim();
        data[key] = inner
          ? inner.split(',').map((s) => unquoteYaml(s.trim())).filter(Boolean)
          : [];
      } else if (val === 'true') {
        data[key] = true;
      } else if (val === 'false') {
        data[key] = false;
      } else {
        data[key] = unquoteYaml(val);
      }
    }
    return { data, body };
  }

  function unquoteYaml(s) {
    if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
      return s.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, '\n');
    }
    return s;
  }

  function quoteYaml(s) {
    return `"${String(s || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  }

  function serializeArticle(meta, body) {
    const lines = ['---'];
    lines.push(`title: ${quoteYaml(meta.title)}`);
    lines.push(`description: ${quoteYaml(meta.description)}`);
    lines.push(`category: ${meta.category}`);
    lines.push(`tags: [${meta.tags.map((t) => quoteYaml(t)).join(', ')}]`);
    lines.push(`author: ${meta.author}`);
    lines.push(`publishDate: ${meta.publishDate}`);
    if (meta.updatedDate) lines.push(`updatedDate: ${meta.updatedDate}`);
    lines.push(`heroImage: ${quoteYaml(meta.heroImage)}`);
    lines.push(`heroAlt: ${quoteYaml(meta.heroAlt)}`);
    lines.push(`featured: ${Boolean(meta.featured)}`);
    lines.push(`draft: ${Boolean(meta.draft)}`);

    if (meta.faq && meta.faq.length > 0) {
      lines.push('faq:');
      meta.faq.forEach((item) => {
        lines.push(`  - q: ${quoteYaml(item.q)}`);
        lines.push(`    a: ${quoteYaml(item.a)}`);
      });
    }
    if (meta.sources && meta.sources.length > 0) {
      lines.push(`sources: [${meta.sources.map((s) => quoteYaml(s)).join(', ')}]`);
    }
    if (meta.redirectFrom && meta.redirectFrom.length > 0) {
      lines.push(`redirectFrom: [${meta.redirectFrom.map((s) => quoteYaml(s)).join(', ')}]`);
    }

    lines.push('---', '', body.trim(), '');
    return lines.join('\n');
  }

  // ---------- Lightweight Markdown Renderer ----------
  function renderMarkdown(md) {
    let html = escapeHtml(md || '');
    // Code blocks
    html = html.replace(/```([\s\S]*?)```/g, (_, code) => `<pre><code>${code.trim()}</code></pre>`);
    // Tables (GFM)
    html = html.replace(/(?:^\|.*\|[ \t]*\n?){2,}/gm, (block) => {
      const rows = block.trim().split('\n').map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
      if (rows.length < 2 || !rows[1].every((c) => /^:?-{2,}:?$/.test(c))) return block;
      const th = rows[0].map((c) => `<th>${c}</th>`).join('');
      const body = rows.slice(2).map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('');
      return `<table><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table>\n\n`;
    });
    // Headings
    html = html.replace(/^###(.+)$/gm, '<h3>$1</h3>');
    html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
    html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
    // Blockquotes
    html = html.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>');
    // Images & Links
    html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" />');
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    // Bold & Italic
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    // Lists
    html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`);
    // Paragraphs
    html = html
      .split(/\n{2,}/)
      .map((block) => {
        const t = block.trim();
        if (!t) return '';
        if (/^<(h1|h2|h3|ul|ol|blockquote|pre|img|table)/.test(t)) return t;
        return `<p>${t.replace(/\n/g, '<br />')}</p>`;
      })
      .join('\n');
    return html;
  }

  // ---------- Image Optimization (1200x675 JPEG) ----------
  function optimizeImageTo1200x675(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const targetW = 1200;
        const targetH = 675;
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');

        const srcRatio = img.width / img.height;
        const dstRatio = targetW / targetH;
        let sx = 0, sy = 0, sw = img.width, sh = img.height;
        if (srcRatio > dstRatio) {
          sw = img.height * dstRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / dstRatio;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
        canvas.toBlob(
          (blob) => {
            if (!blob) return reject(new Error('Canvas compression failed'));
            resolve(blob);
          },
          'image/jpeg',
          0.85
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Could not read image file'));
      };
      img.src = url;
    });
  }

  // ---------- Data Loading ----------
  async function syncAll() {
    showToast('Syncing with GitHub...');
    try {
      const tree = await ghFetch(
        `/repos/${state.repo}/git/trees/${encodeURIComponent(state.branch)}?recursive=1`
      );
      const blobs = (tree.tree || []).filter((n) => n.type === 'blob');

      const articleNodes = blobs.filter(
        (n) => n.path.startsWith('src/content/articles/') && n.path.endsWith('.md')
      );
      const authorNodes = blobs.filter(
        (n) => n.path.startsWith('src/content/authors/') && n.path.endsWith('.json')
      );
      const mediaNodes = blobs.filter(
        (n) => n.path.startsWith('public/images/articles/') && /\.(jpe?g|png|webp|svg)$/i.test(n.path)
      );

      // Load authors
      state.authors = await Promise.all(
        authorNodes.map(async (node) => {
          const f = await ghGetFile(node.path);
          const slug = node.path.split('/').pop().replace(/\.json$/, '');
          return { slug, path: node.path, sha: f.sha, ...JSON.parse(f.content) };
        })
      );

      // Load articles
      state.articles = await Promise.all(
        articleNodes.map(async (node) => {
          const f = await ghGetFile(node.path);
          const parsed = parseFrontmatter(f.content);
          const parts = node.path.replace('src/content/articles/', '').split('/');
          const slug = parts[parts.length - 1].replace(/\.md$/, '');
          const folderCat = parts.length > 1 ? parts[0] : (parsed.data.category || 'amazing-facts');
          return {
            path: node.path,
            sha: f.sha,
            slug,
            category: parsed.data.category || folderCat,
            title: parsed.data.title || slug,
            description: parsed.data.description || '',
            tags: Array.isArray(parsed.data.tags) ? parsed.data.tags : [],
            author: parsed.data.author || 'daily-discover-staff',
            publishDate: String(parsed.data.publishDate || '').trim(),
            updatedDate: parsed.data.updatedDate ? String(parsed.data.updatedDate).slice(0, 10) : '',
            heroImage: parsed.data.heroImage || '',
            heroAlt: parsed.data.heroAlt || '',
            featured: Boolean(parsed.data.featured),
            draft: Boolean(parsed.data.draft),
            faq: Array.isArray(parsed.data.faq) ? parsed.data.faq : [],
            sources: Array.isArray(parsed.data.sources) ? parsed.data.sources : [],
            redirectFrom: Array.isArray(parsed.data.redirectFrom) ? parsed.data.redirectFrom : [],
            body: parsed.body || '',
          };
        })
      );

      state.articles.sort((a, b) => pubTime(b.publishDate) - pubTime(a.publishDate));

      state.media = mediaNodes.map((n) => ({
        path: n.path,
        sha: n.sha,
        name: n.path.split('/').pop(),
        publicUrl: '/' + n.path.replace(/^public\//, ''),
        rawUrl: `https://raw.githubusercontent.com/${state.repo}/${state.branch}/${n.path}`,
      }));

      populateSelects();
      renderDashboard();
      renderArticlesTable();
      renderMediaGrid();
      renderAuthorsGrid();
      checkDeployStatus();
      showToast(`Synced ${state.articles.length} articles`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function checkDeployStatus() {
    const pill = $('deploy-pill');
    const txt = $('deploy-text');
    try {
      const data = await ghFetch(`/repos/${state.repo}/actions/runs?per_page=1`);
      const run = data.workflow_runs && data.workflow_runs[0];
      if (!run) {
        txt.textContent = 'No deploys yet';
        return;
      }
      pill.classList.remove('success', 'running', 'failed');
      if (run.status !== 'completed') {
        pill.classList.add('running');
        txt.textContent = `Deploying (${run.status})...`;
      } else if (run.conclusion === 'success') {
        pill.classList.add('success');
        txt.textContent = 'Live & Deployed';
      } else {
        pill.classList.add('failed');
        txt.textContent = `Deploy ${run.conclusion}`;
      }
    } catch (_) {
      txt.textContent = 'Deploy status N/A';
    }
  }

  // ---------- Rendering ----------
  function populateSelects() {
    const catFilter = $('filter-category');
    const edCat = $('ed-category');
    const prevCatFilter = catFilter.value;
    const prevEdCat = edCat.value;
    catFilter.innerHTML = '<option value="">All Categories</option>';
    edCat.innerHTML = '';
    CATEGORIES.forEach((c) => {
      catFilter.insertAdjacentHTML('beforeend', `<option value="${c}">${c}</option>`);
      edCat.insertAdjacentHTML('beforeend', `<option value="${c}">${c}</option>`);
    });
    if (prevCatFilter && CATEGORIES.includes(prevCatFilter)) catFilter.value = prevCatFilter;
    if (prevEdCat && CATEGORIES.includes(prevEdCat)) edCat.value = prevEdCat;

    const auFilter = $('filter-author');
    const edAu = $('ed-author');
    const prevAuFilter = auFilter.value;
    const prevEdAu = edAu.value;
    auFilter.innerHTML = '<option value="">All Authors</option>';
    edAu.innerHTML = '';
    state.authors.forEach((a) => {
      auFilter.insertAdjacentHTML('beforeend', `<option value="${a.slug}">${escapeHtml(a.name)}</option>`);
      edAu.insertAdjacentHTML('beforeend', `<option value="${a.slug}">${escapeHtml(a.name)}</option>`);
    });
    if (prevAuFilter && state.authors.some((a) => a.slug === prevAuFilter)) auFilter.value = prevAuFilter;
    if (prevEdAu && state.authors.some((a) => a.slug === prevEdAu)) edAu.value = prevEdAu;
  }

  function renderDashboard() {
    const total = state.articles.length;
    const drafts = state.articles.filter((a) => a.draft).length;
    const published = total - drafts;
    const featured = state.articles.filter((a) => a.featured).length;

    $('nav-article-count').textContent = total;
    $('kpi-total').textContent = total;
    $('kpi-published').textContent = published;
    $('kpi-drafts').textContent = drafts;
    $('kpi-featured').textContent = featured;

    // Category bars
    const counts = {};
    CATEGORIES.forEach((c) => (counts[c] = 0));
    state.articles.forEach((a) => {
      counts[a.category] = (counts[a.category] || 0) + 1;
    });
    const maxCount = Math.max(1, ...Object.values(counts));
    $('category-breakdown').innerHTML = CATEGORIES.map((c) => {
      const n = counts[c] || 0;
      const pct = Math.round((n / maxCount) * 100);
      return `
        <div class="cat-row">
          <div class="cat-name">${c}</div>
          <div class="cat-bar-bg"><div class="cat-bar-fill" style="width:${pct}%"></div></div>
          <div class="cat-count">${n}</div>
        </div>
      `;
    }).join('');

    // Recent articles
    const recent = state.articles.slice(0, 6);
    $('recent-articles-list').innerHTML = recent.map((a) => `
      <div class="recent-item" data-edit-path="${escapeHtml(a.path)}">
        <div>
          <div class="recent-title">${escapeHtml(a.title)}</div>
          <div class="recent-meta">${a.category} · ${showPubDate(a.publishDate)}</div>
        </div>
        <span class="badge ${a.draft ? 'badge-amber' : 'badge-green'}">${a.draft ? 'Draft' : 'Published'}</span>
      </div>
    `).join('');

    $('recent-articles-list').querySelectorAll('[data-edit-path]').forEach((el) => {
      el.addEventListener('click', () => {
        const art = state.articles.find((x) => x.path === el.dataset.editPath);
        if (art) openEditor(art);
      });
    });
  }

  function renderArticlesTable() {
    const q = $('filter-search').value.toLowerCase().trim();
    const cat = $('filter-category').value;
    const st = $('filter-status').value;
    const au = $('filter-author').value;

    const filtered = state.articles.filter((a) => {
      if (cat && a.category !== cat) return false;
      if (au && a.author !== au) return false;
      if (st === 'published' && a.draft) return false;
      if (st === 'draft' && !a.draft) return false;
      if (st === 'featured' && !a.featured) return false;
      if (q) {
        const hay = `${a.title} ${a.slug} ${a.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const tbody = $('articles-tbody');
    $('articles-empty').classList.toggle('hidden', filtered.length > 0);

    tbody.innerHTML = filtered.map((a) => `
      <tr>
        <td>
          <strong>${escapeHtml(a.title)}</strong>
          <div class="muted-text">/${a.category}/${a.slug}/</div>
        </td>
        <td><span class="badge">${a.category}</span></td>
        <td>${escapeHtml(a.author)}</td>
        <td>${showPubDate(a.publishDate)}</td>
        <td>
          <span class="badge ${a.draft ? 'badge-amber' : 'badge-green'}">${a.draft ? 'Draft' : 'Published'}</span>
          ${a.featured ? '<span class="badge badge-indigo">Featured</span>' : ''}
        </td>
        <td class="text-right">
          <div class="row-actions">
            <button class="btn btn-secondary btn-sm" data-act="edit" data-path="${escapeHtml(a.path)}">Edit</button>
            <button class="btn btn-ghost btn-sm" data-act="toggle-draft" data-path="${escapeHtml(a.path)}">
              ${a.draft ? 'Publish' : 'Unpublish'}
            </button>
            <a class="btn btn-ghost btn-sm" href="https://dailydiscover.xyz/${a.category}/${a.slug}/" target="_blank" rel="noopener">↗</a>
            <button class="btn btn-danger btn-sm" data-act="delete" data-path="${escapeHtml(a.path)}">Delete</button>
          </div>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('button[data-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const art = state.articles.find((x) => x.path === btn.dataset.path);
        if (!art) return;
        const act = btn.dataset.act;
        if (act === 'edit') openEditor(art);
        else if (act === 'toggle-draft') await quickToggleDraft(art);
        else if (act === 'delete') await deleteArticle(art);
      });
    });
  }

  async function quickToggleDraft(art) {
    try {
      const updated = { ...art, draft: !art.draft };
      const md = serializeArticle(updated, updated.body);
      await ghPutFile(art.path, md, `${updated.draft ? 'Unpublish' : 'Publish'}: ${art.title}`, art.sha);
      showToast(updated.draft ? 'Moved to Drafts' : 'Published & Deploying!', 'success');
      await syncAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function deleteArticle(art) {
    if (!confirm(`Delete "${art.title}"? This will commit the deletion to GitHub.`)) return;
    try {
      await ghDeleteFile(art.path, art.sha, `Delete article: ${art.title}`);
      showToast('Article deleted', 'success');
      await syncAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ---------- Editor ----------
  function switchView(viewName) {
    document.querySelectorAll('.view').forEach((v) => v.classList.add('hidden'));
    $(`view-${viewName}`).classList.remove('hidden');
    document.querySelectorAll('.nav-item').forEach((b) => {
      b.classList.toggle('active', b.dataset.view === viewName);
    });
    const titles = {
      dashboard: 'Dashboard',
      articles: 'Articles',
      editor: state.editingArticle ? 'Edit Article' : 'New Article',
      media: 'Media Library',
      authors: 'Authors',
    };
    $('page-title').textContent = titles[viewName] || 'Admin';
    document.querySelector('.sidebar').classList.remove('open');
  }

  // publishDate may be 'YYYY-MM-DD' or a full ISO datetime
  function pubTime(v) {
    const t = Date.parse(v || '');
    return Number.isNaN(t) ? 0 : t;
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function toLocalInput(v) {
    if (!v) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return `${v}T00:00`;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return String(v).slice(0, 16);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
  function fromLocalInput(v) {
    if (!v) return '';
    if (/T00:00$/.test(v)) return v.slice(0, 10);
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return v;
    return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }
  function showPubDate(v) {
    if (!v) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
    return toLocalInput(v).replace('T', ' ');
  }

  function openEditor(article = null) {
    state.editingArticle = article;
    state.slugManual = Boolean(article);

    const today = toLocalInput(new Date().toISOString());
    $('editor-mode-badge').textContent = article ? 'Editing' : 'New Article';
    $('save-btn').classList.toggle('hidden', !article);
    $('ed-title').value = article ? article.title : '';
    $('ed-slug').value = article ? article.slug : '';
    $('ed-description').value = article ? article.description : '';
    $('ed-category').value = article ? article.category : CATEGORIES[0];
    $('ed-author').value = article ? article.author : (state.authors[0]?.slug || 'daily-discover-staff');
    $('ed-publish-date').value = article ? toLocalInput(article.publishDate) : today;
    $('ed-updated-date').value = article ? article.updatedDate : '';
    $('ed-tags').value = article ? article.tags.join(', ') : '';
    $('ed-featured').checked = article ? article.featured : false;
    $('ed-draft').checked = article ? article.draft : false;
    $('ed-hero-image').value = article ? article.heroImage : '';
    $('ed-hero-alt').value = article ? article.heroAlt : '';
    $('ed-body').value = article ? article.body : '## Introduction\n\nWrite your article content here...\n';
    $('ed-sources').value = article ? article.sources.join('\n') : '';
    $('ed-redirects').value = article ? article.redirectFrom.join('\n') : '';

    renderFaqList(article ? article.faq : []);
    updateCountersAndPreview();
    switchView('editor');
  }

  function renderFaqList(items) {
    const list = $('faq-list');
    list.innerHTML = '';
    items.forEach((item) => addFaqRow(item.q, item.a));
  }

  function addFaqRow(q = '', a = '') {
    const row = document.createElement('div');
    row.className = 'faq-item';
    row.innerHTML = `
      <input type="text" class="faq-q" placeholder="Question" value="${escapeHtml(q)}" />
      <input type="text" class="faq-a" placeholder="Answer" value="${escapeHtml(a)}" />
      <button type="button" class="btn btn-danger btn-sm">✕</button>
    `;
    row.querySelector('button').addEventListener('click', () => row.remove());
    $('faq-list').appendChild(row);
  }

  function updateHeroPreview() {
    const val = $('ed-hero-image').value.trim();
    const img = $('ed-hero-preview');
    const empty = $('hero-preview-empty');
    if (!val) {
      img.classList.add('hidden');
      empty.classList.remove('hidden');
      return;
    }
    const found = state.media.find((m) => m.publicUrl === val);
    img.src = found ? `${found.rawUrl}?v=${encodeURIComponent(found.sha || '')}` : val;
    img.classList.remove('hidden');
    empty.classList.add('hidden');
  }

  function updateCountersAndPreview() {
    const titleVal = $('ed-title').value;
    const tLen = titleVal.length;
    const tEl = $('ed-title-count');
    tEl.textContent = `${tLen} / 110`;
    tEl.className = `counter ${tLen > 110 ? 'bad' : tLen > 0 ? 'ok' : ''}`;

    const descVal = $('ed-description').value;
    const dLen = descVal.length;
    const dEl = $('ed-desc-count');
    dEl.textContent = `${dLen} / 170`;
    const isGoodDesc = dLen >= 50 && dLen <= 170;
    dEl.className = `counter ${isGoodDesc ? 'ok' : dLen > 0 ? 'warn' : ''}`;

    const bar = $('ed-desc-bar');
    if (bar) {
      bar.style.width = `${Math.min(100, Math.round((dLen / 170) * 100))}%`;
      bar.style.background = isGoodDesc ? 'var(--green)' : dLen > 0 ? 'var(--amber)' : 'var(--border)';
    }

    const cat = $('ed-category').value || 'news';
    const slug = $('ed-slug').value.trim() || 'article-slug';
    if ($('ed-url-cat')) $('ed-url-cat').textContent = cat;
    if ($('serp-url')) $('serp-url').textContent = `dailydiscover.xyz › ${cat} › ${slug}`;
    if ($('serp-title')) $('serp-title').textContent = titleVal.trim() || 'Article Title Preview';
    if ($('serp-desc')) $('serp-desc').textContent = descVal.trim() || 'Your meta description will appear here in Google search results...';

    const chipsEl = $('ed-tags-chips');
    if (chipsEl) {
      const tags = $('ed-tags').value.split(',').map((s) => s.trim()).filter(Boolean);
      chipsEl.innerHTML = tags.map((t) => `<span class="tag-chip">#${escapeHtml(t)}</span>`).join('');
    }

    updateHeroPreview();

    const body = $('ed-body').value;
    const words = body.trim() ? body.trim().split(/\s+/).length : 0;
    const mins = Math.max(1, Math.round(words / 200));
    $('editor-stats').textContent = `${words} words · ${mins} min read`;

    $('ed-preview').innerHTML = renderMarkdown(body);
  }

  async function saveArticle(asDraft, { stayInEditor = false } = {}) {
    const title = $('ed-title').value.trim();
    const slug = slugify($('ed-slug').value.trim() || title);
    const description = $('ed-description').value.trim();
    const category = $('ed-category').value;
    const author = $('ed-author').value;
    const publishDate = fromLocalInput($('ed-publish-date').value);
    const updatedDate = $('ed-updated-date').value;
    const heroImage = $('ed-hero-image').value.trim();
    const heroAlt = $('ed-hero-alt').value.trim();
    const body = $('ed-body').value;

    if (!title || !slug) return showToast('Title and slug are required', 'error');
    if (description.length < 50 || description.length > 170) {
      return showToast('Meta description must be 50–170 characters', 'error');
    }
    if (!heroImage || !heroAlt) return showToast('Hero image and alt text are required', 'error');

    const tags = $('ed-tags').value.split(',').map((s) => s.trim()).filter(Boolean);
    const faq = Array.from($('faq-list').querySelectorAll('.faq-item'))
      .map((row) => ({
        q: row.querySelector('.faq-q').value.trim(),
        a: row.querySelector('.faq-a').value.trim(),
      }))
      .filter((x) => x.q && x.a);
    const sources = $('ed-sources').value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    const redirectFrom = $('ed-redirects').value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

    $('ed-draft').checked = asDraft;

    const meta = {
      title,
      description,
      category,
      tags,
      author,
      publishDate,
      updatedDate,
      heroImage,
      heroAlt,
      featured: $('ed-featured').checked,
      draft: asDraft,
      faq,
      sources,
      redirectFrom,
    };

    const newPath = `src/content/articles/${category}/${slug}.md`;
    const md = serializeArticle(meta, body);

    try {
      $('save-btn').disabled = true;
      $('save-draft-btn').disabled = true;
      $('publish-btn').disabled = true;

      const prev = state.editingArticle;
      let putRes;
      if (prev && prev.path === newPath) {
        putRes = await ghPutFile(newPath, md, `Update article: ${title}`, prev.sha);
      } else {
        putRes = await ghPutFile(newPath, md, `${prev ? 'Move' : 'Create'} article: ${title}`);
        if (prev && prev.path !== newPath) {
          await ghDeleteFile(prev.path, prev.sha, `Remove old path after move: ${prev.path}`);
        }
      }

      const newSha = putRes?.content?.sha || prev?.sha || null;
      const updatedArticle = {
        path: newPath,
        sha: newSha,
        slug,
        ...meta,
        body: body.trim(),
      };
      state.editingArticle = updatedArticle;

      showToast(
        asDraft
          ? 'Saved as Draft!'
          : stayInEditor
            ? 'Changes saved! GitHub Actions is deploying...'
            : 'Published! GitHub Actions is deploying...',
        'success'
      );
      await syncAll();
      if (stayInEditor) {
        state.editingArticle = state.articles.find((a) => a.path === newPath) || updatedArticle;
        $('save-btn').classList.remove('hidden');
      } else {
        switchView('articles');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      $('save-btn').disabled = false;
      $('save-draft-btn').disabled = false;
      $('publish-btn').disabled = false;
    }
  }

  // ---------- Media ----------
  function renderMediaGrid() {
    const q = ($('media-search')?.value || '').toLowerCase().trim();
    const items = state.media.filter((m) => !q || m.name.toLowerCase().includes(q));
    $('media-grid').innerHTML = items.map((m) => `
      <div class="media-card">
        <img src="${m.rawUrl}?v=${encodeURIComponent(m.sha || '')}" alt="${escapeHtml(m.name)}" loading="lazy" />
        <div class="media-info">
          <div class="media-name">${escapeHtml(m.publicUrl)}</div>
          <div class="media-actions">
            <button class="btn btn-secondary btn-sm" data-copy="${escapeHtml(m.publicUrl)}">Copy Path</button>
          </div>
        </div>
      </div>
    `).join('');

    $('media-grid').querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        navigator.clipboard.writeText(btn.dataset.copy);
        showToast('Copied path to clipboard', 'success');
      });
    });
  }

  function openMediaPicker(mode) {
    state.mediaPickMode = mode;
    $('modal-media-grid').innerHTML = state.media.map((m) => `
      <div class="media-card">
        <img src="${m.rawUrl}?v=${encodeURIComponent(m.sha || '')}" alt="${escapeHtml(m.name)}" loading="lazy" />
        <div class="media-info">
          <div class="media-name">${escapeHtml(m.name)}</div>
          <button class="btn btn-primary btn-sm" data-pick="${escapeHtml(m.publicUrl)}">Select</button>
        </div>
      </div>
    `).join('');

    $('modal-media-grid').querySelectorAll('[data-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const url = btn.dataset.pick;
        if (state.mediaPickMode === 'hero') {
          $('ed-hero-image').value = url;
          updateHeroPreview();
        } else if (state.mediaPickMode === 'markdown') {
          insertAtCursor($('ed-body'), `![Image description](${url})`);
          updateCountersAndPreview();
        }
        $('media-modal').classList.add('hidden');
      });
    });
    $('media-modal').classList.remove('hidden');
  }

  async function handleImageUpload(file, setAsHero = false) {
    if (!file) return;
    const baseName = slugify(file.name.replace(/\.[^.]+$/, '')) || `img-${Date.now()}`;
    const filename = `${baseName}.jpg`;
    const repoPath = `public/images/articles/${filename}`;

    try {
      showToast('Optimizing to 1200×675 JPEG...');
      const blob = await optimizeImageTo1200x675(file);
      const buf = await blob.arrayBuffer();
      const b64 = arrayBufferToBase64(buf);
      const existing = state.media.find((m) => m.path === repoPath);
      const putRes = await ghPutFile(repoPath, b64, `Upload optimized image: ${filename}`, existing?.sha || null, true);

      const publicUrl = `/images/articles/${filename}`;
      const newMediaItem = {
        path: repoPath,
        sha: putRes?.content?.sha || String(Date.now()),
        name: filename,
        publicUrl,
        rawUrl: `https://raw.githubusercontent.com/${state.repo}/${state.branch}/${repoPath}`,
      };
      const idx = state.media.findIndex((m) => m.path === repoPath);
      if (idx >= 0) {
        state.media[idx] = newMediaItem;
      } else {
        state.media.unshift(newMediaItem);
      }
      renderMediaGrid();

      if (setAsHero) {
        $('ed-hero-image').value = publicUrl;
        updateHeroPreview();
      }
      showToast(`Uploaded ${filename} (${Math.round(blob.size / 1024)} KB)`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      $('hero-file-input').value = '';
      $('media-upload-input').value = '';
    }
  }

  // ---------- Authors ----------
  function renderAuthorsGrid() {
    $('authors-grid').innerHTML = state.authors.map((a) => `
      <div class="card author-card">
        <div class="author-head">
          <img src="${a.avatar.startsWith('/') ? a.avatar : '/images/avatar-staff.svg'}" alt="" />
          <div>
            <strong>${escapeHtml(a.name)}</strong>
            <div class="muted-text">${escapeHtml(a.role)}</div>
          </div>
        </div>
        <p class="muted-text" style="margin:0;">${escapeHtml(a.bio)}</p>
        <div>
          <button class="btn btn-secondary btn-sm" data-edit-author="${escapeHtml(a.slug)}">Edit Author</button>
        </div>
      </div>
    `).join('');

    $('authors-grid').querySelectorAll('[data-edit-author]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const au = state.authors.find((x) => x.slug === btn.dataset.editAuthor);
        if (au) openAuthorModal(au);
      });
    });
  }

  function openAuthorModal(author = null) {
    $('author-modal-title').textContent = author ? 'Edit Author' : 'New Author';
    $('au-slug').value = author ? author.slug : '';
    $('au-slug').disabled = Boolean(author);
    $('au-name').value = author ? author.name : '';
    $('au-role').value = author ? author.role : '';
    $('au-bio').value = author ? author.bio : '';
    $('au-avatar').value = author ? author.avatar : '/images/avatar-staff.svg';
    $('author-modal').dataset.editingSha = author ? author.sha : '';
    $('author-modal').classList.remove('hidden');
  }

  // ---------- Markdown Toolbar Helper ----------
  function insertAtCursor(textarea, snippet) {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const before = textarea.value.slice(0, start);
    const after = textarea.value.slice(end);
    textarea.value = before + snippet + after;
    textarea.focus();
    textarea.selectionStart = textarea.selectionEnd = start + snippet.length;
  }

  function applyMdFormat(type) {
    const ta = $('ed-body');
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const sel = ta.value.slice(start, end) || 'text';
    const map = {
      h2: `\n## ${sel}\n`,
      h3: `\n### ${sel}\n`,
      bold: `**${sel}**`,
      italic: `*${sel}*`,
      link: `[${sel}](https://)`,
      ul: `\n- ${sel}`,
      ol: `\n1. ${sel}`,
      quote: `\n> ${sel}\n`,
      code: `\n\`\`\`\n${sel}\n\`\`\`\n`,
    };
    if (type === 'table') {
      const cols = parseInt(prompt('Columns (1-8):', '3'), 10);
      if (!cols) return;
      const rows = parseInt(prompt('Body rows (1-30):', '3'), 10);
      if (!rows) return;
      const c = Math.min(Math.max(cols, 1), 8);
      const r = Math.min(Math.max(rows, 1), 30);
      const row = (fn) => '| ' + Array.from({ length: c }, (_, i) => fn(i)).join(' | ') + ' |';
      const lines = [row((i) => `Header ${i + 1}`), row(() => '---')];
      for (let n = 0; n < r; n++) lines.push(row(() => 'Cell'));
      map.table = `\n\n${lines.join('\n')}\n\n`;
    }
    const rep = map[type];
    if (!rep) return;
    ta.value = ta.value.slice(0, start) + rep + ta.value.slice(end);
    ta.focus();
    updateCountersAndPreview();
  }

  // ---------- Auth & Init ----------
  async function connect(repo, branch, token, remember) {
    state.repo = repo.trim();
    state.branch = branch.trim() || 'main';
    state.token = token.trim();

    const user = await ghFetch('/user');
    await ghFetch(`/repos/${state.repo}`);
    state.user = user;

    if (remember) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ repo: state.repo, branch: state.branch, token: state.token }));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }

    $('user-name').textContent = user.login;
    $('user-avatar').src = user.avatar_url || '/images/avatar-staff.svg';
    $('repo-label').textContent = `${state.repo} (${state.branch})`;

    $('auth-screen').classList.add('hidden');
    $('app-shell').classList.remove('hidden');
    await syncAll();
  }

  function bindEvents() {
    $('auth-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('auth-error').classList.add('hidden');
      $('auth-submit').disabled = true;
      try {
        await connect(
          $('auth-repo').value,
          $('auth-branch').value,
          $('auth-token').value,
          $('auth-remember').checked
        );
      } catch (err) {
        $('auth-error').textContent = err.message;
        $('auth-error').classList.remove('hidden');
      } finally {
        $('auth-submit').disabled = false;
      }
    });

    $('logout-btn').addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    });

    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.view === 'editor') {
          openEditor(null);
        } else {
          switchView(btn.dataset.view);
        }
      });
    });

    document.querySelectorAll('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.goto));
    });

    $('mobile-menu-btn').addEventListener('click', () => {
      document.querySelector('.sidebar').classList.toggle('open');
    });

    $('refresh-all-btn').addEventListener('click', syncAll);
    $('theme-toggle-btn').addEventListener('click', () => {
      const root = document.documentElement;
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      localStorage.setItem('dd_admin_theme', next);
    });
    $('dash-new-btn').addEventListener('click', () => openEditor(null));
    $('articles-new-btn').addEventListener('click', () => openEditor(null));
    $('editor-back-btn').addEventListener('click', () => switchView('articles'));

    ['filter-search', 'filter-category', 'filter-status', 'filter-author'].forEach((id) => {
      $(id).addEventListener('input', renderArticlesTable);
      $(id).addEventListener('change', renderArticlesTable);
    });

    $('ed-title').addEventListener('input', () => {
      if (!state.slugManual) $('ed-slug').value = slugify($('ed-title').value);
      updateCountersAndPreview();
    });
    $('ed-slug').addEventListener('input', () => {
      state.slugManual = true;
      updateCountersAndPreview();
    });
    $('ed-category').addEventListener('change', updateCountersAndPreview);
    $('ed-tags').addEventListener('input', updateCountersAndPreview);
    $('ed-hero-image').addEventListener('input', updateHeroPreview);
    $('ed-description').addEventListener('input', updateCountersAndPreview);
    $('ed-body').addEventListener('input', updateCountersAndPreview);

    $('editor-view-mode').querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('editor-view-mode').querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const split = $('md-split');
        split.classList.remove('mode-write', 'mode-preview');
        if (btn.dataset.mode === 'write') split.classList.add('mode-write');
        if (btn.dataset.mode === 'preview') split.classList.add('mode-preview');
      });
    });

    $('md-toolbar').querySelectorAll('button[data-md]').forEach((btn) => {
      btn.addEventListener('click', () => applyMdFormat(btn.dataset.md));
    });

    $('add-faq-btn').addEventListener('click', () => addFaqRow());
    $('save-draft-btn').addEventListener('click', () => saveArticle(true));
    $('save-btn').addEventListener('click', () => saveArticle(Boolean($('ed-draft').checked), { stayInEditor: true }));
    $('publish-btn').addEventListener('click', () => saveArticle(false));

    $('browse-hero-btn').addEventListener('click', () => openMediaPicker('hero'));
    $('md-insert-img-btn').addEventListener('click', () => openMediaPicker('markdown'));
    $('close-media-modal').addEventListener('click', () => $('media-modal').classList.add('hidden'));

    $('upload-hero-btn').addEventListener('click', () => $('hero-file-input').click());
    $('hero-file-input').addEventListener('change', (e) => handleImageUpload(e.target.files[0], true));
    $('media-upload-input').addEventListener('change', (e) => handleImageUpload(e.target.files[0], false));
    $('media-search').addEventListener('input', renderMediaGrid);

    $('new-author-btn').addEventListener('click', () => openAuthorModal(null));
    $('close-author-modal').addEventListener('click', () => $('author-modal').classList.add('hidden'));
    $('cancel-author-btn').addEventListener('click', () => $('author-modal').classList.add('hidden'));

    $('author-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const slug = slugify($('au-slug').value);
      const payload = {
        name: $('au-name').value.trim(),
        role: $('au-role').value.trim(),
        bio: $('au-bio').value.trim(),
        avatar: $('au-avatar').value.trim(),
        social: {},
      };
      const path = `src/content/authors/${slug}.json`;
      const sha = $('author-modal').dataset.editingSha || null;
      try {
        await ghPutFile(path, JSON.stringify(payload, null, 2) + '\n', `Save author: ${payload.name}`, sha);
        $('author-modal').classList.add('hidden');
        showToast('Author saved!', 'success');
        await syncAll();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  async function init() {
    const savedTheme = localStorage.getItem('dd_admin_theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
    bindEvents();
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const { repo, branch, token } = JSON.parse(saved);
        if (repo && token) {
          $('auth-repo').value = repo;
          $('auth-branch').value = branch || 'main';
          $('auth-token').value = token;
          await connect(repo, branch || 'main', token, true);
        }
      } catch (_) {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  }

  init();
})();
