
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

  const requestedMeters = Math.round(miles * 1609.344);

  // Search the nearby area first to reduce timeouts.
  // Expand to the selected radius when needed.
  const searchRadii = requestedMeters > 2500
    ? [2500, requestedMeters]
    : [requestedMeters];

  const servers = [
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass-api.de/api/interpreter"
  ];

  let partialResults = null;

  for (const radius of searchRadii) {
    const query =
      `[out:json][timeout:20];` +
      `nwr["amenity"~"^(restaurant|cafe|fast_food)$"]` +
      `["name"](around:${radius},${latitude},${longitude});` +
      `out center 60;`;

    for (const server of servers) {
      try {
        const response = await fetch(server, {
          method: "POST",
          headers: {
            "Content-Type":
              "application/x-www-form-urlencoded"
          },
          body: new URLSearchParams({ data: query }),
          signal: AbortSignal.timeout(18000)
        });

        if (!response.ok) {
          throw new Error(`Overpass ${response.status}`);
        }

        const result = await response.json();

        if (!Array.isArray(result.elements)) {
          throw new Error("Invalid restaurant response");
        }

        if (
          result.elements.length >= 8 ||
          radius === searchRadii[searchRadii.length - 1]
        ) {
          res.setHeader(
            "Cache-Control",
            "s-maxage=600, stale-while-revalidate=3600"
          );

          return res.status(200).json({
            elements: result.elements
          });
        }

        partialResults = result.elements;
        break;

      } catch (error) {
        console.warn(
          "Restaurant lookup failed:",
          server,
          error.message
        );
      }
    }
  }

  if (partialResults !== null) {
    return res.status(200).json({
      elements: partialResults
    });
  }

  return res.status(502).json({
    error: "Restaurant data unavailable"
  });
};
