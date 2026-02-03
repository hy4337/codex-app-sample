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
          gap: 0.75rem;
          padding: 1rem;
          background: white;
          border-radius: 12px;
          box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);
        }
        label {
          display: grid;
          gap: 0.4rem;
          font-size: 0.9rem;
          color: #4b5563;
        }
        input, textarea {
          font: inherit;
          padding: 0.6rem 0.75rem;
          border-radius: 8px;
          border: 1px solid #d1d5db;
        }
        textarea {
          min-height: 120px;
          resize: vertical;
        }
        button {
          justify-self: start;
          border: none;
          border-radius: 999px;
          padding: 0.6rem 1.4rem;
          background: #2563eb;
          color: white;
          font-weight: 600;
          cursor: pointer;
        }
        button:disabled {
          opacity: 0.6;
          cursor: progress;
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
          gap: 1rem;
          margin-top: 1.5rem;
        }
        .entry {
          background: white;
          border-radius: 12px;
          padding: 1rem 1.25rem;
          box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06);
        }
        header {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          gap: 1rem;
        }
        h3 {
          margin: 0;
          font-size: 1.1rem;
        }
        span {
          font-size: 0.8rem;
          color: #6b7280;
        }
        p {
          margin: 0.75rem 0 0;
          white-space: pre-wrap;
        }
        .empty {
          color: #6b7280;
          text-align: center;
          padding: 1.5rem 0;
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
          gap: 1.5rem;
        }
        h1 {
          margin: 0;
          font-size: 2rem;
        }
      </style>
      <div class="container">
        <h1>日記アプリ</h1>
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
