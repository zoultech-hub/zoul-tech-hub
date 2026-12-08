
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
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

   
// CUSTOMER: Create an order request
if (url.pathname === "/api/orders" && request.method === "POST") {
  try {
    const data = await request.json();

    const name = String(data.name || "").trim();
    const phone = String(data.phone || "").trim();
    const address = String(data.address || "").trim();
    const items = data.items;

    if (!name || !phone || !address ||
        !Array.isArray(items) || items.length === 0 ||
        items.length > 50) {
      return json({ error: "Invalid order details" }, 400);
    }

    const orderItems = [];
    let total = 0;

    for (const item of items) {
      const id = Number(item.id);
      const qty = Number(item.qty);

      if (!Number.isInteger(id) || id <= 0 ||
          !Number.isInteger(qty) || qty <= 0) {
        return json({ error: "Invalid product quantity" }, 400);
      }

      const product = await env.DB.prepare(
        "SELECT id, name, price, stock FROM products WHERE id = ?"
      ).bind(id).first();

      if (!product || product.stock < qty) {
        return json({
          error: "Product unavailable or insufficient stock: " + id
        }, 409);
      }

      orderItems.push({
        id: product.id,
        name: product.name,
        price: product.price,
        qty: qty
      });

      total += Number(product.price) * qty;
    }

    const result = await env.DB.prepare(
      `INSERT INTO orders
       (customer_name, customer_phone, delivery_address, items, total, status)
       VALUES (?, ?, ?, ?, ?, 'Pending')`
    ).bind(
      name,
      phone,
      address,
      JSON.stringify(orderItems),
      total
    ).run();

    return json({
      success: true,
      orderId: result.meta.last_row_id,
      total: total,
      message: "Order request saved"
    }, 201);

  } catch (error) {
    return json({ error: "Unable to save order" }, 500);
  }
}

// ADMIN: View orders and update order status
if (url.pathname === "/api/orders" ||
    url.pathname.startsWith("/api/orders/")) {

  if (!env.ADMIN_PIN ||
      request.headers.get("X-Admin-Pin") !== env.ADMIN_PIN) {
    return json({ error: "Unauthorized" }, 401);
  }

  try {
    if (url.pathname === "/api/orders" && request.method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT * FROM orders ORDER BY id DESC"
      ).all();

      return json(results);
    }

    const match = url.pathname.match(/^\/api\/orders\/(\d+)\/status$/);

    if (match && request.method === "PATCH") {
      const id = Number(match[1]);
      const data = await request.json();
      const allowed = ["Pending", "Confirmed", "Delivered", "Cancelled"];

      if (!allowed.includes(data.status)) {
        return json({ error: "Invalid order status" }, 400);
      }

      const result = await env.DB.prepare(
        "UPDATE orders SET status = ? WHERE id = ?"
      ).bind(data.status, id).run();

      if (!result.meta.changes) {
        return json({ error: "Order not found" }, 404);
      }

      return json({ success: true });
    }

    return json({ error: "Invalid orders endpoint" }, 404);

  } catch {
    return json({ error: "Orders database operation failed" }, 500);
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
