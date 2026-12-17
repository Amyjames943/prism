const http = require("node:http");
const url = require("node:url");

const fixtures = {
  "/accounts/GBRPYHIL2CI3WHZDTOOQFC6EB4RRJC3D5NZ6GNLUYQESY5FU5EDHNAH": {
    account_id: "GBRPYHIL2CI3WHZDTOOQFC6EB4RRJC3D5NZ6GNLUYQESY5FU5EDHNAH",
    sequence: "123456789",
    subentry_count: 42,
    last_modified_ledger: 1000000,
    thresholds: {
      low_threshold: 1,
      med_threshold: 2,
      high_threshold: 3,
    },
    flags: {
      auth_required: false,
      auth_revocable: false,
      auth_immutable: false,
      auth_clawback_enabled: false,
    },
    balances: [
      {
        balance: "100.0000000",
        asset_type: "native",
      },
    ],
    signers: [],
    home_domain: "example.com",
    sponsor: null,
    num_sponsoring: 0,
    num_sponsored: 0,
  },
  "/ledgers/1000": {
    sequence: 1000,
    hash: "a".repeat(64),
    closed_at: "2024-01-01T00:00:00Z",
    operation_count: 50,
    base_fee_in_stroops: 100,
    successful_transaction_count: 25,
    failed_transaction_count: 0,
    protocol_version: 20,
    max_tx_set_size: 1000,
    tx_set_operation_count: 500,
  },
  "/ledgers/1000/transactions": {
    _embedded: {
      records: [],
    },
  },
};

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200);
    res.end("ok");
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  if (pathname in fixtures) {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(fixtures[pathname]));
    return;
  }

  if (req.method === "POST") {
    let body = "";
    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      let id;
      try {
        id = JSON.parse(body).id;
      } catch {
        id = null;
      }
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          jsonrpc: "2.0",
          id,
          error: { code: -32000, message: "No fixture data" },
        })
      );
    });
    return;
  }

  res.writeHead(404, { "content-type": "application/json" });
  res.end(
    JSON.stringify({
      title: "Resource Missing",
      status: 404,
      detail: "No fixture data",
    })
  );
});

server.listen(8765, "127.0.0.1");
