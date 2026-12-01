const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

function jakartaNow() {
  return new Date(Date.now() + JAKARTA_OFFSET_MS);
}

function jakartaTodayISO() {
  return jakartaNow().toISOString().slice(0, 10);
}

function jakartaDateFromISO(isoString) {
  return new Date(new Date(isoString).getTime() + JAKARTA_OFFSET_MS).toISOString().slice(0, 10);
}

module.exports = { jakartaNow, jakartaTodayISO, jakartaDateFromISO };
