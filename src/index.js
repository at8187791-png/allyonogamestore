export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/games") {
      if (request.method !== "GET") {
        return new Response("Method not allowed", {
          status: 405
        });
      }

      try {
        const { results } = await env.DB.prepare(
          "SELECT * FROM games ORDER BY id DESC"
        ).all();

        return Response.json(results);
      } catch (error) {
        return Response.json({
          error: "Database error"
        }, { status: 500 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
