// generate.js
const fs = require("fs");
const https = require("https");
const { BloomFilter } = require("bloom-filters");

const URLS = [
  "https://big.oisd.nl",
  "https://nsfw.oisd.nl",
  "https://cdn.jsdelivr.net/gh/hagezi/dns-blocklists@latest/adblock/pro.txt"
];

function download(url) {
  return new Promise((resolve) => {
    https.get(url, (res) => {
      let data = "";
      res.on("data", chunk => data += chunk);
      res.on("end", () => resolve(data));
    });
  });
}

function extractDomains(text) {
  const lines = text.split("\n");
  const domains = new Set();

  for (const line of lines) {
    if (line.startsWith("||") && !line.includes("localhost")) {
      const d = line.replace("||", "").split("^")[0].trim();

      // filtro inteligente
      if (
        d &&
        d.length < 80 &&
        !d.includes("*") &&
        !d.includes("/") &&
        !d.includes(" ")
      ) {
        domains.add(d);
      }
    }
  }

  return domains;
}

(async () => {
  let allDomains = new Set();

  for (const url of URLS) {
    console.log("Baixando:", url);
    const data = await download(url);
    const domains = extractDomains(data);

    domains.forEach(d => allDomains.add(d));
  }

  console.log("Total domínios únicos:", allDomains.size);

  // 🔥 configuração ideal
  const errorRate = 0.01;
  const filter = BloomFilter.create(allDomains.size, errorRate);

  for (const d of allDomains) {
    filter.add(d);
  }

  const json = filter.saveAsJSON();

  fs.writeFileSync("bloom.json", JSON.stringify(json));
  console.log("Bloom filter gerado!");
})();
