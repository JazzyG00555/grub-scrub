
module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Use GET" });
  }

  const latitude = Number(req.query.lat);
  const longitude = Number(req.query.lon);
  const miles = Number(req.query.miles);

  if (
    !Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
    !Number.isFinite(longitude) || Math.abs(longitude) > 180 ||
    !Number.isFinite(miles) || miles <= 0 || miles > 25
  ) {
    return res.status(400).json({
      error: "Invalid search area"
    });
  }

  const radius = Math.round(miles * 1609.344);

  const query =
    `[out:json][timeout:18];` +
    `nwr["amenity"~"^(restaurant|cafe|fast_food)$"]` +
    `["name"](around:${radius},${latitude},${longitude});` +
    `out center 60;`;

  try {
    const response = await fetch(
      "https://maps.vk.com/osm/tools/overpass/api/interpreter",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          "Accept": "application/json",
          "User-Agent": "GrubScrub/1.0 (+https://grub-scrub-dist.vercel.app)"
        },
        body: new URLSearchParams({ data: query }).toString(),
        signal: AbortSignal.timeout(20000)
      }
    );

    if (response.status === 429) {
      const retryAfter =
        response.headers.get("Retry-After") || "30";

      res.setHeader("Retry-After", retryAfter);
      res.setHeader("Cache-Control", "no-store");

      return res.status(503).json({
        error: "Restaurant search is temporarily busy. Please try again later.",
        retryAfterSeconds: Number(retryAfter) || 30
      });
    }

    if (!response.ok) {
      const details = await response.text();

      console.warn(
        "Restaurant lookup failed:",
        response.status,
        details.slice(0, 300)
      );

      return res.status(502).json({
        error: "Restaurant data provider unavailable",
        upstreamStatus: response.status
      });
    }

    const result = await response.json();

    if (!Array.isArray(result.elements) || result.remark) {
      console.warn("Invalid Overpass result:", result.remark);

      return res.status(502).json({
        error: "Unable to retrieve restaurant data"
      });
    }

    res.setHeader(
      "Cache-Control",
      "s-maxage=600, stale-while-revalidate=3600"
    );

    return res.status(200).json({
      elements: result.elements
    });

  } catch (error) {
    console.warn("Restaurant lookup error:", error.message);

    return res.status(502).json({
      error: "Restaurant data unavailable"
    });
  }
};
