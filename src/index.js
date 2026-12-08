
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Check backend connection
    if (url.pathname === "/api/health") {
      return Response.json({
        status: "ok",
        shop: "ZOUL TECH HUB",
        database: "connected"
      });
    }

    // Get all products
    if (url.pathname === "/api/products" && request.method === "GET") {
      try {
        const { results } = await env.DB.prepare(
          "SELECT * FROM products ORDER BY id DESC"
        ).all();

        return Response.json(results);
      } catch (error) {
        return Response.json(
          { error: "Database query failed" },
          { status: 500 }
        );
      }
    }

    // Serve the shop website
    return env.ASSETS.fetch(request);
  }
};
