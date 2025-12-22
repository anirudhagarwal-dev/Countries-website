const FALLBACK_ALL = "https://restcountries.com/v3.1/all";
const BY_ALPHA = "https://restcountries.com/v3.1/alpha/";
const BY_ALPHA_CODES = "https://restcountries.com/v3.1/alpha?codes=";
const PRIMARY_ALL = "https://www.apicountries.com/countries";
const CORS_PROXY = "https://api.allorigins.win/raw?url=";

const detailStatus = document.getElementById("detailStatus");
const detailEl = document.getElementById("countryDetail");

function setDetailStatus(msg, type = "info") {
  if (!detailStatus) return;
  detailStatus.textContent = msg;
  detailStatus.setAttribute("data-type", type);
}

async function fetchJSONWithProxy(url) {
  const proxied = CORS_PROXY + encodeURIComponent(url);
  const res = await fetch(proxied);
  if (!res.ok) throw new Error(`Proxy failed: ${res.status}`);
  const text = await res.text();
  return JSON.parse(text);
}

async function fetchJSON(url) {
  return await fetchJSONWithProxy(url);
}

function normalizeCountry(item) {
  const nameObj = item?.name;
  const name =
    nameObj?.official ?? nameObj?.common ?? item?.name ?? "";
  const flags = item?.flags?.png
    ? { png: item.flags.png, svg: item.flags.svg ?? "" }
    : { png: item?.flagPng ?? item?.flag ?? "", svg: item?.flagSvg ?? "" };
  const cca3 = item?.cca3 ?? item?.alpha3Code ?? item?.code ?? "";
  const capital = Array.isArray(item?.capital)
    ? item.capital[0] ?? ""
    : item?.capital ?? "";
  const borders =
    Array.isArray(item?.borders) ? item.borders : item?.borders ?? [];
  const population = item?.population ?? 0;
  const timezones =
    Array.isArray(item?.timezones) ? item.timezones : item?.timezones ?? [];
  const currenciesObj = item?.currencies ?? {};
  const currencies =
    Array.isArray(currenciesObj)
      ? currenciesObj
      : Object.keys(currenciesObj).map((k) => {
          const c = currenciesObj[k];
          return c?.name ? `${c.name} (${k})` : k;
        });
  const languagesObj = item?.languages ?? {};
  const languages =
    Array.isArray(languagesObj)
      ? languagesObj
      : Object.values(languagesObj);

  return {
    name,
    flags,
    cca3,
    capital,
    borders,
    population,
    timezones,
    currencies,
    languages,
    region: item?.region ?? "",
    subregion: item?.subregion ?? "",
  };
}

async function fetchCountryByCode(code) {
  try {
    const normCode = String(code).trim();
    let data = await fetchJSON(BY_ALPHA_CODES + encodeURIComponent(normCode));
    if (!Array.isArray(data) || !data[0]) {
      data = await fetchJSON(BY_ALPHA + encodeURIComponent(normCode));
    }
    if (!Array.isArray(data) || !data[0]) throw new Error("No country found");
    return normalizeCountry(Array.isArray(data) ? data[0] : data);
  } catch (err) {
    const all = await fetchAllFallback();
    const found = all.find((c) => (c.cca3 || "").toLowerCase() === code.toLowerCase());
    if (!found) throw err;
    return found;
  }
}

async function fetchCountryByName(name) {
  try {
    const data = await fetchJSON(FALLBACK_ALL);
    const normalized = data.map(normalizeCountry);
    const exact = normalized.find((c) => c.name.toLowerCase() === name.toLowerCase());
    return exact ?? normalized.find((c) => c.name.toLowerCase().includes(name.toLowerCase()));
  } catch (err) {
    const all = await fetchAllFallback();
    const exact = all.find((c) => c.name.toLowerCase() === name.toLowerCase());
    return exact ?? all.find((c) => c.name.toLowerCase().includes(name.toLowerCase()));
  }
}

async function fetchAllFallback() {
  try {
    const data = await fetchJSON(PRIMARY_ALL);
    if (Array.isArray(data)) return data.map(normalizeCountry);
  } catch (e) {}
  const data2 = await fetchJSON(FALLBACK_ALL);
  return Array.isArray(data2) ? data2.map(normalizeCountry) : [];
}

function renderDetail(c) {
  const tz = c.timezones && c.timezones.length ? c.timezones.join(", ") : "—";
  const cur = c.currencies && c.currencies.length ? c.currencies.join(", ") : "—";
  const lang = c.languages && c.languages.length ? c.languages.join(", ") : "—";
  const bor = c.borders && c.borders.length ? c.borders.join(", ") : "—";
  detailEl.innerHTML = `
    <div class="detail-layout">
      <div class="flag">
        <img src="${c.flags.png}" alt="Flag of ${c.name}">
      </div>
      <div class="info">
        <h2>${c.name}</h2>
        <p><strong>Capital:</strong> ${c.capital || "—"}</p>
        <p><strong>Region:</strong> ${c.region}${c.subregion ? " • " + c.subregion : ""}</p>
        <p><strong>Population:</strong> ${Number(c.population || 0).toLocaleString()}</p>
        <p><strong>Time Zones:</strong> ${tz}</p>
        <p><strong>Currencies:</strong> ${cur}</p>
        <p><strong>Languages:</strong> ${lang}</p>
        <p><strong>Borders:</strong> ${bor}</p>
      </div>
    </div>
  `;
}

async function initDetail() {
  setDetailStatus("Loading details…", "loading");
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const name = params.get("name");
  try {
    let country;
    if (code) {
      country = await fetchCountryByCode(code);
    } else if (name) {
      country = await fetchCountryByName(name);
    } else {
      throw new Error("No country selected");
    }
    renderDetail(country);
    setDetailStatus("Loaded", "success");
  } catch (err) {
    console.error(err);
    setDetailStatus("Failed to load details. Go back and try again.", "error");
    detailEl.innerHTML = "<p class=\"error\">Unable to show details.</p>";
  }
}

initDetail();