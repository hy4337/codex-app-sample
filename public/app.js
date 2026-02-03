class EntryForm extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    this.render();
    this.shadowRoot
      .querySelector("form")
      .addEventListener("submit", (event) => this.handleSubmit(event));
  }

  setSaving(isSaving) {
    const button = this.shadowRoot.querySelector("button");
    button.disabled = isSaving;
    button.textContent = isSaving ? "保存中..." : "保存";
  }

  async handleSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const formData = new FormData(form);
    const payload = {
      date: formData.get("date"),
      content: formData.get("content"),
    };

    if (!payload.date || !payload.content) {
      alert("日付と内容を入力してください。");
      return;
    }

    this.setSaving(true);
    try {
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "保存に失敗しました。");
      }

      form.reset();
      this.dispatchEvent(
        new CustomEvent("entry-created", { bubbles: true })
      );
    } catch (error) {
      alert(error.message);
    } finally {
      this.setSaving(false);
    }
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        form {
          display: grid;
          gap: 0.9rem;
          padding: 1.4rem 1.5rem 1.5rem;
          background: rgba(255, 255, 255, 0.9);
          border-radius: 16px;
          border: 1px solid rgba(148, 163, 184, 0.2);
          box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
          backdrop-filter: blur(6px);
        }
        label {
          display: grid;
          gap: 0.4rem;
          font-size: 0.9rem;
          color: #475569;
          font-weight: 600;
        }
        input, textarea {
          font: inherit;
          padding: 0.7rem 0.85rem;
          border-radius: 10px;
          border: 1px solid rgba(148, 163, 184, 0.6);
          background: #f8fafc;
          color: #0f172a;
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }
        input:focus, textarea:focus {
          outline: none;
          border-color: #6366f1;
          box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.15);
        }
        textarea {
          min-height: 140px;
          resize: vertical;
        }
        button {
          justify-self: start;
          border: none;
          border-radius: 999px;
          padding: 0.65rem 1.6rem;
          background: linear-gradient(120deg, #4f46e5, #6366f1);
          color: white;
          font-weight: 600;
          cursor: pointer;
          box-shadow: 0 10px 20px rgba(79, 70, 229, 0.25);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        button:hover {
          transform: translateY(-1px);
          box-shadow: 0 14px 24px rgba(79, 70, 229, 0.3);
        }
        button:disabled {
          opacity: 0.6;
          cursor: progress;
          transform: none;
          box-shadow: none;
        }
      </style>
      <form>
        <label>
          日付
          <input type="date" name="date" required />
        </label>
        <label>
          内容
          <textarea name="content" required placeholder="今日の出来事を書く..."></textarea>
        </label>
        <button type="submit">保存</button>
      </form>
    `;
  }
}

class EntryList extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    this.render();
  }

  setEntries(entries) {
    const list = this.shadowRoot.querySelector(".entries");
    list.innerHTML = "";

    if (!entries.length) {
      list.innerHTML = "<p class=\"empty\">まだ日記がありません。</p>";
      return;
    }

    for (const entry of entries) {
      const item = document.createElement("article");
      item.className = "entry";
      item.innerHTML = `
        <header>
          <h3>${entry.date}</h3>
          <span>${new Date(entry.createdAt).toLocaleString()}</span>
        </header>
        <p>${escapeHtml(entry.content)}</p>
      `;
      list.appendChild(item);
    }
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        .entries {
          display: grid;
          gap: 1.1rem;
          margin-top: 1.8rem;
        }
        .entry {
          background: rgba(255, 255, 255, 0.92);
          border-radius: 16px;
          padding: 1.2rem 1.35rem;
          border: 1px solid rgba(148, 163, 184, 0.2);
          box-shadow: 0 10px 24px rgba(15, 23, 42, 0.06);
        }
        header {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          gap: 1rem;
        }
        h3 {
          margin: 0;
          font-size: 1.15rem;
          color: #111827;
        }
        span {
          font-size: 0.82rem;
          color: #64748b;
        }
        p {
          margin: 0.85rem 0 0;
          white-space: pre-wrap;
          line-height: 1.6;
          color: #0f172a;
        }
        .empty {
          color: #64748b;
          text-align: center;
          padding: 2rem 0;
        }
      </style>
      <section class="entries"></section>
    `;
  }
}

class DiaryApp extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.handleEntryCreated = this.handleEntryCreated.bind(this);
  }

  connectedCallback() {
    this.render();
    this.entryList = this.shadowRoot.querySelector("entry-list");
    this.shadowRoot.addEventListener(
      "entry-created",
      this.handleEntryCreated
    );
    this.refreshEntries();
  }

  async refreshEntries() {
    const res = await fetch("/api/entries");
    const data = await res.json();
    this.entryList.setEntries(data.entries ?? []);
  }

  handleEntryCreated() {
    this.refreshEntries();
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        .container {
          display: grid;
          gap: 1.75rem;
        }
        header {
          display: grid;
          gap: 0.4rem;
        }
        h1 {
          margin: 0;
          font-size: 2.2rem;
          letter-spacing: -0.02em;
        }
        p {
          margin: 0;
          color: #64748b;
          font-size: 0.95rem;
        }
      </style>
      <div class="container">
        <header>
          <h1>日記アプリ</h1>
          <p>静かな時間を記録して、日々の気づきを育てましょう。</p>
        </header>
        <entry-form></entry-form>
        <entry-list></entry-list>
      </div>
    `;
  }
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

customElements.define("entry-form", EntryForm);
customElements.define("entry-list", EntryList);
customElements.define("diary-app", DiaryApp);
