const form = document.getElementById('search-form');
const queryInput = document.getElementById('query');
const statusEl = document.getElementById('status');
const hexBody = document.getElementById('hex-table-body');
const callsignBody = document.getElementById('callsign-table-body');
const anacBody = document.getElementById('anac-table-body');
const hexTotalEl = document.getElementById('hex-total');
const callsignTotalEl = document.getElementById('callsign-total');
const anacTotalEl = document.getElementById('anac-total');
const anacModal = document.getElementById('anac-modal');
const anacModalBody = document.getElementById('anac-modal-body');
const anacModalClose = document.getElementById('anac-modal-close');
const state = {
  allRows: [],
  selectedHex: null,
  selectedCallsign: null,
  anacRows: [],
};

function trackEvent(name, params = {}) {
  if (typeof window?.gtag !== 'function') {
    return;
  }

  window.gtag('event', name, {
    event_category: 'adsb_lookup',
    ...params,
  });
}

function getQueryType(value) {
  const normalized = String(value || '').trim().toUpperCase();
  if (!normalized) {
    return 'vazio';
  }
  return /^[A-F0-9]{6}$/.test(normalized) ? 'hex' : 'callsign';
}

function uniq(values) {
  return [...new Set(values)];
}

function sortAlpha(values) {
  return [...values].sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }));
}

function normalizeRows(rows) {
  const normalized = [];

  rows.forEach((item) => {
    const hex = typeof item?.hex === 'string' ? item.hex.trim().toUpperCase() : '';
    const registration = typeof item?.registration === 'string' ? item.registration.trim().toUpperCase() : '';
    const nmoperador = typeof item?.nmoperador === 'string' ? item.nmoperador.trim().toUpperCase() : '';

    const listFromArray = Array.isArray(item?.callsigns)
      ? item.callsigns
          .filter((value) => typeof value === 'string' && value.trim())
          .map((value) => value.trim().toUpperCase())
      : [];

    const singleCallsign = typeof item?.callsign === 'string' && item.callsign.trim()
      ? [item.callsign.trim().toUpperCase()]
      : [];

    const flightCallsign = typeof item?.flight === 'string' && item.flight.trim()
      ? [item.flight.trim().toUpperCase()]
      : [];

    const allCallsigns = uniq([...listFromArray, ...singleCallsign, ...flightCallsign]);

    if (!allCallsigns.length) {
      normalized.push({ hex, callsign: '', registration, nmoperador });
      return;
    }

    allCallsigns.forEach((callsign) => {
      normalized.push({ hex, callsign, registration, nmoperador });
    });
  });

  return normalized.filter((item) => item.hex || item.callsign);
}

function getFilteredRows() {
  return state.allRows.filter((row) => {
    const hexMatch = state.selectedHex ? row.hex === state.selectedHex : true;
    const callsignMatch = state.selectedCallsign ? row.callsign === state.selectedCallsign : true;
    return hexMatch && callsignMatch;
  });
}

function renderSingleColumnTable(body, values, emptyMessage, selectedValue, dataKey) {
  body.innerHTML = '';

  if (!values.length) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.className = 'empty';
    cell.textContent = emptyMessage;
    row.appendChild(cell);
    body.appendChild(row);
    return;
  }

  values.forEach((value) => {
    const row = document.createElement('tr');
    row.className = 'clickable-row';
    row.dataset[dataKey] = value;
    if (value === selectedValue) {
      row.classList.add('active');
    }
    const cell = document.createElement('td');
    cell.textContent = value;
    row.appendChild(cell);
    body.appendChild(row);
  });
}

function buildHexRows(rows) {
  const byHex = new Map();

  rows.forEach((row) => {
    if (!row.hex) {
      return;
    }

    const current = byHex.get(row.hex);
    if (!current) {
      byHex.set(row.hex, { hex: row.hex, registration: row.registration || '' });
      return;
    }

    if (!current.registration && row.registration) {
      current.registration = row.registration;
    }
  });

  return [...byHex.values()].sort((a, b) => a.hex.localeCompare(b.hex, 'pt-BR', { sensitivity: 'base' }));
}

function renderHexTable(rows, emptyMessage, selectedHex) {
  hexBody.innerHTML = '';

  if (!rows.length) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.className = 'empty';
    cell.colSpan = 2;
    cell.textContent = emptyMessage;
    row.appendChild(cell);
    hexBody.appendChild(row);
    return;
  }

  rows.forEach((item) => {
    const row = document.createElement('tr');
    row.className = 'clickable-row';
    row.dataset.hex = item.hex;
    if (item.hex === selectedHex) {
      row.classList.add('active');
    }

    const hexCell = document.createElement('td');
    hexCell.textContent = item.hex;
    const registrationCell = document.createElement('td');
    registrationCell.textContent = item.registration || '-';
    row.appendChild(hexCell);
    row.appendChild(registrationCell);
    hexBody.appendChild(row);
  });
}

function getAnacLabel(item) {
  if (typeof item === 'string' || typeof item === 'number') {
    return String(item).trim().toUpperCase();
  }

  if (item && typeof item === 'object') {
    const priorityFields = ['nmoperador', 'registration', 'hex', 'cdtipoicao', 'dsmodelo', 'nmfabricante', 'callsign', 'flight', 'icao'];
    for (const field of priorityFields) {
      if (typeof item[field] === 'string' && item[field].trim()) {
        return item[field].trim().toUpperCase();
      }
    }
    return 'REGISTRO ANAC';
  }

  return '';
}

function normalizeAnacRows(rows) {
  return rows
    .map((item) => {
      if (item && typeof item === 'object') {
        return item;
      }
      return { value: item };
    })
    .filter((item) => getAnacLabel(item));
}

function renderAnacTable(rows, emptyMessage = 'Nenhum dado ANAC encontrado.') {
  anacBody.innerHTML = '';
  state.anacRows = rows;

  if (!rows.length) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.className = 'empty';
    cell.textContent = emptyMessage;
    row.appendChild(cell);
    anacBody.appendChild(row);
    anacTotalEl.textContent = '0';
    return;
  }

  rows.forEach((item, index) => {
    const row = document.createElement('tr');
    row.className = 'clickable-row';
    row.dataset.anacIndex = String(index);
    const cell = document.createElement('td');
    cell.textContent = getAnacLabel(item);
    row.appendChild(cell);
    anacBody.appendChild(row);
  });

  anacTotalEl.textContent = String(rows.length);
}

function openAnacModal(item) {
  anacModalBody.innerHTML = '';
  const entries = Object.entries(item || {});

  if (!entries.length) {
    const row = document.createElement('tr');
    const cellKey = document.createElement('td');
    const cellValue = document.createElement('td');
    cellKey.textContent = 'value';
    cellValue.textContent = '-';
    row.appendChild(cellKey);
    row.appendChild(cellValue);
    anacModalBody.appendChild(row);
  } else {
    entries.forEach(([key, value]) => {
      const row = document.createElement('tr');
      const cellKey = document.createElement('td');
      const cellValue = document.createElement('td');
      cellKey.textContent = key;
      if (value === null || value === undefined || value === '') {
        cellValue.textContent = '-';
      } else if (typeof value === 'object') {
        cellValue.textContent = JSON.stringify(value, null, 2);
      } else {
        cellValue.textContent = String(value);
      }
      row.appendChild(cellKey);
      row.appendChild(cellValue);
      anacModalBody.appendChild(row);
    });
  }

  anacModal.classList.remove('hidden');
}

function closeAnacModal() {
  anacModal.classList.add('hidden');
}

async function fetchAnacDetailsByIcao(icao) {
  const normalized = (icao || '').trim().toUpperCase();
  if (!normalized) {
    return null;
  }

  const endpoint = `https://api.oiot.com.br/flight/anac/?icao=${encodeURIComponent(normalized)}`;
  trackEvent('anac_api_request', {
    endpoint: '/flight/anac',
    icao: normalized,
  });

  const response = await fetch(endpoint);
  if (!response.ok) {
    trackEvent('anac_api_error', {
      endpoint: '/flight/anac',
      status: response.status,
      icao: normalized,
    });
    throw new Error(`Falha na API ANAC (${response.status})`);
  }

  const data = await response.json();
  const rows = Array.isArray(data) ? data : [];
  trackEvent('anac_api_success', {
    endpoint: '/flight/anac',
    icao: normalized,
    total: rows.length,
  });
  return rows.length ? rows[0] : null;
}

function updateStatus(filteredCount) {
  const filters = [];
  if (state.selectedHex) {
    filters.push(`HEX=${state.selectedHex}`);
  }
  if (state.selectedCallsign) {
    filters.push(`CALLSIGN=${state.selectedCallsign}`);
  }

  if (filters.length) {
    statusEl.textContent = `${filteredCount} resultado(s) filtrado(s) | ${filters.join(' | ')} (clique novamente para remover).`;
    return;
  }

  statusEl.textContent = `${filteredCount} resultado(s) encontrado(s).`;
}

function renderResults() {
  const filteredRows = getFilteredRows();
  const hexRows = buildHexRows(filteredRows);
  const callsignList = sortAlpha(uniq(
    filteredRows.map((row) => row.callsign).filter(Boolean)
  ));

  renderHexTable(
    hexRows,
    'Nenhum HEX encontrado.',
    state.selectedHex
  );
  renderSingleColumnTable(
    callsignBody,
    callsignList,
    'Nenhum CALLSIGN encontrado.',
    state.selectedCallsign,
    'callsign'
  );
  hexTotalEl.textContent = String(hexRows.length);
  callsignTotalEl.textContent = String(callsignList.length);
  updateStatus(filteredRows.length);
}

function setLoading(isLoading) {
  const button = form.querySelector('button');
  button.disabled = isLoading;
  button.textContent = isLoading ? 'Consultando...' : 'Pesquisar';
}

async function searchByAircraft(rawQuery) {
  if (!rawQuery) {
    statusEl.textContent = 'Digite um HEX ou CALLSIGN para pesquisar.';
    trackEvent('search_attempt', {
      query_type: 'vazio',
      status: 'empty',
    });
    return false;
  }

  const normalizedQuery = rawQuery.toUpperCase();
  const endpoint = `https://api.oiot.com.br/flight/aircraft/?aircraft=${encodeURIComponent(normalizedQuery)}`;
  trackEvent('search_request', {
    query_type: getQueryType(normalizedQuery),
    query_length: normalizedQuery.length,
    endpoint: '/flight/aircraft',
  });

  setLoading(true);
  statusEl.textContent = 'Consultando API aircraft...';

  try {
    const response = await fetch(endpoint);
    if (!response.ok) {
      trackEvent('search_error', {
        endpoint: '/flight/aircraft',
        status: response.status,
        query_type: getQueryType(normalizedQuery),
      });
      throw new Error(`Falha na API aircraft (${response.status})`);
    }

    const data = await response.json();
    const aircraftRows = Array.isArray(data) ? data : [];
    trackEvent('search_success', {
      endpoint: '/flight/aircraft',
      query_type: getQueryType(normalizedQuery),
      results: aircraftRows.length,
      query: normalizedQuery,
    });
    state.allRows = normalizeRows(aircraftRows);
    state.selectedHex = null;
    state.selectedCallsign = null;
    renderResults();
    renderAnacTable(normalizeAnacRows(aircraftRows), 'Nenhum dado ANAC encontrado.');
    return true;
  } catch (error) {
    state.allRows = [];
    state.selectedHex = null;
    state.selectedCallsign = null;
    renderHexTable([], 'Nenhum resultado.', null);
    renderSingleColumnTable(callsignBody, [], 'Nenhum resultado.');
    renderAnacTable([], 'Clique em um HEX ou CALLSIGN para carregar.');
    hexTotalEl.textContent = '0';
    callsignTotalEl.textContent = '0';
    statusEl.textContent = `Erro ao consultar a API: ${error.message}`;
    trackEvent('search_exception', {
      endpoint: '/flight/aircraft',
      query_type: getQueryType(normalizedQuery),
      error_message: error.message,
    });
    return false;
  } finally {
    setLoading(false);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const rawQuery = queryInput.value.trim();
  trackEvent('search_submit', {
    query_type: getQueryType(rawQuery),
    source: 'form_submit',
  });
  await searchByAircraft(rawQuery);
});

hexBody.addEventListener('click', async (event) => {
  const row = event.target.closest('tr[data-hex]');
  if (!row) {
    return;
  }

  const hex = row.dataset.hex || '';
  if (!hex) {
    return;
  }

  trackEvent('result_click', {
    list_type: 'hex',
    value: hex,
  });
  queryInput.value = hex;
  await searchByAircraft(hex);
});

callsignBody.addEventListener('click', async (event) => {
  const row = event.target.closest('tr[data-callsign]');
  if (!row) {
    return;
  }

  const callsign = row.dataset.callsign || '';
  if (!callsign) {
    return;
  }

  trackEvent('result_click', {
    list_type: 'callsign',
    value: callsign,
  });
  queryInput.value = callsign;
  await searchByAircraft(callsign);
});

anacBody.addEventListener('click', async (event) => {
  const row = event.target.closest('tr[data-anac-index]');
  if (!row) {
    return;
  }

  const index = Number(row.dataset.anacIndex);
  if (!Number.isInteger(index) || index < 0 || index >= state.anacRows.length) {
    return;
  }

  const selected = state.anacRows[index];
  const selectedHex = typeof selected?.hex === 'string' ? selected.hex.trim().toUpperCase() : '';
  const fallbackHex = state.allRows.find((item) => item.hex)?.hex || '';
  const hex = selectedHex || fallbackHex;

  if (!hex) {
    trackEvent('anac_modal_open', {
      source: 'table',
      icao: '',
      has_details: false,
      reason: 'missing_hex',
    });
    openAnacModal(selected);
    return;
  }

  try {
    openAnacModal({ status: 'Carregando detalhes ANAC...', icao: hex });
    const details = await fetchAnacDetailsByIcao(hex);
    if (details) {
      trackEvent('anac_modal_open', {
        source: 'table',
        icao: hex,
        has_details: true,
      });
      openAnacModal(details);
      return;
    }
    trackEvent('anac_modal_open', {
      source: 'table',
      icao: hex,
      has_details: false,
    });
    openAnacModal({ erro: 'Sem detalhamento ANAC para este ICAO.', icao: hex });
  } catch (error) {
    trackEvent('anac_modal_open_error', {
      source: 'table',
      icao: hex,
      error_message: error.message,
    });
    openAnacModal({ erro: error.message, icao: hex });
  }
});

anacModalClose.addEventListener('click', () => {
  trackEvent('modal_close', {
    source: 'button',
  });
  closeAnacModal();
});

anacModal.addEventListener('click', (event) => {
  if (event.target === anacModal) {
    trackEvent('modal_close', {
      source: 'backdrop',
    });
    closeAnacModal();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    trackEvent('modal_close', {
      source: 'keyboard',
    });
    closeAnacModal();
  }
});
