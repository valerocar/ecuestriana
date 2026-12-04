/*
 * Lector ligero de archivos Excel (.xlsx) 100% en el navegador (sin librerías externas).
 * Usa la API nativa DecompressionStream('deflate-raw') para leer archivos ZIP/OOXML
 * con la estructura de REAL CENTER 2026.xlsx (hojas ALUMNOS y HORARIO).
 */
(function () {
  const textDecoder = new TextDecoder('utf-8');

  async function inflateRaw(uint8Array) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Tu navegador no soporta descompresión nativa para leer .xlsx.');
    }
    const ds = new DecompressionStream('deflate-raw');
    const resultPromise = new Response(ds.readable).arrayBuffer();
    const writer = ds.writable.getWriter();
    await writer.write(uint8Array);
    await writer.close();
    return new Uint8Array(await resultPromise);
  }

  async function unzipXlsx(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);
    // Find End of Central Directory (0x06054b50)
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocd = i;
        break;
      }
    }
    if (eocd === -1) {
      throw new Error('No parece ser un archivo .xlsx válido.');
    }

    const totalEntries = view.getUint16(eocd + 10, true);
    let offset = view.getUint32(eocd + 16, true);
    const files = {};

    for (let i = 0; i < totalEntries; i++) {
      if (view.getUint32(offset, true) !== 0x02014b50) break;
      const compression = view.getUint16(offset + 10, true);
      const compSize = view.getUint32(offset + 20, true);
      const nameLen = view.getUint16(offset + 28, true);
      const extraLen = view.getUint16(offset + 30, true);
      const commentLen = view.getUint16(offset + 32, true);
      const localOffset = view.getUint32(offset + 42, true);
      const name = textDecoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLen));
      offset += 46 + nameLen + extraLen + commentLen;

      if (!name.endsWith('.xml') && !name.endsWith('.rels')) continue;

      const localNameLen = view.getUint16(localOffset + 26, true);
      const localExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + localNameLen + localExtraLen;
      const slice = bytes.subarray(dataStart, dataStart + compSize);

      let contentBytes;
      if (compression === 0) {
        contentBytes = slice;
      } else if (compression === 8) {
        contentBytes = await inflateRaw(slice);
      } else {
        continue;
      }
      files[name] = textDecoder.decode(contentBytes);
    }
    return files;
  }

  function parseXml(xmlString) {
    return new DOMParser().parseFromString(xmlString, 'application/xml');
  }

  function normalizeText(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  function excelSerialToIso(raw) {
    const str = String(raw || '').trim();
    if (!str) return '';
    if (/^\d{5}$/.test(str)) {
      const n = parseInt(str, 10);
      if (n > 20000 && n < 60000) {
        const ms = Date.UTC(1899, 11, 30) + n * 86400000;
        return new Date(ms).toISOString().slice(0, 10);
      }
    }
    const dmy = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if (dmy) {
      let y = parseInt(dmy[3], 10);
      if (y < 100) y += y > 30 ? 1900 : 2000;
      const m = String(parseInt(dmy[2], 10)).padStart(2, '0');
      const d = String(parseInt(dmy[1], 10)).padStart(2, '0');
      if (parseInt(m, 10) <= 12 && parseInt(d, 10) <= 31) {
        return `${y}-${m}-${d}`;
      }
    }
    return '';
  }

  function readSheetGrid(xmlStr, sharedStrings) {
    const doc = parseXml(xmlStr);
    const grid = {};
    const rows = doc.getElementsByTagName('row');
    let maxRow = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const r = parseInt(row.getAttribute('r') || '0', 10);
      if (r > maxRow) maxRow = r;
      const cells = row.getElementsByTagName('c');
      for (let j = 0; j < cells.length; j++) {
        const c = cells[j];
        const ref = c.getAttribute('r') || '';
        const col = ref.replace(/\d+/g, '');
        const t = c.getAttribute('t') || '';
        const vEl = c.getElementsByTagName('v')[0];
        const isEl = c.getElementsByTagName('is')[0];
        let val = '';
        if (t === 's' && vEl) {
          val = sharedStrings[parseInt(vEl.textContent || '0', 10)] || '';
        } else if (t === 'inlineStr' && isEl) {
          val = isEl.textContent || '';
        } else if (vEl) {
          val = vEl.textContent || '';
        }
        val = val.trim();
        if (val) {
          grid[`${r}:${col}`] = val;
        }
      }
    }
    return { grid, maxRow };
  }

  function formatTime(tRaw) {
    const map = {
      '8': '08:00', '9': '09:00', '10': '10:00', '11': '11:00', '12': '12:00',
      '1': '13:00', '3': '15:00', '4': '16:00', '4:30': '16:30', '5': '17:00', '530': '17:30'
    };
    return map[String(tRaw || '').trim()] || String(tRaw || '').trim();
  }

  function classifySlot(label) {
    const low = normalizeText(label);
    if (low === 'soltar') return 'soltar';
    if (low.includes('prueba')) return 'prueba';
    if (low.includes('doble')) return 'doble';
    if (low.includes('grapas')) return 'nota';
    if (low === 'lisi') return 'entrenamiento';
    return 'clase';
  }

  async function parseExcelFile(file) {
    const buffer = await file.arrayBuffer();
    const files = await unzipXlsx(buffer);

    // Shared strings
    const sharedStrings = [];
    if (files['xl/sharedStrings.xml']) {
      const ssDoc = parseXml(files['xl/sharedStrings.xml']);
      const sis = ssDoc.getElementsByTagName('si');
      for (let i = 0; i < sis.length; i++) {
        const ts = sis[i].getElementsByTagName('t');
        let str = '';
        for (let k = 0; k < ts.length; k++) str += ts[k].textContent || '';
        sharedStrings.push(str);
      }
    }

    // Workbook sheets
    const wbDoc = parseXml(files['xl/workbook.xml']);
    const relDoc = parseXml(files['xl/_rels/workbook.xml.rels']);
    const relMap = {};
    const rels = relDoc.getElementsByTagName('Relationship');
    for (let i = 0; i < rels.length; i++) {
      relMap[rels[i].getAttribute('Id')] = rels[i].getAttribute('Target');
    }

    const sheets = {};
    const sheetEls = wbDoc.getElementsByTagName('sheet');
    for (let i = 0; i < sheetEls.length; i++) {
      const sName = sheetEls[i].getAttribute('name') || '';
      const rId = sheetEls[i].getAttribute('r:id') || sheetEls[i].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      const target = 'xl/' + String(relMap[rId] || '').replace(/^\/+/, '');
      if (files[target]) {
        sheets[sName] = readSheetGrid(files[target], sharedStrings);
      }
    }

    const sheetNames = Object.keys(sheets);
    const alumnosKey = sheetNames.find((n) => normalizeText(n).includes('alumno'));
    const horarioKey = sheetNames.find((n) => normalizeText(n).includes('horario'));

    const parsedStudents = [];
    const parsedPayments = {};

    if (alumnosKey) {
      const { grid, maxRow } = sheets[alumnosKey];
      for (let r = 2; r <= Math.min(maxRow, 200); r++) {
        const num = grid[`${r}:A`] || '';
        const name = grid[`${r}:B`] || '';
        const dobRaw = grid[`${r}:C`] || '';
        const clases = grid[`${r}:D`] || '';
        const nivel = grid[`${r}:E`] || '';
        const caballo = grid[`${r}:F`] || '';
        const dia = grid[`${r}:G`] || '';
        const colH = grid[`${r}:H`] || '';
        const colI = grid[`${r}:I`] || '';
        const colJ = grid[`${r}:J`] || '';

        // Stop at summary totals row where A and B are empty
        if (!num && !name) continue;

        const feeRaw = colI || colH || colJ || '0';
        const fee = /^\d+(\.\d+)?$/.test(feeRaw) ? Math.round(parseFloat(feeRaw)) : 0;
        const colSrc = colI ? 'I' : colH ? 'H' : colJ ? 'J' : '';
        const excelNum = /^\d+$/.test(num) ? parseInt(num, 10) : r - 1;
        const dob = excelSerialToIso(dobRaw);
        const id = `stu-${excelNum}`;

        parsedStudents.push({
          id,
          excelNum,
          name: name || `Alumno #${excelNum} (sin nombre en Excel)`,
          birthDate: dob,
          phone: '',
          classesPerWeek: /^\d+$/.test(clases) ? parseInt(clases, 10) : 1,
          level: nivel || '1',
          horses: caballo,
          billingDay: /^\d+$/.test(dia) ? parseInt(dia, 10) : 1,
          monthlyFee: fee,
          excelBillingCol: colSrc,
          active: true,
          notes: dobRaw && !dob ? `Fecha en Excel: ${dobRaw}` : '',
          skills: {},
          progressLog: []
        });

        if (fee > 0) {
          parsedPayments[id] = {
            status: colSrc === 'H' ? 'pendiente' : 'pagado',
            amountPaid: colSrc === 'H' ? 0 : fee,
            method: colSrc === 'I' ? 'Transferencia' : colSrc === 'J' ? 'Efectivo' : '',
            paidDate: colSrc === 'H' ? '' : new Date().toISOString().slice(0, 10),
            note: colSrc ? `Importado de columna ${colSrc} (${file.name})` : ''
          };
        }
      }
    }

    const parsedSchedule = [];
    if (horarioKey) {
      const { grid } = sheets[horarioKey];
      const blocks = [
        { day: 'lunes', hcol: 'B', trow: 2, hrows: [6,7,8,9,10,11,12,13], tcols: ['C','D','E','F','G'], extra: [4,5] },
        { day: 'martes', hcol: 'J', trow: 2, hrows: [6,7,8,9,10,11,12,13], tcols: ['K','L','M','N','O','P','Q'], extra: [5] },
        { day: 'miercoles', hcol: 'B', trow: 15, hrows: [18,19,20,21,22,23,24,25], tcols: ['D','E','F','G'], extra: [16,17] },
        { day: 'jueves', hcol: 'J', trow: 15, hrows: [18,19,20,21,22,23,24,25], tcols: ['K','L','M','N','O','P','Q'], extra: [26] },
        { day: 'viernes', hcol: 'B', trow: 28, hrows: [31,32,33,34,35,36,37,38], tcols: ['D','E','F','G','H'], extra: [] },
        { day: 'sabado', hcol: 'J', trow: 28, hrows: [31,32,33,34,35,36,37,38], tcols: ['L','M','N','O','P'], extra: [30] }
      ];

      let idx = 1;
      const findStudentId = (label) => {
        const clean = normalizeText(label).replace(/[?]/g, '').trim();
        if (!clean || clean === 'soltar' || clean === 'prueba' || clean === 'lisi') return '';
        const exact = parsedStudents.find((s) => normalizeText(s.name) === clean);
        if (exact) return exact.id;
        const firstWord = clean.split(/[\s/]+/)[0];
        if (firstWord.length < 3) return '';
        const partial = parsedStudents.find((s) => normalizeText(s.name).includes(firstWord));
        return partial ? partial.id : '';
      };

      for (const b of blocks) {
        for (const r of b.hrows) {
          const horse = grid[`${r}:${b.hcol}`];
          if (!horse) continue;
          for (const col of b.tcols) {
            const val = grid[`${r}:${col}`];
            if (!val) continue;
            let timeStr = formatTime(grid[`${b.trow}:${col}`] || '');
            let label = val;
            let note = '';
            if (val.startsWith('8:')) {
              timeStr = '08:00';
              label = val.slice(2).trim();
              note = 'Original en Excel: ' + val;
            } else if (b.day === 'viernes' && col === 'D') {
              timeStr = '09:00';
              note = 'En Excel aparece columna 9/3';
            }
            parsedSchedule.push({
              id: `sch-${idx++}`,
              day: b.day,
              time: timeStr || '16:00',
              horse,
              studentName: label,
              studentId: findStudentId(label),
              type: classifySlot(label),
              notes: note
            });
          }
        }
        for (const r of b.extra) {
          for (const col of b.tcols) {
            const val = grid[`${r}:${col}`];
            if (!val) continue;
            const timeStr = formatTime(grid[`${b.trow}:${col}`] || '') || '17:00';
            parsedSchedule.push({
              id: `sch-${idx++}`,
              day: b.day,
              time: timeStr,
              horse: 'Por asignar',
              studentName: val,
              studentId: findStudentId(val),
              type: classifySlot(val),
              notes: 'Sin caballo asignado en el Excel'
            });
          }
        }
      }
    }

    return {
      fileName: file.name,
      sheetNames,
      students: parsedStudents,
      schedule: parsedSchedule,
      payments: parsedPayments
    };
  }

  window.EcuestrianaXlsx = { parseExcelFile };
})();
