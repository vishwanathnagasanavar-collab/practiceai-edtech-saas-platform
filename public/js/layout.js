window.PracticeAI = window.PracticeAI || {};

(function (ns) {
  window.toggleSidebar = function () {
    const sidebar = document.getElementById('app-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (!sidebar || !backdrop) return;
    sidebar.classList.toggle('-translate-x-full');
    backdrop.classList.toggle('hidden');
  };

  ns.initShell = async function () {
    const { user } = await ns.apiFetch('/api/auth/me');
    ns.currentUser = user;

    applyUserToChrome(user);
    wireGlobalSearch();
    wireNotifications();
    wireProfileMenu(user);

    return user;
  };

  ns.applyUserToChrome = applyUserToChrome;

  function applyUserToChrome(user) {
    const fallback = ns.initialsAvatar(user.fullName);
    const avatarSrc = user.avatarUrl || fallback;

    document.querySelectorAll('[data-user-name]').forEach((el) => {
      el.textContent = user.fullName;
    });
    document.querySelectorAll('[data-user-major]').forEach((el) => {
      el.textContent = user.major || user.academicYear || 'Student';
    });
    document.querySelectorAll('[data-user-avatar]').forEach((img) => {
      img.alt = user.fullName;
      img.src = avatarSrc;
      img.onerror = function () {
        if (this.src !== fallback) this.src = fallback;
      };
    });
  }

  function wireGlobalSearch() {
    const input = document.getElementById('global-search-input');
    if (!input) return;

    const wrapper = input.closest('label');
    if (!wrapper) return;
    wrapper.classList.add('relative');

    let dropdown = document.getElementById('global-search-dropdown');
    if (!dropdown) {
      dropdown = document.createElement('div');
      dropdown.id = 'global-search-dropdown';
      dropdown.className =
        'hidden absolute left-0 right-0 top-full mt-2 z-50 rounded-md border border-border bg-surface-card shadow-md overflow-hidden';
      wrapper.appendChild(dropdown);
    }

    let timer = null;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      const q = input.value.trim();
      if (!q) {
        dropdown.classList.add('hidden');
        dropdown.innerHTML = '';
        return;
      }
      timer = setTimeout(async () => {
        try {
          const { practiceSets } = await ns.apiFetch(
            `/api/practice-sets?search=${encodeURIComponent(q)}`
          );
          if (!practiceSets.length) {
            dropdown.innerHTML =
              '<div class="px-4 py-3 font-body text-body-sm text-on-surface-variant">No matching subjects or topics.</div>';
          } else {
            dropdown.innerHTML = practiceSets
              .slice(0, 6)
              .map((s) => {
                const href =
                  s.status === 'completed'
                    ? `/results.html?id=${encodeURIComponent(s.id)}`
                    : `/practice.html?id=${encodeURIComponent(s.id)}`;
                const badge =
                  s.status === 'completed'
                    ? `<span class="font-title text-title-sm text-on-success-container tabular-nums">${s.scorePercent}%</span>`
                    : '<span class="font-label text-label-sm text-primary">Resume</span>';
                return `
                  <a href="${href}" class="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-surface-subtle transition-colors duration-state-change border-b border-border last:border-b-0">
                    <div class="min-w-0">
                      <p class="font-title text-title-sm text-on-surface truncate">${ns.escapeHtml(s.subject)}</p>
                      <p class="font-body text-body-sm text-on-surface-variant truncate">${ns.escapeHtml(s.topic)}</p>
                    </div>
                    ${badge}
                  </a>
                `;
              })
              .join('');
          }
          dropdown.classList.remove('hidden');
        } catch {
          dropdown.classList.add('hidden');
        }
      }, 180);
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const q = input.value.trim();
        window.location.href = q
          ? `/my-practice.html?search=${encodeURIComponent(q)}`
          : '/my-practice.html';
      } else if (e.key === 'Escape') {
        dropdown.classList.add('hidden');
      }
    });

    document.addEventListener('click', (e) => {
      if (!wrapper.contains(e.target)) {
        dropdown.classList.add('hidden');
      }
    });
  }

  function wireNotifications() {
    const btn = document.getElementById('notifications-btn');
    if (!btn) return;

    const container = document.createElement('div');
    container.className = 'relative';
    btn.parentNode.insertBefore(container, btn);
    container.appendChild(btn);

    const dot = btn.querySelector('[data-notif-dot]');

    const popover = document.createElement('div');
    popover.id = 'notifications-popover';
    popover.className =
      'hidden absolute right-0 top-full mt-2 w-80 sm:w-96 z-50 rounded-md border border-border bg-surface-card shadow-md overflow-hidden';
    container.appendChild(popover);

    async function loadNotifications() {
      try {
        const data = await ns.apiFetch('/api/notifications');
        if (dot) {
          dot.classList.toggle('hidden', data.unreadCount === 0);
        }
        renderNotifications(data.notifications);
      } catch {
        // ignore transient errors
      }
    }

    function renderNotifications(items) {
      const header = `
        <div class="flex items-center justify-between border-b border-border px-4 py-3 bg-surface">
          <span class="font-title text-title-sm text-on-surface">Notifications</span>
          <button type="button" id="mark-all-notifs-btn" class="font-label text-label-sm text-primary hover:text-primary-hover">Mark all read</button>
        </div>
      `;
      if (!items.length) {
        popover.innerHTML =
          header +
          '<div class="px-4 py-6 text-center font-body text-body-sm text-on-surface-variant">You are all caught up.</div>';
      } else {
        popover.innerHTML =
          header +
          '<div class="max-h-80 overflow-y-auto divide-y divide-border">' +
          items
            .map(
              (n) => `
            <a href="${ns.escapeHtml(n.link || '/dashboard.html')}" data-notif-id="${ns.escapeHtml(n.id)}" class="notif-item block px-4 py-3 hover:bg-surface-subtle transition-colors duration-state-change ${n.isRead ? 'opacity-75' : 'bg-primary-container/15'}">
              <div class="flex items-start justify-between gap-2">
                <p class="font-title text-title-sm text-on-surface">${ns.escapeHtml(n.title)}</p>
                ${n.isRead ? '' : '<span class="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary"></span>'}
              </div>
              <p class="font-body text-body-sm text-on-surface-variant mt-0.5">${ns.escapeHtml(n.message)}</p>
            </a>
          `
            )
            .join('') +
          '</div>';
      }

      const markAllBtn = document.getElementById('mark-all-notifs-btn');
      if (markAllBtn) {
        markAllBtn.addEventListener('click', async (e) => {
          e.preventDefault();
          e.stopPropagation();
          await ns.apiFetch('/api/notifications/mark-read', { method: 'POST', body: JSON.stringify({}) });
          await loadNotifications();
        });
      }

      popover.querySelectorAll('.notif-item').forEach((el) => {
        el.addEventListener('click', async () => {
          const id = el.dataset.notifId;
          if (id) {
            await ns.apiFetch('/api/notifications/mark-read', {
              method: 'POST',
              body: JSON.stringify({ id })
            }).catch(() => {});
          }
        });
      });
    }

    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const willOpen = popover.classList.contains('hidden');
      if (willOpen) {
        await loadNotifications();
        popover.classList.remove('hidden');
      } else {
        popover.classList.add('hidden');
      }
    });

    document.addEventListener('click', (e) => {
      if (!container.contains(e.target)) {
        popover.classList.add('hidden');
      }
    });

    loadNotifications();
  }

  function wireProfileMenu(user) {
    const avatarBtn = document.getElementById('header-profile-btn');
    if (!avatarBtn) return;

    const container = document.createElement('div');
    container.className = 'relative';
    avatarBtn.parentNode.insertBefore(container, avatarBtn);
    container.appendChild(avatarBtn);

    const menu = document.createElement('div');
    menu.className =
      'hidden absolute right-0 top-full mt-2 w-56 z-50 rounded-md border border-border bg-surface-card shadow-md overflow-hidden';
    menu.innerHTML = `
      <div class="border-b border-border px-4 py-3">
        <p class="font-title text-title-sm text-on-surface truncate" data-user-name>${ns.escapeHtml(user.fullName)}</p>
        <p class="font-body text-body-sm text-on-surface-variant truncate">${ns.escapeHtml(user.email)}</p>
      </div>
      <div class="p-1.5 space-y-0.5">
        <a href="/settings.html" class="flex items-center gap-2.5 rounded px-3 py-2 font-label text-label-md text-on-surface hover:bg-surface-subtle transition-colors duration-state-change">
          <span class="material-symbols-outlined text-[18px] text-on-surface-variant">settings</span>
          <span>Account Settings</span>
        </a>
        <button type="button" id="header-signout-btn" class="w-full flex items-center gap-2.5 rounded px-3 py-2 font-label text-label-md text-error hover:bg-error-container/40 transition-colors duration-state-change">
          <span class="material-symbols-outlined text-[18px]">logout</span>
          <span>Sign Out</span>
        </button>
      </div>
    `;
    container.appendChild(menu);

    avatarBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      menu.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
      if (!container.contains(e.target)) {
        menu.classList.add('hidden');
      }
    });

    const signOutBtn = menu.querySelector('#header-signout-btn');
    signOutBtn.addEventListener('click', async () => {
      await ns.apiFetch('/api/auth/logout', { method: 'POST', skipAuthRedirect: true });
      window.location.href = '/login.html';
    });
  }
})(window.PracticeAI);
