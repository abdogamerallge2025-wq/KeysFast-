(() => {
  const SUPABASE_URL = "https://raxhgcawnjixlwjdheaz.supabase.co";
  const SUPABASE_KEY = "ضع_مفتاح_anon_public_هنا";

  const norm = (v) => (v || "").toString().trim().toLowerCase();
  const fmtPrice = (p) => {
    const clean = String(p ?? "").trim().replace(/^\$+|\$+$/g, "");
    return clean ? `$${clean}` : "";
  };

  let cachedRows = [];

  function setPriceKeepStyle(el, value) {
    if (!el || !value) return;
    // يحدّث النص الداخلي فقط حتى يبقى خط CSS الأصلي كما هو
    const leaf = Array.from(el.querySelectorAll("span, bdi, strong, small, p")).find(
      (n) => n.children.length === 0 && /\$|\d/.test(n.textContent)
    );
    const target = leaf || el;
    const prefix = /من\s*/i.test(target.textContent) ? "من " : "";
    target.textContent = `${prefix}${value}`;
  }

  function applyToCards(rows) {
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
        return (
          cardText.includes(norm(row.platform)) ||
          attrPlatform === norm(row.platform)
        );
      });

      if (!match) return;

      const priceEl = card.querySelector(
        "[data-price], .price, .game-price, [class*='price']"
      );
      const formatted = fmtPrice(match.price);
      if (priceEl && formatted) {
        setPriceKeepStyle(priceEl, formatted);
      }

      const linkEl = card.querySelector(
        "a[data-buy-link], a[href*='g2a.com'], a.buy-btn, a.btn"
      );
      if (linkEl && match.affiliate_url) {
        linkEl.href = match.affiliate_url;
      }
    });
  }

  function applyToModal(rows) {
    if (!rows.length) return;
    const modal =
      document.querySelector(
        ".modal.open, .modal.active, .product-modal, [role='dialog'], .game-modal"
      ) || document.body;

    const modalText = norm(modal.textContent);
    const gameRows = rows.filter((r) => {
      const n = norm(r.name);
      return n && modalText.includes(n.split(":")[0].trim());
    });
    if (!gameRows.length) return;

    const stdRow = gameRows.find((r) => /standard/i.test(r.edition || r.name || ""));
    const premRow = gameRows.find((r) =>
      /premium|deluxe|ultimate/i.test(r.edition || r.name || "")
    );

    // تحديث بطاقات النسخ داخل النافذة (Standard / Premium)
    modal
      .querySelectorAll("button, .edition-card, .edition-btn, [class*='edition']")
      .forEach((el) => {
        const t = norm(el.textContent);
        const row = t.includes("premium")
          ? premRow
          : t.includes("standard")
          ? stdRow
          : null;
        if (!row) return;
        const val = fmtPrice(row.price);
        if (!val) return;
        const priceNode = Array.from(el.querySelectorAll("*")).find(
          (n) => n.children.length === 0 && /\$|\d/.test(n.textContent)
        );
        if (priceNode) setPriceKeepStyle(priceNode, val);
      });

    // تحديث "يبدأ من" وأزرار المنصات (PC / Xbox) داخل النافذة
    const baseVal = fmtPrice((stdRow || gameRows[0]).price);
    if (!baseVal) return;

    Array.from(modal.querySelectorAll("*")).forEach((el) => {
      if (el.children.length > 0) return;
      const txt = el.textContent.trim();
      if (/^\$?\d+(\.\d+)?$/.test(txt)) {
        const parentTxt = el.parentElement ? el.parentElement.textContent : "";
        if (/يبدأ من|starting/i.test(parentTxt)) {
          el.textContent = baseVal;
        }
      }
    });

    modal.querySelectorAll("button, a").forEach((btn) => {
      const txt = btn.textContent;
      if (/\b(pc|xbox)\b/i.test(txt) && /\$?\d+\.\d+/.test(txt)) {
        const platformRow = /\bpc\b/i.test(txt)
          ? gameRows.find((r) => /pc/i.test(r.platform || ""))
          : gameRows.find((r) => /xbox/i.test(r.platform || ""));
        const val = fmtPrice(platformRow?.price || (stdRow || gameRows[0]).price);
        if (val) {
          btn.textContent = txt.replace(/\$?\d+(\.\d+)?/, val);
        }
      }
    });
  }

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
      cachedRows = rows;

      applyToCards(cachedRows);
      applyToModal(cachedRows);
    } catch (_) {}
  }

  const observer = new MutationObserver(() => {
    if (cachedRows.length) {
      applyToCards(cachedRows);
      applyToModal(cachedRows);
    }
  });

  const start = () => {
    syncPricesSafely();
    observer.observe(document.body, { childList: true, subtree: true });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
