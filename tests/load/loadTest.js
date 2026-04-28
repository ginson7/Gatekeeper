/* eslint-disable no-console */
const baseUrl = process.env.BASE_URL || "http://localhost:3000";
const totalRequests = Number(process.env.REQUESTS || 500);
const concurrency = Number(process.env.CONCURRENCY || 25);

async function login(userId, role) {
  const response = await fetch(`${baseUrl}/gatekeeper/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, role })
  });
  if (!response.ok) {
    throw new Error(`Login failed with status ${response.status}`);
  }
  return response.json();
}

async function run() {
  const { accessToken } = await login("load-user-1", "free");
  let completed = 0;
  let throttled = 0;
  let failed = 0;

  async function worker(workerIndex) {
    while (true) {
      const next = completed + failed + throttled;
      if (next >= totalRequests) {
        return;
      }

      try {
        const response = await fetch(`${baseUrl}/api/public`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "X-Worker": String(workerIndex)
          }
        });
        if (response.status === 429) {
          throttled += 1;
        } else if (!response.ok) {
          failed += 1;
        } else {
          completed += 1;
        }
      } catch (_error) {
        failed += 1;
      }
    }
  }

  const workers = Array.from({ length: concurrency }, (_, idx) => worker(idx + 1));
  await Promise.all(workers);

  console.log("Load test complete:");
  console.log(`  Completed: ${completed}`);
  console.log(`  Throttled (429): ${throttled}`);
  console.log(`  Failed: ${failed}`);
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
