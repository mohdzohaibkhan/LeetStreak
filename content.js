const BADGE_ID = "leetstreak-current-streak";
let lastProcessedUrl = "";
let isFetching = false;
let debounceTimer = null;
let observer = null;

function getUsernameFromPath() {
  const match = window.location.pathname.match(/^\/u\/([^/]+)/);
  return match ? match[1] : null;
}

function calculateCurrentStreak(submissionCalendarJson) {
  if (!submissionCalendarJson) return 0;

  const calendar =
    typeof submissionCalendarJson === "string"
      ? JSON.parse(submissionCalendarJson)
      : submissionCalendarJson;

  const activeUtcDays = new Set();
  for (const [tsStr, count] of Object.entries(calendar)) {
    if (Number(count) > 0) {
      activeUtcDays.add(Math.floor(Number(tsStr) / 86400));
    }
  }

  const todayUtcDay = Math.floor(Date.now() / 86400000);
  const yesterdayUtcDay = todayUtcDay - 1;

  let cursorDay;
  if (activeUtcDays.has(todayUtcDay)) {
    cursorDay = todayUtcDay;
  } else if (activeUtcDays.has(yesterdayUtcDay)) {
    cursorDay = yesterdayUtcDay;
  } else {
    return 0;
  }

  let streak = 0;
  while (activeUtcDays.has(cursorDay)) {
    streak += 1;
    cursorDay -= 1;
  }

  return streak;
}

async function fetchCalendarForYear(username, year) {
  const response = await fetch("https://leetcode.com/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `
        query userProfileCalendar($username: String!, $year: Int) {
          matchedUser(username: $username) {
            userCalendar(year: $year) {
              submissionCalendar
            }
          }
        }
      `,
      variables: { username, year },
    }),
  });

  if (!response.ok) {
    throw new Error(`GraphQL status ${response.status}`);
  }

  const data = await response.json();
  return data?.data?.matchedUser?.userCalendar?.submissionCalendar || null;
}

async function fetchUserStreak(username) {
  const currentYear = new Date().getFullYear();
  const calCurrent = await fetchCalendarForYear(username, currentYear);

  const calPrev = await fetchCalendarForYear(username, currentYear - 1);

  const merged = {};
  for (const raw of [calPrev, calCurrent]) {
    if (!raw) continue;
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    Object.assign(merged, parsed);
  }

  return calculateCurrentStreak(merged);
}

function findMaxStreakTarget() {
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT
  );
  let node;
  while ((node = walker.nextNode())) {
    if (node.nodeValue && node.nodeValue.includes("All-time max streak")) {
      const labelEl = node.parentElement;
      const parent = labelEl?.parentElement;

      let blockEl = labelEl;
      if (parent && parent.children.length >= 2) {
        
        const nextSib = labelEl.nextElementSibling;
        if (nextSib && /^\d+$/.test(nextSib.textContent.trim())) {
          blockEl = parent;
        }
      }

      return { labelEl, blockEl, parent };
    }
  }
  return null;
}

function injectBadge(streak) {
  const target = findMaxStreakTarget();
  if (!target || !target.blockEl) return false;

  if (document.getElementById(BADGE_ID)) {
    return true;
  }

  const badge = document.createElement("span");
  badge.id = BADGE_ID;
  badge.style.marginLeft = "16px";
  badge.style.display = "inline-flex";
  badge.style.alignItems = "center";
  badge.style.gap = "4px";
  if (target.labelEl?.className) {
    badge.className = target.labelEl.className;
  }
  badge.innerHTML = `Current streak: <strong style="font-weight: 600;">${streak}</strong>`;

  target.blockEl.insertAdjacentElement("afterend", badge);

  lastProcessedUrl = window.location.href;
  console.log("[LeetStreak] Injected current streak:", streak);
  return true;
}

async function runOnce() {
  const username = getUsernameFromPath();
  if (!username) return;

  if (
    lastProcessedUrl === window.location.href &&
    document.getElementById(BADGE_ID)
  ) {
    return;
  }

  const target = findMaxStreakTarget();
  if (!target) return;

  if (isFetching) return;
  isFetching = true;

  try {
    const streak = await fetchUserStreak(username);
    if (injectBadge(streak) && observer) {
      observer.disconnect();
    }
  } catch (err) {
    console.warn("[LeetStreak] Error:", err);
  } finally {
    isFetching = false;
  }
}

function scheduleCheck() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(runOnce, 300);
}

window.addEventListener("load", scheduleCheck);
scheduleCheck();

observer = new MutationObserver(scheduleCheck);
observer.observe(document.documentElement, { childList: true, subtree: true });