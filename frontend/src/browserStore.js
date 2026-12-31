// Local implementation of just the query operations used by the preview.
// This is a separate device-only workspace. It does not handle credentials.
function from(table) {
  const key = "researchoir.guest." + table;
  const conditions = [];
  let action = "read",
    record,
    one = false,
    sort;
  const query = {
    select() {
      return this;
    },
    eq(field, value) {
      conditions.push((row) => row[field] === value);
      return this;
    },
    order(field, { ascending }) {
      sort = { field, ascending };
      return this;
    },
    insert(data) {
      action = "insert";
      record = data;
      return this;
    },
    upsert(data) {
      action = "upsert";
      record = data;
      return this;
    },
    update(data) {
      action = "update";
      record = data;
      return this;
    },
    delete() {
      action = "delete";
      return this;
    },
    maybeSingle() {
      one = true;
      return this;
    },
    single() {
      one = true;
      return this;
    },
    then(resolve, reject) {
      return Promise.resolve()
        .then(() => {
          try {
            let rows = JSON.parse(localStorage.getItem(key) || "[]");
            const matches = (row) => conditions.every((test) => test(row));
            let result = rows.filter(matches);
            if (action === "delete") rows = rows.filter((row) => !matches(row));
            if (action === "update")
              result.forEach((row) => Object.assign(row, record));
            if (action === "insert" || action === "upsert") {
              let row = rows.find((item) => item.id === record.id);
              if (!row) {
                row = {
                  id: crypto.randomUUID(),
                  created_at: new Date().toISOString(),
                };
                rows.push(row);
              }
              Object.assign(row, record);
              result = [row];
            }
            if (action !== "read")
              localStorage.setItem(key, JSON.stringify(rows));
            if (sort)
              result.sort(
                (a, b) =>
                  (sort.ascending ? 1 : -1) *
                  String(a[sort.field]).localeCompare(String(b[sort.field])),
              );
            return { data: one ? (result[0] ?? null) : result, error: null };
          } catch {
            return {
              data: null,
              error: {
                message:
                  "Browser storage is unavailable. Allow local storage or free up space and try again.",
              },
            };
          }
        })
        .then(resolve, reject);
    },
  };
  return query;
}
export const browserStore = { from };
