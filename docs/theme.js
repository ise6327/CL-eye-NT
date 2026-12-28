// Runs before the page is drawn, so the lock screen opens in the chosen color. Holds no client data.
try { document.documentElement.dataset.color = localStorage.getItem('color') || 'berry'; } catch { /* storage is blocked: use the default */ }
