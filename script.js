(function () {
        const STORAGE_KEY = "birthdays_v1";
        const form = document.getElementById("birthday-form");
        const list = document.getElementById("list");
        const empty = document.getElementById("empty");
        const toastRoot = document.getElementById("toast-root");

        function loadBirthdays() {
          try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw) : [];
          } catch {
            return [];
          }
        }

        function saveBirthdays(data) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        }

        function pad(n) {
          return n.toString().padStart(2, "0");
        }

        // Formats e.g. "5 Oct"
        function formatDayMonth(date) {
          const day = date.getDate();
          const month = date.toLocaleString(undefined, { month: "short" });
          return day + " " + month;
        }

        // Given "YYYY-MM-DD", compute the next occurrence Date object
        function nextOccurrence(dateStr) {
          const [y, m, d] = dateStr.split("-").map(Number);
          const now = new Date();
          const currentYear = now.getFullYear();
          // JS months: 0-based
          let candidate = new Date(currentYear, m - 1, d);
          // If today is past that date, push to next year
          const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          if (candidate < startOfToday) {
            candidate = new Date(currentYear + 1, m - 1, d);
          }
          return candidate;
        }

        // Whole days between start-of-today and target
        function daysUntil(target) {
          const now = new Date();
          const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          const startOfTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate());
          const ms = startOfTarget - startOfToday;
          return Math.round(ms / (1000 * 60 * 60 * 24));
        }

        function remainingText(n) {
          if (n === 0) return "Today!";
          if (n === 1) return "in 1 day";
          return "in " + n + " days";
        }

        function showToast(title, desc) {
          const el = document.createElement("div");
          el.className = "toast";
          el.innerHTML =
            '<div class="toast-content">' +
              '<div class="toast-title">' + title + "</div>" +
              (desc ? '<div class="toast-desc">' + desc + "</div>" : "") +
            "</div>" +
            '<button class="close" aria-label="Close">✕</button>';

          const closeBtn = el.querySelector(".close");
          closeBtn.addEventListener("click", () => {
            el.style.opacity = "0";
            el.style.transform = "translateY(8px)";
            setTimeout(() => el.remove(), 180);
          });

          toastRoot.appendChild(el);
          // auto remove after 3.2s
          setTimeout(() => {
            if (!document.body.contains(el)) return;
            el.style.opacity = "0";
            el.style.transform = "translateY(8px)";
            setTimeout(() => el.remove(), 180);
          }, 3200);
        }

        function render() {
          const data = loadBirthdays();
          if (!data.length) {
            list.innerHTML = "";
            empty.hidden = false;
            return;
          }
          empty.hidden = true;

          // Sort by days remaining ascending
          const sorted = data
            .map((item) => {
              const next = nextOccurrence(item.date);
              const remaining = daysUntil(next);
              return { ...item, next, remaining };
            })
            .sort((a, b) => a.remaining - b.remaining);

          list.innerHTML = "";
          for (const item of sorted) {
            const row = document.createElement("div");
            row.className = "item";
            const when = formatDayMonth(item.next);
            const remainText = remainingText(item.remaining);

            row.innerHTML =
              '<div>' +
                "<h3>" + item.name + "</h3>" +
                '<div class="meta">' + when + " • " + remainText + "</div>" +
              "</div>" +
              '<div class="meta" aria-hidden="true">' +
                pad(item.next.getDate()) + "-" + pad(item.next.getMonth() + 1) +
              "</div>" +
              '<div>' +
                '<button class="btn btn-accent" data-id="' + item.id + '">Delete</button>' +
              "</div>";

            const delBtn = row.querySelector("button[data-id]");
            delBtn.addEventListener("click", () => {
              const current = loadBirthdays();
              const nextData = current.filter((x) => x.id !== item.id);
              saveBirthdays(nextData);
              render();
            });

            list.appendChild(row);
          }
        }

        form.addEventListener("submit", (e) => {
          e.preventDefault();
          const formData = new FormData(form);
          const name = (formData.get("name") || "").toString().trim();
          const date = (formData.get("date") || "").toString();

          if (!name || !date) {
            showToast("Missing info", "Please provide both a name and a date.");
            return;
          }

          const data = loadBirthdays();
          const id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
          const nextDate = nextOccurrence(date);
          const when = formatDayMonth(nextDate);
          const remain = remainingText(daysUntil(nextDate));

          data.push({ id, name, date });
          saveBirthdays(data);
          render();

          // Clear inputs
          form.reset();

          // Show toast with "date month" and "days remaining"
          showToast("Birthday added", name + " — " + when + " • " + remain);
        });

        // Initial render
        render();
      })();