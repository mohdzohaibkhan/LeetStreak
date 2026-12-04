# LeetStreak

**LeetStreak** is a lightweight Manifest V3 Chrome extension that displays your **Current streak** right next to **All-time max streak** on your LeetCode profile heatmap.

## Features

- **Seamless UI Integration:** Matches LeetCode's native typography, spacing, and dark/light theme styling right beside `Total active days` and `All-time max streak`.
- **Accurate Multi-Year Streak Calculation:** Queries LeetCode's GraphQL `submissionCalendar` API for both the current and previous year so streaks crossing New Year's Day are counted accurately.
- **Zero-Overhead DOM Observation:** Uses a debounced `MutationObserver` that disconnects once the badge is injected, ensuring smooth page loads without slowing down the browser.

## Project Structure

```text
LeetStreak/
├── manifest.json   # Chrome Extension Manifest V3 configuration
├── content.js      # Fetches submission calendar and injects the current streak badge
└── README.md       # Project documentation
```

## Installation (Developer Mode)

1. Download or clone this folder onto your computer.
2. Open Google Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** using the toggle in the top-right corner.
4. Click **Load unpacked** and select the `LeetStreak` project folder (containing `manifest.json` and `content.js`).
5. Visit any LeetCode user profile page (e.g., `https://leetcode.com/u/<username>/`) to see the **Current streak** counter beside **All-time max streak**.

## How It Works

1. **Profile Detection:** `content.js` extracts the username from URLs matching `https://leetcode.com/u/<username>/`.
2. **Data Fetching:** It sends a `POST` request to `https://leetcode.com/graphql` for `userCalendar(year)` to retrieve daily UTC submission timestamps.
3. **Streak Calculation:** Starting from today (or yesterday, if you haven't submitted yet today), it counts consecutive active UTC days backward.
4. **DOM Injection:** It locates the `All-time max streak` wrapper in the submission heatmap header and appends the `Current streak` badge right after it.

## Troubleshooting

- **Badge not showing after an update:** Go to `chrome://extensions`, click the **Reload** icon on the **LeetStreak** card, and hard-refresh the LeetCode profile tab (`Ctrl + Shift + R` / `Cmd + Shift + R`).
- **Debug logs:** Open Chrome DevTools (`F12` -> **Console**) and look for `[LeetStreak]` messages to verify injection status or inspect network errors.

## License

MIT