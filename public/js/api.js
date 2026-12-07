window.PracticeAI = window.PracticeAI || {};

(function (ns) {
  ns.escapeHtml = function (str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  ns.formatPromptHtml = function (str) {
    const escaped = ns.escapeHtml(str);
    return escaped.replace(
      /`([^`]+)`/g,
      '<code class="font-mono text-mono-md bg-surface-subtle px-1.5 py-0.5 rounded">$1</code>'
    );
  };

  ns.initialsAvatar = function (name) {
    const parts = String(name || 'User').trim().split(/\s+/);
    const initials = parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'U';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="48" fill="#101B36"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="34" font-weight="600">${initials}</text></svg>`;
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  };

  ns.difficultyBadge = function (difficulty) {
    if (difficulty === 'Easy') {
      return '<span class="rounded-full bg-success-container px-2.5 py-0.5 font-label text-label-sm text-on-success-container shrink-0" data-design-text-token="label-sm">Easy</span>';
    }
    if (difficulty === 'Hard') {
      return '<span class="rounded-full bg-error-container px-2.5 py-0.5 font-label text-label-sm text-on-error-container shrink-0" data-design-text-token="label-sm">Hard</span>';
    }
    return '<span class="rounded-full bg-warning-container px-2.5 py-0.5 font-label text-label-sm text-on-warning-container shrink-0" data-design-text-token="label-sm">Medium</span>';
  };

  ns.formatDateShort = function (iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  ns.formatMonthYear = function (iso) {
    if (!iso) return 'Recent';
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  ns.formatDuration = function (seconds) {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  };

  ns.apiFetch = async function (url, options = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      ...options
    });

    if (res.status === 401 && !options.skipAuthRedirect) {
      const nextUrl = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/login.html?next=${nextUrl}`;
      throw new Error('Authentication required');
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  };

  ns.showToast = function (message, variant = 'success') {
    let container = document.getElementById('practiceai-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'practiceai-toast-container';
      container.className = 'fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm';
      document.body.appendChild(container);
    }

    const palette =
      variant === 'error'
        ? 'border-error/30 bg-error-container text-on-error-container'
        : variant === 'info'
          ? 'border-primary/30 bg-primary-container text-on-primary-container'
          : 'border-success/30 bg-success-container text-on-success-container';

    const icon = variant === 'error' ? 'error' : variant === 'info' ? 'info' : 'check_circle';

    const toast = document.createElement('div');
    toast.className = `flex items-center gap-2.5 rounded-md border px-4 py-3 shadow-sm font-label text-label-md transition-opacity duration-surface-enter ${palette}`;
    toast.innerHTML = `<span class="material-symbols-outlined text-[18px] shrink-0">${icon}</span><span>${ns.escapeHtml(message)}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 180);
    }, 3200);
  };
})(window.PracticeAI);
