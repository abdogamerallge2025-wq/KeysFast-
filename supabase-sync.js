(() => {
  const SUPABASE_URL = "https://raxhgcawnjixlwjdheaz.supabase.co";
  const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJheGhnY2F3bmppeGx3amRoZWF6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg1NDQ3OTAsImV4cCI6MjExNDEyMDc5MH0.XGDRMxu2NpYkWjs6_Ihq_VhANB8p0U3D55EyKuyo5YM";

  const norm = (v) => (v || "").toString().trim().toLowerCase();

  async function syncPricesSafely() {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/keysfast?select=*`, {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
      });
      if (!res.ok) return;

      const rows = await res.json();
      if (!Array.isArray(rows) || !rows.length) return;

      const candidates = document.querySelectorAll(
        "[data-game], [data-game-name], .game-card, .card, article"
      );

      candidates.forEach((card) => {
        const cardText = norm(card.textContent);
        const attrName = norm(
          card.dataset.game || card.dataset.gameName || card.dataset.name
        );
        const attrPlatform = norm(card.dataset.platform);

        const match = rows.find((row) => {
          const rowName = norm(row.name);
          if (!rowName) return false;
          const nameOk = attrName ? attrName === rowName : cardText.includes(rowName);
          if (!nameOk) return false;
          if (!attrPlatform || !row.platform) return true;
          return cardText.includes(norm(row.platform)) || attrPlatform === norm(row.platform);
        });

        if (!match) return;

        const priceEl = card.querySelector(
          "[data-price], .price, .game-price, [class*='price']"
        );
        if (priceEl && match.price !== null && match.price !== undefined && match.price !== "") {
          priceEl.textContent = `$${match.price}`;
        }

        const linkEl = card.querySelector(
          "a[data-buy-link], a[href*='g2a.com'], a.buy-btn, a.btn"
        );
        if (linkEl && match.affiliate_url) {
          linkEl.href = match.affiliate_url;
        }
      });
    } catch (_) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", syncPricesSafely);
  } else {
    syncPricesSafely();
  }
})();
