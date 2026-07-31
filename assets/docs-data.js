(() => {
  "use strict";

  const CATALOG_URL = "content/docs/catalog.json";
  const ui = {
    en: {
      all: "All",
      products: "Products",
      categories: "Categories",
      result: count => `${count} document${count === 1 ? "" : "s"}`,
      empty: "No documents match these filters.",
      loadError: "The documentation data could not be loaded.",
      published: "Published",
      planned: "Planned",
      updated: "Updated",
      contents: "On this page",
      back: "All documentation"
    },
    ko: {
      all: "전체",
      products: "제품",
      categories: "분류",
      result: count => `문서 ${count}개`,
      empty: "조건에 맞는 문서가 없습니다.",
      loadError: "문서 데이터를 불러오지 못했습니다.",
      published: "게시됨",
      planned: "예정",
      updated: "업데이트",
      contents: "이 페이지의 내용",
      back: "전체 문서"
    }
  };

  let catalog;
  let state = { product: "all", category: "all", query: "" };

  const language = () => {
    const value = localStorage.getItem("nex-language") || document.documentElement.lang || "en";
    return value === "ko" ? "ko" : "en";
  };
  const text = value => value?.[language()] ?? value?.en ?? "";
  const labels = () => ui[language()];
  const escapeSelector = value => String(value).replace(/["\\]/g, "\\$&");

  const fetchJson = async url => {
    const response = await fetch(url, { cache: "no-cache" });
    if (!response.ok) throw new Error(`${response.status} ${url}`);
    return response.json();
  };

  const documentHref = item => item.href || `docs-article.html?id=${encodeURIComponent(item.id)}`;
  const productFor = id => catalog.products.find(item => item.id === id);
  const categoryFor = id => catalog.categories.find(item => item.id === id);

  function makeFilterButton(kind, id, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "docs-filter";
    button.dataset.filterKind = kind;
    button.dataset.filterId = id;
    button.textContent = label;
    button.setAttribute("aria-pressed", String(state[kind] === id));
    return button;
  }

  function renderFilters() {
    const productRoot = document.querySelector("#docsProductFilters");
    const categoryRoot = document.querySelector("#docsCategoryFilters");
    if (!productRoot || !categoryRoot) return;
    productRoot.replaceChildren(
      makeFilterButton("product", "all", labels().all),
      ...catalog.products
        .slice()
        .sort((a, b) => a.order - b.order)
        .map(item => makeFilterButton("product", item.id, text(item.label)))
    );
    categoryRoot.replaceChildren(
      makeFilterButton("category", "all", labels().all),
      ...catalog.categories
        .slice()
        .sort((a, b) => a.order - b.order)
        .map(item => makeFilterButton("category", item.id, text(item.label)))
    );
    document.querySelectorAll("[data-doc-label]").forEach(element => {
      element.textContent = labels()[element.dataset.docLabel] || element.dataset.docLabel;
    });
  }

  function matches(item) {
    if (state.product !== "all" && item.product !== state.product) return false;
    if (state.category !== "all" && item.category !== state.category) return false;
    if (!state.query) return true;
    const haystack = [
      ...Object.values(item.title || {}),
      ...Object.values(item.summary || {}),
      ...(item.keywords || []),
      ...Object.values(productFor(item.product)?.label || {}),
      ...Object.values(categoryFor(item.category)?.label || {})
    ].join(" ").toLocaleLowerCase();
    return haystack.includes(state.query);
  }

  function makeCard(item) {
    const link = document.createElement("a");
    link.className = "docs-card docs-catalog-card";
    link.href = documentHref(item);
    link.dataset.docId = item.id;

    const meta = document.createElement("div");
    meta.className = "docs-card-meta";
    const product = document.createElement("span");
    product.textContent = text(productFor(item.product)?.label);
    const category = document.createElement("span");
    category.textContent = text(categoryFor(item.category)?.label);
    meta.append(product, category);

    const heading = document.createElement("h3");
    heading.textContent = text(item.title);
    const summary = document.createElement("p");
    summary.textContent = text(item.summary);
    const status = document.createElement("span");
    status.className = `status ${item.status === "published" ? "is-live" : "is-planned"}`;
    status.textContent = labels()[item.status] || item.status;
    link.append(meta, heading, summary, status);
    return link;
  }

  function renderCatalog() {
    const root = document.querySelector("#docsCatalog");
    const count = document.querySelector("#docsResultCount");
    if (!root) return;
    const documents = catalog.documents.filter(matches).sort((a, b) => a.order - b.order);
    root.replaceChildren();
    if (!documents.length) {
      const empty = document.createElement("p");
      empty.className = "docs-empty";
      empty.textContent = labels().empty;
      root.append(empty);
    } else {
      const groups = new Map();
      documents.forEach(item => {
        const category = item.category || "other";
        if (!groups.has(category)) groups.set(category, []);
        groups.get(category).push(item);
      });
      groups.forEach((items, categoryId) => {
        const section = document.createElement("section");
        section.className = "docs-catalog-group";
        const heading = document.createElement("h2");
        heading.textContent = text(categoryFor(categoryId)?.label) || categoryId;
        const grid = document.createElement("div");
        grid.className = "docs-cards";
        grid.append(...items.map(makeCard));
        section.append(heading, grid);
        root.append(section);
      });
    }
    if (count) count.textContent = labels().result(documents.length);
  }

  function createBlock(block) {
    if (block.type === "heading") {
      const level = block.level === 3 ? "h3" : "h2";
      const heading = document.createElement(level);
      heading.textContent = block.text || "";
      if (block.id) heading.id = block.id;
      return heading;
    }
    if (block.type === "list") {
      const list = document.createElement(block.ordered ? "ol" : "ul");
      (block.items || []).forEach(value => {
        const item = document.createElement("li");
        item.textContent = value;
        list.append(item);
      });
      return list;
    }
    if (block.type === "code") {
      const pre = document.createElement("pre");
      pre.className = "code";
      const code = document.createElement("code");
      code.textContent = block.code || "";
      if (block.language) code.dataset.language = block.language;
      pre.append(code);
      return pre;
    }
    if (block.type === "callout") {
      const aside = document.createElement("aside");
      aside.className = `doc-callout is-${block.tone || "info"}`;
      const title = document.createElement("strong");
      title.textContent = block.title || "";
      const paragraph = document.createElement("p");
      paragraph.textContent = block.text || "";
      aside.append(title, paragraph);
      return aside;
    }
    const paragraph = document.createElement("p");
    paragraph.textContent = block.text || "";
    return paragraph;
  }

  async function renderArticle() {
    const articleRoot = document.querySelector("#docArticle");
    if (!articleRoot) return false;
    const id = new URLSearchParams(location.search).get("id");
    const item = catalog.documents.find(document => document.id === id && document.source);
    if (!item) throw new Error("Unknown document");
    const article = await fetchJson(item.source);
    const lang = language();
    const blocks = article.content?.[lang] || article.content?.en || [];

    document.querySelector("#docTitle").textContent = text(article.title);
    document.querySelector("#docSummary").textContent = text(article.summary);
    document.querySelector("#docProduct").textContent = text(productFor(item.product)?.label);
    document.querySelector("#docUpdated").textContent = `${labels().updated} ${article.updated}`;
    document.title = `${text(article.title)} | Nex EngineWorks`;
    document.querySelector('meta[name="description"]')?.setAttribute("content", text(article.summary));
    articleRoot.replaceChildren(...blocks.map(createBlock));

    const back = document.querySelector("#docBack");
    if (back) back.textContent = `← ${labels().back}`;
    const tocRoot = document.querySelector("#docToc");
    if (tocRoot) {
      tocRoot.replaceChildren();
      const title = document.createElement("h4");
      title.textContent = labels().contents;
      tocRoot.append(title);
      blocks.filter(block => block.type === "heading" && block.id).forEach(block => {
        const link = document.createElement("a");
        link.href = `#${block.id}`;
        link.textContent = block.text;
        tocRoot.append(link);
      });
    }
    return true;
  }

  async function init() {
    try {
      catalog = await fetchJson(CATALOG_URL);
      if (document.querySelector("#docsCatalog")) {
        renderFilters();
        renderCatalog();
        document.querySelector("#docsSearch")?.addEventListener("input", event => {
          state.query = event.target.value.trim().toLocaleLowerCase();
          renderCatalog();
        });
        document.querySelector(".docs-filter-panel")?.addEventListener("click", event => {
          const button = event.target.closest("[data-filter-kind]");
          if (!button) return;
          state.query = document.querySelector("#docsSearch")?.value.trim().toLocaleLowerCase() || "";
          state[button.dataset.filterKind] = button.dataset.filterId;
          renderFilters();
          renderCatalog();
        });
      } else {
        await renderArticle();
      }
    } catch (error) {
      const root = document.querySelector("#docsCatalog, #docArticle");
      if (root) {
        const message = document.createElement("p");
        message.className = "note";
        message.textContent = labels().loadError;
        root.replaceChildren(message);
      }
      console.error("Documentation loader:", error);
    }
  }

  window.addEventListener("nex:language", async () => {
    if (!catalog) return;
    if (document.querySelector("#docsCatalog")) {
      renderFilters();
      renderCatalog();
    } else {
      await renderArticle();
    }
  });

  init();
})();
