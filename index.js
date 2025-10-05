// index.js — Tiny CRUD with SQLite backend
(() => {
    const API_URL = "http://localhost:3000/items";
    let items = []; // {id:number, title:string, notes:string, created:number, updated:number}[]

    // ------- DOM helper -------
    const h = (tag, props = {}, ...children) => {
        const el = document.createElement(tag);
        Object.entries(props || {}).forEach(([k, v]) => {
            if (k === "class") el.className = v;
            else if (k.startsWith("on") && typeof v === "function")
                el.addEventListener(k.slice(2).toLowerCase(), v);
            else if (k === "html") el.innerHTML = v;
            else el.setAttribute(k, v);
        });
        children.flat().forEach((c) =>
            el.append(c?.nodeType ? c : document.createTextNode(c ?? ""))
        );
        return el;
    };

    // ------- Styles -------
    const styles = `
  :root { --bg:#0b1220; --card:#10192d; --muted:#a9b4cf; --text:#e7edff; --accent:#6aa0ff; --danger:#ff6a6a; }
  *{box-sizing:border-box} body{margin:0;background:var(--bg);font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:var(--text)}
  .app{max-width:880px;margin:40px auto;padding:20px}
  .card{background:var(--card);border:1px solid #1a2440;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.25);padding:18px}
  .title{font-size:28px;margin:0 0 14px}
  .row{display:flex;gap:10px;flex-wrap:wrap}
  input,textarea{flex:1 1 240px;background:#0b1428;border:1px solid #1f2a4d;color:var(--text);padding:10px;border-radius:12px;outline:none}
  textarea{min-height:42px;resize:vertical}
  .btn{cursor:pointer;border:1px solid transparent;border-radius:12px;padding:10px 14px;font-weight:600}
  .btn.primary{background:var(--accent);color:#071225}
  .btn.ghost{background:transparent;border-color:#2a3a66;color:var(--muted)}
  .btn.danger{background:transparent;border-color:var(--danger);color:var(--danger)}
  .list{margin-top:18px;display:grid;gap:10px}
  .item{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:start;border:1px solid #1c2750;border-radius:14px;padding:12px;background:#0e1933}
  .meta{font-size:12px;color:var(--muted);margin-top:6px}
  .muted{color:var(--muted)}
  .actions{display:flex;gap:8px}
  .empty{color:var(--muted);text-align:center;padding:26px;border:1px dashed #2a3a66;border-radius:14px;background:#0d1630}
  .searchbar{display:flex;gap:10px;margin:10px 0 0}
  @media (max-width:640px){ .item{grid-template-columns:1fr} .actions{justify-content:flex-end} }
  `;

    // ------- App Shell -------
    const root = h("div", { class: "app" },
        h("style", { html: styles }),
        h("div", { class: "card" },
            h("h1", { class: "title" }, "🔖 CRUD (SQLite)"),
            h("div", { class: "row", id: "form" },
                h("input", { id: "title", placeholder: "Title *", maxlength: "120", "aria-label": "Title" }),
                h("textarea", { id: "notes", placeholder: "Notes (optional)", "aria-label": "Notes" }),
                h("button", { class: "btn primary", id: "addBtn", onClick: onAdd }, "Add")
            ),
            h("div", { class: "searchbar" },
                h("input", { id: "q", placeholder: "Search…", "aria-label": "Search", onInput: () => render() }),
                h("button", { class: "btn ghost", id: "refreshBtn", onClick: loadItems }, "Refresh")
            ),
            h("div", { class: "list", id: "list" })
        )
    );

    document.addEventListener("DOMContentLoaded", () => {
        document.body.append(root);
        loadItems();
    });

    // ------- Backend API helpers -------
    async function loadItems() {
        try {
            const res = await fetch(API_URL);
            items = await res.json();
            render();
        } catch (err) {
            toast("Error loading items");
        }
    }

    async function onAdd() {
        const title = $("#title").value.trim();
        const notes = $("#notes").value.trim();
        if (!title) return toast("Please enter a title.");

        try {
            const res = await fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ title, notes }),
            });

            if (!res.ok) throw new Error(`Server error ${res.status}`);
            const newItem = await res.json();

            items.unshift(newItem);
            $("#title").value = "";
            $("#notes").value = "";
            render();
        } catch (err) {
            console.error("Error adding item:", err);
            toast("Error adding item");
        }
    }

    async function onUpdate(id, fields) {
        try {
            const item = items.find((x) => x.id === id);
            if (!item) return;
            const updated = { ...item, ...fields };
            await fetch(`${API_URL}/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updated),
            });
            Object.assign(item, updated, { updated: Date.now() });
            render({ keepSearch: true });
        } catch {
            toast("Error updating item");
        }
    }

    async function onDelete(id) {
        try {
            await fetch(`${API_URL}/${id}`, { method: "DELETE" });
            items = items.filter((x) => x.id !== id);
            render({ keepSearch: true });
        } catch {
            toast("Error deleting item");
        }
    }

    // ------- Rendering -------
    function render(opts = {}) {
        const list = $("#list");
        const q = $("#q").value.toLowerCase().trim();
        const filtered = q
            ? items.filter((i) =>
                [i.title, i.notes].join(" ").toLowerCase().includes(q)
            )
            : items;

        if (!opts.keepSearch) $("#q").value = q;

        list.innerHTML = "";
        if (!filtered.length) {
            list.append(
                h("div", { class: "empty" },
                    items.length ? `No matches for “${q}”.` : "No items yet — add one above!"
                )
            );
            return;
        }

        filtered.forEach((item) => {
            const titleEl = h("input", {
                value: item.title,
                "aria-label": "Edit title",
                onChange: (e) =>
                    onUpdate(item.id, { title: e.target.value.trim() || item.title }),
            });

            const notesEl = h(
                "textarea",
                {
                    class: "muted",
                    placeholder: "Notes",
                    "aria-label": "Edit notes",
                    onChange: (e) => onUpdate(item.id, { notes: e.target.value }),
                },
                item.notes || ""
            );

            const meta = h(
                "div",
                { class: "meta" },
                `Created ${timeago(item.created)} • Updated ${timeago(item.updated)}`
            );

            const delBtn = h(
                "button",
                { class: "btn danger", onClick: () => onDelete(item.id) },
                "Delete"
            );

            const itemEl = h(
                "div",
                { class: "item" },
                h("div", {}, titleEl, notesEl, meta),
                h("div", { class: "actions" }, delBtn)
            );

            setTimeout(() => {
                titleEl.value = item.title;
                notesEl.value = item.notes || "";
            }, 0);

            list.append(itemEl);
        });
    }

    // ------- Utils -------
    function $(sel) {
        return document.querySelector(sel);
    }

    function timeago(ts) {
        const s = Math.floor((Date.now() - ts) / 1000);
        const map = [
            ["year", 31536000],
            ["month", 2592000],
            ["week", 604800],
            ["day", 86400],
            ["hour", 3600],
            ["minute", 60],
            ["second", 1],
        ];
        for (const [name, secs] of map) {
            const val = Math.floor(s / secs);
            if (val >= 1) return `${val} ${name}${val > 1 ? "s" : ""} ago`;
        }
        return "just now";
    }

    function toast(msg) {
        // quick inline "toast"
        const div = h("div", { class: "toast" }, msg);
        Object.assign(div.style, {
            position: "fixed",
            bottom: "20px",
            right: "20px",
            background: "#333",
            color: "#fff",
            padding: "10px 16px",
            borderRadius: "8px",
            zIndex: 1000,
            opacity: 0,
            transition: "opacity 0.3s",
        });
        document.body.append(div);
        requestAnimationFrame(() => (div.style.opacity = 1));
        setTimeout(() => {
            div.style.opacity = 0;
            setTimeout(() => div.remove(), 300);
        }, 2000);
    }
})();

