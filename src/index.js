
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-Admin-Pin"
    };

    const json = (data, status = 200) =>
      new Response(JSON.stringify(data), { status, headers: cors });

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    if (url.pathname === "/api/health") {
      return json({ status: "ok", shop: "ZOUL TECH HUB" });
    }
    if (
  url.pathname === "/api/admin/verify" &&
  request.method === "POST"
) {
  const pin = request.headers.get("X-Admin-Pin");

  if (!env.ADMIN_PIN || pin !== env.ADMIN_PIN) {
    return json({ error: "Incorrect PIN" }, 401);
  }

  return json({ success: true });
}

    if (url.pathname === "/api/products" && request.method === "GET") {
      try {
        const { results } = await env.DB.prepare(
          "SELECT * FROM products ORDER BY id DESC"
        ).all();
        return json(results);
      } catch {
        return json({ error: "Database query failed" }, 500);
      }
    }

    // Protect all product changes
    if (
      url.pathname === "/api/products" ||
      url.pathname.startsWith("/api/products/")
    ) {
      if (!env.ADMIN_PIN ||
          request.headers.get("X-Admin-Pin") !== env.ADMIN_PIN) {
        return json({ error: "Unauthorized" }, 401);
      }

      try {
        if (url.pathname === "/api/products" &&
            request.method === "POST") {
          const p = await request.json();

          if (!p.name?.trim() || !p.cat?.trim() ||
              !Number.isFinite(Number(p.price)) ||
              Number(p.price) <= 0 ||
              !Number.isInteger(Number(p.stock)) ||
              Number(p.stock) < 0) {
            return json({ error: "Invalid product details" }, 400);
          }

          const result = await env.DB.prepare(
            `INSERT INTO products (name, cat, price, stock, image)
             VALUES (?, ?, ?, ?, ?)`
          ).bind(
            p.name.trim(), p.cat.trim(), Number(p.price),
            Number(p.stock), p.image || ""
          ).run();

          return json({ success: true, id: result.meta.last_row_id }, 201);
        }

        const id = Number(url.pathname.split("/").pop());
        if (!Number.isInteger(id) || id <= 0) {
          return json({ error: "Invalid product ID" }, 400);
        }

        if (request.method === "PUT") {
          const p = await request.json();

          if (!p.name?.trim() || !p.cat?.trim() ||
              !Number.isFinite(Number(p.price)) ||
              Number(p.price) <= 0 ||
              !Number.isInteger(Number(p.stock)) ||
              Number(p.stock) < 0) {
            return json({ error: "Invalid product details" }, 400);
          }

          const result = await env.DB.prepare(
            `UPDATE products
             SET name = ?, cat = ?, price = ?, stock = ?, image = ?
             WHERE id = ?`
          ).bind(
            p.name.trim(), p.cat.trim(), Number(p.price),
            Number(p.stock), p.image || "", id
          ).run();

          return json({ success: true, changes: result.meta.changes });
        }

        if (request.method === "DELETE") {
          const result = await env.DB.prepare(
            "DELETE FROM products WHERE id = ?"
          ).bind(id).run();

          return json({ success: true, changes: result.meta.changes });
        }
      } catch {
        return json({ error: "Database operation failed" }, 500);
      }
    }

    return env.ASSETS.fetch(request);
  }
};
