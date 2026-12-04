/*
 * Capa de persistencia local (localStorage) para Ecuestriana App.
 * Diseñada como adaptador independiente para facilitar la migración futura
 * a una base de datos en la nube (Supabase, Firebase, Google Sheets, etc.).
 */
(function () {
  const STORAGE_KEY = 'ecuestriana_real_center_v1';

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getDefaultState() {
    const seed = deepClone(window.EcuestrianaSeed);
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      meta: seed.meta,
      skillCatalog: seed.skillCatalog,
      horses: seed.horses,
      students: seed.students,
      schedule: seed.schedule,
      waitlist: seed.waitlist,
      payments: seed.payments,
      attendance: seed.attendance,
      extraSessions: {} // { 'YYYY-MM-DD': [ { id, time, horse, studentName, studentId, type, notes } ] }
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = getDefaultState();
        save(initial);
        return initial;
      }
      const parsed = JSON.parse(raw);
      const defaults = getDefaultState();
      // Merge defensively so new fields always exist
      return {
        ...defaults,
        ...parsed,
        meta: { ...defaults.meta, ...(parsed.meta || {}) },
        skillCatalog: parsed.skillCatalog && parsed.skillCatalog.length ? parsed.skillCatalog : defaults.skillCatalog,
        horses: parsed.horses && parsed.horses.length ? parsed.horses : defaults.horses,
        payments: parsed.payments || {},
        attendance: parsed.attendance || {},
        extraSessions: parsed.extraSessions || {},
        waitlist: parsed.waitlist || defaults.waitlist
      };
    } catch (err) {
      console.warn('No se pudo leer localStorage; cargando datos iniciales.', err);
      return getDefaultState();
    }
  }

  function save(state) {
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Error al guardar en localStorage:', err);
    }
    return state;
  }

  function resetToExcelSeed() {
    const fresh = getDefaultState();
    save(fresh);
    return fresh;
  }

  function exportJsonBlob(state) {
    const payload = JSON.stringify(state, null, 2);
    return new Blob([payload], { type: 'application/json;charset=utf-8' });
  }

  function validateImportedJson(data) {
    if (!data || typeof data !== 'object') {
      throw new Error('El archivo JSON no tiene un formato válido.');
    }
    if (!Array.isArray(data.students) || !Array.isArray(data.schedule)) {
      throw new Error('El respaldo debe contener listas de alumnos y horario.');
    }
    const defaults = getDefaultState();
    return {
      ...defaults,
      ...data,
      meta: { ...defaults.meta, ...(data.meta || {}) },
      skillCatalog: data.skillCatalog && data.skillCatalog.length ? data.skillCatalog : defaults.skillCatalog,
      horses: data.horses && data.horses.length ? data.horses : defaults.horses,
      payments: data.payments || {},
      attendance: data.attendance || {},
      extraSessions: data.extraSessions || {}
    };
  }

  function downloadFile(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 200);
  }

  function toCsvCell(value) {
    const s = value === null || value === undefined ? '' : String(value);
    if (/[",\n\r]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function downloadCsv(headers, rows, filename) {
    const lines = [headers.map(toCsvCell).join(',')];
    for (const row of rows) {
      lines.push(row.map(toCsvCell).join(','));
    }
    // UTF-8 BOM so Excel opens Spanish accents cleanly
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    downloadFile(blob, filename);
  }

  window.EcuestrianaStorage = {
    STORAGE_KEY,
    load,
    save,
    resetToExcelSeed,
    exportJsonBlob,
    validateImportedJson,
    downloadFile,
    downloadCsv
  };
})();
