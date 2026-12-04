/*
 * Ecuestriana · App de Gestión (Real Center)
 * Módulos: Inicio, Horario, Control de asistencia, Alumnos y progreso, Cobranza.
 */
(function () {
  const DAYS = [
    { key: 'lunes', label: 'Lunes', short: 'Lun', jsDay: 1 },
    { key: 'martes', label: 'Martes', short: 'Mar', jsDay: 2 },
    { key: 'miercoles', label: 'Miércoles', short: 'Mié', jsDay: 3 },
    { key: 'jueves', label: 'Jueves', short: 'Jue', jsDay: 4 },
    { key: 'viernes', label: 'Viernes', short: 'Vie', jsDay: 5 },
    { key: 'sabado', label: 'Sábado', short: 'Sáb', jsDay: 6 }
  ];

  const MONTHS_ES = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  const SLOT_TYPES = {
    clase: { label: 'Clase', badge: 'badge-sage' },
    prueba: { label: 'Prueba', badge: 'badge-info' },
    doble: { label: 'Doble', badge: 'badge-warn' },
    soltar: { label: 'Soltar', badge: 'badge-neutral' },
    entrenamiento: { label: 'Entrenamiento', badge: 'badge-info' },
    nota: { label: 'Nota / Pista', badge: 'badge-warn' }
  };

  const SKILL_STATES = {
    por_iniciar: { label: 'Por iniciar', next: 'en_practica', weight: 0 },
    en_practica: { label: 'En práctica', next: 'dominado', weight: 0.5 },
    dominado: { label: 'Dominado', next: 'por_iniciar', weight: 1 }
  };

  const LEVEL_OPTIONS = ['C', '1', '1-E', '1-T', '2', '2-T', '3', '3-T'];
  const TIME_PRESETS = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '15:00', '16:00', '16:30', '17:00', '17:30', '18:00'];

  // ===== Estado de la aplicación =====
  let state = window.EcuestrianaStorage.load();

  function todayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function weekdayKeyFromIso(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const jsDay = dt.getDay();
    const found = DAYS.find((x) => x.jsDay === jsDay);
    return found ? found.key : null;
  }

  const initialToday = todayIso();
  const initialDayKey = weekdayKeyFromIso(initialToday) || 'lunes';

  const ui = {
    view: 'inicio',
    // Horario
    scheduleDay: initialDayKey,
    scheduleMode: window.innerWidth <= 900 ? 'hora' : 'caballo',
    scheduleSearch: '',
    scheduleType: 'todos',
    // Asistencia
    attendanceDate: initialToday,
    attendanceTab: 'diario', // 'diario' | 'mensual'
    attendanceMonth: initialToday.slice(0, 7),
    attendanceShowNonClass: false,
    // Alumnos
    studentSearch: '',
    studentLevel: 'todos',
    studentHorse: 'todos',
    studentSort: 'nombre',
    // Cobranza
    billingMonth: '2026-11', // Mes inicial del Excel REAL CENTER 2026
    billingFilter: 'todos',
    billingDayFilter: 'todos',
    billingSearch: ''
  };

  // ===== Utilidades =====
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalize(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  function formatMoney(amount) {
    const num = Number(amount) || 0;
    return '$' + num.toLocaleString('es-MX', { maximumFractionDigits: 0 });
  }

  function formatMonthLabel(ym) {
    const [y, m] = ym.split('-').map(Number);
    return `${MONTHS_ES[(m || 1) - 1]} ${y}`;
  }

  function shiftMonth(ym, delta) {
    const [y, m] = ym.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
  }

  function shiftDate(iso, deltaDays) {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d + deltaDays);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }

  function formatLongDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    return `${dayNames[dt.getDay()]} ${d} de ${MONTHS_ES[m - 1].toLowerCase()} de ${y}`;
  }

  function calcAge(birthDate) {
    if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
    const [y, m, d] = birthDate.split('-').map(Number);
    const now = new Date();
    let age = now.getFullYear() - y;
    const mDiff = now.getMonth() + 1 - m;
    if (mDiff < 0 || (mDiff === 0 && now.getDate() < d)) age--;
    return age >= 0 && age < 110 ? age : null;
  }

  function formatBirthdayShort(birthDate) {
    if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return '—';
    const [, m, d] = birthDate.split('-').map(Number);
    return `${d} ${MONTHS_ES[m - 1].slice(0, 3)}`;
  }

  function getStudentById(id) {
    return state.students.find((s) => s.id === id) || null;
  }

  function calcStudentProgress(student) {
    const catalog = state.skillCatalog || [];
    if (!catalog.length) return 0;
    let score = 0;
    for (const sk of catalog) {
      const st = (student.skills && student.skills[sk.id]) || 'por_iniciar';
      score += (SKILL_STATES[st] ? SKILL_STATES[st].weight : 0);
    }
    return Math.round((score / catalog.length) * 100);
  }

  function getHorseNames() {
    const set = new Set((state.horses || []).map((h) => h.name));
    state.schedule.forEach((s) => {
      if (s.horse) set.add(s.horse);
    });
    return Array.from(set);
  }

  function getPaymentRecord(month, student) {
    const mMap = (state.payments && state.payments[month]) || {};
    const rec = mMap[student.id];
    if (rec) return rec;
    return {
      status: student.monthlyFee > 0 ? 'pendiente' : 'sin_cuota',
      amountPaid: 0,
      method: '',
      paidDate: '',
      note: ''
    };
  }

  function computeEffectiveBillingStatus(month, student) {
    if (!student.monthlyFee || student.monthlyFee <= 0) return 'sin_cuota';
    const rec = getPaymentRecord(month, student);
    if (rec.status === 'pagado' || (rec.amountPaid >= student.monthlyFee && student.monthlyFee > 0)) {
      return 'pagado';
    }
    if (rec.status === 'parcial' || (rec.amountPaid > 0 && rec.amountPaid < student.monthlyFee)) {
      return 'parcial';
    }
    // Check if overdue relative to today
    const nowIso = todayIso();
    const currentYm = nowIso.slice(0, 7);
    const currentDay = Number(nowIso.slice(8, 10));
    const dueDay = Number(student.billingDay) || 1;
    if (month < currentYm || (month === currentYm && currentDay > dueDay)) {
      return 'vencido';
    }
    return 'pendiente';
  }

  function getSessionsForDate(isoDate, includeNonClass) {
    const dayKey = weekdayKeyFromIso(isoDate);
    const scheduled = dayKey
      ? state.schedule
          .filter((s) => s.day === dayKey)
          .filter((s) => includeNonClass || !['soltar', 'nota'].includes(s.type))
          .map((s) => ({ ...s, isExtra: false }))
      : [];
    const extras = ((state.extraSessions && state.extraSessions[isoDate]) || []).map((e) => ({
      ...e,
      isExtra: true
    }));
    return [...scheduled, ...extras].sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  }

  function getAttendanceRecord(isoDate, sessionId) {
    return (state.attendance && state.attendance[isoDate] && state.attendance[isoDate][sessionId]) || {
      status: 'pendiente',
      note: ''
    };
  }

  function setAttendanceRecord(isoDate, session, status, note) {
    if (!state.attendance[isoDate]) state.attendance[isoDate] = {};
    const prev = state.attendance[isoDate][session.id] || {};
    state.attendance[isoDate][session.id] = {
      status: status !== undefined ? status : (prev.status || 'pendiente'),
      note: note !== undefined ? note : (prev.note || ''),
      studentId: session.studentId || '',
      studentName: session.studentName,
      horse: session.horse,
      time: session.time,
      updatedAt: new Date().toISOString()
    };
    persist();
  }

  function persist() {
    window.EcuestrianaStorage.save(state);
  }

  function showToast(message) {
    const region = document.getElementById('toastRegion');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    region.appendChild(el);
    setTimeout(() => el.remove(), 2900);
  }

  // ===== Dialog helper =====
  const dialog = document.getElementById('appDialog');
  const dialogTitle = document.getElementById('dialogTitle');
  const dialogSubtitle = document.getElementById('dialogSubtitle');
  const dialogBody = document.getElementById('dialogBody');

  function openDialog(title, subtitle, htmlContent) {
    dialogTitle.textContent = title;
    dialogSubtitle.textContent = subtitle || '';
    dialogSubtitle.style.display = subtitle ? 'block' : 'none';
    dialogBody.innerHTML = htmlContent;
    if (!dialog.open) dialog.showModal();
  }

  function closeDialog() {
    if (dialog.open) dialog.close();
  }

  document.getElementById('dialogCloseBtn').addEventListener('click', closeDialog);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) closeDialog();
  });

  // ===== Navegación =====
  const VIEW_META = {
    inicio: { title: 'Inicio', sub: 'Resumen operativo · Real Center', addLabel: 'Nueva clase' },
    horario: { title: 'Horario semanal', sub: 'Distribución por caballo y horario', addLabel: 'Nueva clase' },
    asistencia: { title: 'Control de asistencia', sub: 'Pase de lista diario y seguimiento', addLabel: 'Clase extra' },
    alumnos: { title: 'Alumnos y progreso', sub: 'Expediente, nivel y avances ecuestres', addLabel: 'Nuevo alumno' },
    cobranza: { title: 'Cobranza mensual', sub: 'Cuotas, pagos y recordatorios', addLabel: 'Registrar pago' }
  };

  function setView(viewName) {
    if (!VIEW_META[viewName]) return;
    ui.view = viewName;

    document.querySelectorAll('[data-view]').forEach((btn) => {
      const active = btn.dataset.view === viewName;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    const meta = VIEW_META[viewName];
    document.getElementById('topbarTitle').textContent = meta.title;
    document.getElementById('topbarSub').textContent = meta.sub;
    document.getElementById('quickAddLabel').textContent = meta.addLabel;

    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  document.getElementById('desktopNav').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-view]');
    if (btn) setView(btn.dataset.view);
  });

  document.getElementById('mobileNav').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-view]');
    if (btn) setView(btn.dataset.view);
  });

  document.getElementById('quickAddBtn').addEventListener('click', () => {
    if (ui.view === 'alumnos') openStudentModal(null);
    else if (ui.view === 'asistencia') openExtraSessionModal();
    else if (ui.view === 'cobranza') openQuickPaymentPickerModal();
    else openScheduleModal(null, { day: ui.scheduleDay });
  });

  document.getElementById('openDataModalDesktop').addEventListener('click', openDataModal);
  document.getElementById('openDataModalMobile').addEventListener('click', openDataModal);

  // ===== Render principal =====
  const mainEl = document.getElementById('mainContent');

  function render() {
    switch (ui.view) {
      case 'inicio':
        renderInicio();
        break;
      case 'horario':
        renderHorario();
        break;
      case 'asistencia':
        renderAsistencia();
        break;
      case 'alumnos':
        renderAlumnos();
        break;
      case 'cobranza':
        renderCobranza();
        break;
    }
    const demoBtn = document.getElementById('demoImportNowBtn');
    if (demoBtn) demoBtn.addEventListener('click', openDataModal);
  }

  // =========================================================================
  // 1. INICIO (DASHBOARD)
  // =========================================================================
  function renderInicio() {
    const today = todayIso();
    const todaySessions = getSessionsForDate(today, false);
    const markedCount = todaySessions.filter((s) => getAttendanceRecord(today, s.id).status !== 'pendiente').length;
    const presentCount = todaySessions.filter((s) => getAttendanceRecord(today, s.id).status === 'asistio').length;

    const activeStudents = state.students.filter((s) => s.active !== false);
    const totalWeeklyClasses = activeStudents.reduce((acc, s) => acc + (Number(s.classesPerWeek) || 0), 0);

    // Billing stats for selected billing month
    const bStats = getBillingStats(ui.billingMonth);

    // Birthdays in current calendar month
    const curMonthNum = Number(today.slice(5, 7));
    const birthdays = activeStudents
      .filter((s) => s.birthDate && Number(s.birthDate.slice(5, 7)) === curMonthNum)
      .sort((a, b) => Number(a.birthDate.slice(8, 10)) - Number(b.birthDate.slice(8, 10)));

    // Pending/overdue students for current billing month
    const pendingBilling = activeStudents
      .filter((s) => {
        const st = computeEffectiveBillingStatus(ui.billingMonth, s);
        return st === 'vencido' || st === 'pendiente' || st === 'parcial';
      })
      .sort((a, b) => (a.billingDay || 1) - (b.billingDay || 1))
      .slice(0, 6);

    // Render principal
    const demoBannerHtml = state.meta && state.meta.isDemo
      ? `<div class="card" style="margin-bottom:16px;padding:12px 16px;background:var(--warn-bg);border-color:#e6cfa5;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div style="font-size:13px;color:var(--ink-strong);">
            <strong>Modo demostración (datos ficticios):</strong> los datos reales no se publican en internet. Puedes cargar tu archivo <strong>REAL CENTER 2026.xlsx</strong> localmente en tu navegador.
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="demoImportNowBtn">Importar Excel (.xlsx)</button>
        </div>`
      : '';

    mainEl.innerHTML = `
      ${demoBannerHtml}
      <div class="section-head">
        <div>
          <h1>Buen día, Ecuestriana</h1>
          <p>${esc(formatLongDate(today))} · ${esc(state.meta.schoolName || 'Real Center')}</p>
        </div>
        <div class="pill-row">
          <button type="button" class="btn btn-secondary btn-sm" data-goto="asistencia">Ir a pase de lista</button>
          <button type="button" class="btn btn-secondary btn-sm" data-goto="cobranza">Cobranza (${esc(formatMonthLabel(ui.billingMonth))})</button>
        </div>
      </div>

      <section class="kpi-grid" aria-label="Indicadores clave">
        <button type="button" class="kpi-card" data-goto="asistencia">
          <span class="kpi-label">Clases hoy</span>
          <span class="kpi-value">${todaySessions.length}</span>
          <span class="kpi-meta">${markedCount} registradas · ${presentCount} asistieron</span>
        </button>

        <button type="button" class="kpi-card" data-goto="alumnos">
          <span class="kpi-label">Alumnos activos</span>
          <span class="kpi-value">${activeStudents.length}</span>
          <span class="kpi-meta">${totalWeeklyClasses} clases semanales contratadas</span>
        </button>

        <button type="button" class="kpi-card kpi-accent-ok" data-goto="cobranza">
          <span class="kpi-label">Cobrado (${esc(MONTHS_ES[Number(ui.billingMonth.slice(5, 7)) - 1].slice(0, 3))})</span>
          <span class="kpi-value">${formatMoney(bStats.collected)}</span>
          <span class="kpi-meta">${bStats.percent}% de ${formatMoney(bStats.expected)} esperado</span>
        </button>

        <button type="button" class="kpi-card ${bStats.pending > 0 ? 'kpi-accent-warn' : ''}" data-goto="cobranza">
          <span class="kpi-label">Por cobrar</span>
          <span class="kpi-value">${formatMoney(bStats.pending)}</span>
          <span class="kpi-meta">${bStats.pendingCount} alumno${bStats.pendingCount === 1 ? '' : 's'} pendiente${bStats.pendingCount === 1 ? '' : 's'}</span>
        </button>
      </section>

      <div class="dashboard-grid">
        <section class="card">
          <div class="card-header">
            <h3>Clases de hoy</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-goto="horario">Ver horario completo →</button>
          </div>
          ${todaySessions.length === 0 ? `
            <div class="empty-state">
              <p>No hay clases programadas para hoy (${esc(formatLongDate(today))}).</p>
              <div style="margin-top:12px;">
                <button type="button" class="btn btn-secondary btn-sm" data-goto="horario">Consultar horario semanal</button>
              </div>
            </div>
          ` : `
            <ul class="compact-list">
              ${todaySessions.map((s) => {
                const att = getAttendanceRecord(today, s.id);
                const tInfo = SLOT_TYPES[s.type] || SLOT_TYPES.clase;
                return `
                  <li>
                    <div style="display:flex;align-items:center;gap:12px;min-width:0;">
                      <span class="time-pill">${esc(s.time)}</span>
                      <div style="min-width:0;">
                        <div style="font-weight:600;color:var(--ink-strong);">${esc(s.studentName)}</div>
                        <div style="font-size:12px;color:var(--muted);">Caballo: ${esc(s.horse)} · <span class="badge ${tInfo.badge}">${esc(tInfo.label)}</span></div>
                      </div>
                    </div>
                    <div style="display:flex;gap:5px;flex-shrink:0;">
                      <button type="button" class="att-btn ${att.status === 'asistio' ? 'is-present' : ''}" data-quick-att="${esc(s.id)}" data-status="asistio" title="Asistió">✓</button>
                      <button type="button" class="att-btn ${att.status === 'falta' ? 'is-absent' : ''}" data-quick-att="${esc(s.id)}" data-status="falta" title="Falta">✕</button>
                    </div>
                  </li>
                `;
              }).join('')}
            </ul>
          `}
        </section>

        <div class="stack-col">
          <section class="card">
            <div class="card-header">
              <h3>Pendientes de cobro (${esc(MONTHS_ES[Number(ui.billingMonth.slice(5, 7)) - 1])})</h3>
              <button type="button" class="btn btn-ghost btn-sm" data-goto="cobranza">Ver todos →</button>
            </div>
            ${pendingBilling.length === 0 ? `
              <div class="empty-state">¡Todo cobrado en ${esc(formatMonthLabel(ui.billingMonth))}!</div>
            ` : `
              <ul class="compact-list">
                ${pendingBilling.map((stu) => {
                  const rec = getPaymentRecord(ui.billingMonth, stu);
                  const balance = Math.max(0, stu.monthlyFee - (rec.amountPaid || 0));
                  return `
                    <li>
                      <div style="min-width:0;">
                        <div style="font-weight:600;color:var(--ink-strong);">${esc(stu.name)}</div>
                        <div style="font-size:12px;color:var(--muted);">Día de corte: ${stu.billingDay || 1} · Saldo: <strong class="tabular">${formatMoney(balance)}</strong></div>
                      </div>
                      <button type="button" class="btn btn-secondary btn-sm" data-open-pay="${esc(stu.id)}">Cobrar</button>
                    </li>
                  `;
                }).join('')}
              </ul>
            `}
          </section>

          <section class="card">
            <div class="card-header">
              <h3>Cumpleaños de ${esc(MONTHS_ES[curMonthNum - 1])}</h3>
              <span class="badge badge-neutral">${birthdays.length}</span>
            </div>
            ${birthdays.length === 0 ? `
              <div class="empty-state" style="padding:20px;">Sin cumpleaños registrados este mes.</div>
            ` : `
              <ul class="compact-list">
                ${birthdays.map((stu) => {
                  const age = calcAge(stu.birthDate);
                  return `
                    <li>
                      <div>
                        <div style="font-weight:600;">${esc(stu.name)}</div>
                        <div style="font-size:12px;color:var(--muted);">Nivel ${esc(stu.level || '—')} · ${esc(stu.horses || 'Sin caballo')}</div>
                      </div>
                      <span class="badge badge-sage tabular">${esc(formatBirthdayShort(stu.birthDate))}${age !== null ? ` (${age} años)` : ''}</span>
                    </li>
                  `;
                }).join('')}
              </ul>
            `}
          </section>
        </div>
      </div>
    `;

    mainEl.querySelectorAll('[data-goto]').forEach((el) => {
      el.addEventListener('click', () => setView(el.dataset.goto));
    });

    mainEl.querySelectorAll('[data-quick-att]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.quickAtt;
        const targetStatus = btn.dataset.status;
        const session = todaySessions.find((s) => s.id === sid);
        if (!session) return;
        const cur = getAttendanceRecord(today, sid).status;
        setAttendanceRecord(today, session, cur === targetStatus ? 'pendiente' : targetStatus);
        renderInicio();
        showToast('Asistencia actualizada');
      });
    });

    mainEl.querySelectorAll('[data-open-pay]').forEach((btn) => {
      btn.addEventListener('click', () => openPaymentModal(btn.dataset.openPay));
    });
  }

  // =========================================================================
  // 2. HORARIO SEMANAL
  // =========================================================================
  function renderHorario() {
    const dayObj = DAYS.find((d) => d.key === ui.scheduleDay) || DAYS[0];
    const query = normalize(ui.scheduleSearch);

    const daySlotsAll = state.schedule.filter((s) => s.day === ui.scheduleDay);
    const filteredSlots = daySlotsAll.filter((s) => {
      if (ui.scheduleType !== 'todos' && s.type !== ui.scheduleType) return false;
      if (query) {
        const hay = normalize(`${s.studentName} ${s.horse} ${s.notes || ''}`);
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    // Collect times present on this day (plus standard times so matrix stays clean)
    const timeSet = new Set(filteredSlots.map((s) => s.time));
    if (timeSet.size === 0) {
      ['09:00', '10:00', '11:00', '16:00', '17:00'].forEach((t) => timeSet.add(t));
    }
    const sortedTimes = Array.from(timeSet).sort();

    // Horses for matrix
    const baseHorses = ['Jack', 'Champaña', 'Nick', 'Turco', 'Sansón', 'Togo', 'Tony', 'Cardio'];
    const extraHorses = new Set(filteredSlots.map((s) => s.horse).filter((h) => h && !baseHorses.includes(h)));
    const matrixHorses = [...baseHorses, ...Array.from(extraHorses)];

    const dayCounts = {};
    DAYS.forEach((d) => {
      dayCounts[d.key] = state.schedule.filter((s) => s.day === d.key && !['soltar', 'nota'].includes(s.type)).length;
    });

    // Render principal
    const demoBannerHtml = state.meta && state.meta.isDemo
      ? `<div class="card" style="margin-bottom:16px;padding:12px 16px;background:var(--warn-bg);border-color:#e6cfa5;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div style="font-size:13px;color:var(--ink-strong);">
            <strong>Modo demostración (datos ficticios):</strong> los datos reales no se publican en internet. Puedes cargar tu archivo <strong>REAL CENTER 2026.xlsx</strong> localmente en tu navegador.
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="demoImportNowBtn">Importar Excel (.xlsx)</button>
        </div>`
      : '';

    mainEl.innerHTML = `
      ${demoBannerHtml}
      <div class="section-head">
        <div>
          <h1>Horario · ${esc(dayObj.label)}</h1>
          <p>${dayCounts[ui.scheduleDay]} clases programadas · Toca una clase para editar o una celda vacía para agregar</p>
        </div>
        <div class="segmented" role="group" aria-label="Vista del horario">
          <button type="button" class="${ui.scheduleMode === 'caballo' ? 'is-active' : ''}" data-sch-mode="caballo">Por caballo</button>
          <button type="button" class="${ui.scheduleMode === 'hora' ? 'is-active' : ''}" data-sch-mode="hora">Por hora</button>
        </div>
      </div>

      <div class="toolbar">
        <div class="pill-row" role="tablist" aria-label="Días de la semana">
          ${DAYS.map((d) => `
            <button type="button" class="pill ${ui.scheduleDay === d.key ? 'is-active' : ''}" data-sch-day="${d.key}">
              ${esc(d.short)} <span style="opacity:.75;font-size:11.5px;">(${dayCounts[d.key]})</span>
            </button>
          `).join('')}
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;flex:1;justify-content:flex-end;">
          <div class="search-box">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="search" id="schSearchInput" placeholder="Buscar alumno o caballo..." value="${esc(ui.scheduleSearch)}">
          </div>
          <select class="filter-select" id="schTypeSelect" aria-label="Filtrar tipo de bloque">
            <option value="todos" ${ui.scheduleType === 'todos' ? 'selected' : ''}>Todos los bloques</option>
            <option value="clase" ${ui.scheduleType === 'clase' ? 'selected' : ''}>Solo clases</option>
            <option value="prueba" ${ui.scheduleType === 'prueba' ? 'selected' : ''}>Pruebas</option>
            <option value="doble" ${ui.scheduleType === 'doble' ? 'selected' : ''}>Clases dobles</option>
            <option value="soltar" ${ui.scheduleType === 'soltar' ? 'selected' : ''}>Soltar / descanso</option>
            <option value="entrenamiento" ${ui.scheduleType === 'entrenamiento' ? 'selected' : ''}>Entrenamiento</option>
          </select>
        </div>
      </div>

      ${ui.scheduleMode === 'caballo' ? renderScheduleMatrix(matrixHorses, sortedTimes, filteredSlots) : renderScheduleAgenda(sortedTimes, filteredSlots)}

      <section class="card" style="margin-top:22px;">
        <div class="card-header">
          <h3>Posibles por caballo (nota del Excel)</h3>
          <button type="button" class="btn btn-secondary btn-sm" id="editWaitlistBtn">Editar lista</button>
        </div>
        <div class="card-pad" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;">
          ${(state.waitlist || []).map((w) => `
            <div style="padding:12px 14px;background:var(--surface-soft);border:1px solid var(--line);border-radius:var(--radius-sm);">
              <strong style="display:block;font-size:13px;letter-spacing:.6px;text-transform:uppercase;color:var(--green);margin-bottom:8px;">${esc(w.horse)}</strong>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${w.names.map((n) => `<span class="badge badge-neutral">${esc(n)}</span>`).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </section>
    `;

    // Bind events
    mainEl.querySelectorAll('[data-sch-day]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.scheduleDay = btn.dataset.schDay;
        renderHorario();
      });
    });

    mainEl.querySelectorAll('[data-sch-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.scheduleMode = btn.dataset.schMode;
        renderHorario();
      });
    });

    const searchInput = document.getElementById('schSearchInput');
    searchInput.addEventListener('input', (e) => {
      ui.scheduleSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderHorario();
      const next = document.getElementById('schSearchInput');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });

    document.getElementById('schTypeSelect').addEventListener('change', (e) => {
      ui.scheduleType = e.target.value;
      renderHorario();
    });

    mainEl.querySelectorAll('[data-edit-slot]').forEach((el) => {
      el.addEventListener('click', () => {
        const slot = state.schedule.find((s) => s.id === el.dataset.editSlot);
        if (slot) openScheduleModal(slot);
      });
    });

    mainEl.querySelectorAll('[data-add-cell]').forEach((cell) => {
      cell.addEventListener('click', () => {
        openScheduleModal(null, {
          day: ui.scheduleDay,
          horse: cell.dataset.horse,
          time: cell.dataset.time
        });
      });
    });

    const wlBtn = document.getElementById('editWaitlistBtn');
    if (wlBtn) wlBtn.addEventListener('click', openWaitlistModal);
  }

  function renderScheduleMatrix(horses, times, slots) {
    return `
      <div class="matrix-wrap">
        <table class="matrix-table">
          <thead>
            <tr>
              <th>Caballo</th>
              ${times.map((t) => `<th>${esc(t)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${horses.map((horse) => {
              const horseSlots = slots.filter((s) => s.horse === horse);
              const classLoad = horseSlots.filter((s) => !['soltar', 'nota'].includes(s.type)).length;
              return `
                <tr>
                  <td class="matrix-horse-cell">
                    ${esc(horse)}
                    <span class="horse-load ${classLoad >= 4 ? 'is-heavy' : ''}">${classLoad} ${classLoad === 1 ? 'clase' : 'clases'}</span>
                  </td>
                  ${times.map((t) => {
                    const cellSlots = horseSlots.filter((s) => s.time === t);
                    if (cellSlots.length === 0) {
                      return `<td class="matrix-cell is-empty" data-add-cell="1" data-horse="${esc(horse)}" data-time="${esc(t)}" title="Agregar clase a ${esc(horse)} a las ${esc(t)}"><span class="matrix-add-hint">+</span></td>`;
                    }
                    return `
                      <td class="matrix-cell">
                        ${cellSlots.map((s) => {
                          const linked = s.studentId ? getStudentById(s.studentId) : null;
                          return `
                            <button type="button" class="slot-chip type-${esc(s.type)}" data-edit-slot="${esc(s.id)}">
                              <strong>${esc(s.studentName)}</strong>
                              ${linked ? `<small>Nivel ${esc(linked.level || '—')}</small>` : (s.type !== 'clase' ? `<small>${esc((SLOT_TYPES[s.type] || {}).label || s.type)}</small>` : '')}
                            </button>
                          `;
                        }).join('')}
                      </td>
                    `;
                  }).join('')}
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderScheduleAgenda(times, slots) {
    if (slots.length === 0) {
      return `
        <div class="card empty-state">
          <p>No hay bloques que coincidan con este filtro.</p>
          <div style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" onclick="document.getElementById('quickAddBtn').click()">+ Agregar clase</button>
          </div>
        </div>
      `;
    }

    return times.map((t) => {
      const group = slots.filter((s) => s.time === t);
      if (!group.length) return '';
      return `
        <div class="agenda-group">
          <div class="agenda-time-head">${esc(t)} hrs · ${group.length} ${group.length === 1 ? 'bloque' : 'bloques'}</div>
          <div class="agenda-grid">
            ${group.map((s) => {
              const linked = s.studentId ? getStudentById(s.studentId) : null;
              const tInfo = SLOT_TYPES[s.type] || SLOT_TYPES.clase;
              return `
                <button type="button" class="agenda-card type-${esc(s.type)}" data-edit-slot="${esc(s.id)}">
                  <div>
                    <h4>${esc(s.studentName)}</h4>
                    <p>Caballo: <strong>${esc(s.horse)}</strong>${linked ? ` · Nivel ${esc(linked.level)}` : ''}</p>
                    ${s.notes ? `<p style="font-size:11.5px;margin-top:4px;">${esc(s.notes)}</p>` : ''}
                  </div>
                  <span class="badge ${tInfo.badge}">${esc(tInfo.label)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }).join('');
  }

  function openScheduleModal(existingSlot, defaults = {}) {
    const isEdit = Boolean(existingSlot);
    const slot = existingSlot || {
      day: defaults.day || ui.scheduleDay,
      time: defaults.time || '16:00',
      horse: defaults.horse || 'Jack',
      studentName: '',
      studentId: '',
      type: 'clase',
      notes: ''
    };

    const horseList = [...new Set([...getHorseNames(), 'Por asignar'])];
    const studentOptions = state.students
      .map((s) => `<option value="${esc(s.name)}"></option>`)
      .join('');

    openDialog(
      isEdit ? 'Editar bloque de horario' : 'Agregar al horario',
      isEdit ? 'Modifica caballo, hora, alumno o elimina el bloque' : 'Se reflejará automáticamente en el pase de lista',
      `
        <form id="scheduleForm">
          <div class="form-grid">
            <div class="form-field">
              <label for="sfDay">Día</label>
              <select id="sfDay" required>
                ${DAYS.map((d) => `<option value="${d.key}" ${slot.day === d.key ? 'selected' : ''}>${esc(d.label)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label for="sfTime">Hora</label>
              <input id="sfTime" list="timePresetList" value="${esc(slot.time)}" placeholder="16:00" required>
              <datalist id="timePresetList">
                ${TIME_PRESETS.map((t) => `<option value="${t}"></option>`).join('')}
              </datalist>
            </div>
            <div class="form-field">
              <label for="sfHorse">Caballo</label>
              <select id="sfHorse" required>
                ${horseList.map((h) => `<option value="${esc(h)}" ${slot.horse === h ? 'selected' : ''}>${esc(h)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label for="sfType">Tipo</label>
              <select id="sfType">
                ${Object.entries(SLOT_TYPES).map(([k, v]) => `<option value="${k}" ${slot.type === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field full">
              <label for="sfStudentName">Alumno o etiqueta (ej. "prueba", "soltar")</label>
              <input id="sfStudentName" list="studentNamesDatalist" value="${esc(slot.studentName)}" placeholder="Nombre del alumno..." required>
              <datalist id="studentNamesDatalist">${studentOptions}</datalist>
            </div>
            <div class="form-field full">
              <label for="sfStudentLink">Vincular con expediente de alumno (opcional)</label>
              <select id="sfStudentLink">
                <option value="">— Sin vínculo / automático —</option>
                ${state.students.map((s) => `<option value="${esc(s.id)}" ${slot.studentId === s.id ? 'selected' : ''}>${esc(s.name)} (Nivel ${esc(s.level || '—')})</option>`).join('')}
              </select>
            </div>
            <div class="form-field full">
              <label for="sfNotes">Notas</label>
              <textarea id="sfNotes" placeholder="Observaciones, clase doble, confirmación pendiente...">${esc(slot.notes || '')}</textarea>
            </div>
          </div>

          <div class="form-actions">
            ${isEdit ? `<button type="button" class="btn btn-danger" id="sfDeleteBtn">Eliminar</button>` : '<span></span>'}
            <div class="form-actions-right">
              <button type="button" class="btn btn-secondary" id="sfCancelBtn">Cancelar</button>
              <button type="submit" class="btn btn-primary">${isEdit ? 'Guardar cambios' : 'Agregar'}</button>
            </div>
          </div>
        </form>
      `
    );

    const nameInp = document.getElementById('sfStudentName');
    const linkSel = document.getElementById('sfStudentLink');
    nameInp.addEventListener('change', () => {
      if (!linkSel.value) {
        const match = state.students.find((s) => normalize(s.name) === normalize(nameInp.value));
        if (match) linkSel.value = match.id;
      }
    });

    document.getElementById('sfCancelBtn').addEventListener('click', closeDialog);

    if (isEdit) {
      document.getElementById('sfDeleteBtn').addEventListener('click', () => {
        state.schedule = state.schedule.filter((s) => s.id !== existingSlot.id);
        persist();
        closeDialog();
        render();
        showToast('Bloque eliminado del horario');
      });
    }

    document.getElementById('scheduleForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const studentName = nameInp.value.trim();
      let studentId = linkSel.value;
      if (!studentId) {
        const exact = state.students.find((s) => normalize(s.name) === normalize(studentName));
        if (exact) studentId = exact.id;
      }

      const updated = {
        id: isEdit ? existingSlot.id : 'sch-' + Date.now(),
        day: document.getElementById('sfDay').value,
        time: document.getElementById('sfTime').value.trim(),
        horse: document.getElementById('sfHorse').value,
        type: document.getElementById('sfType').value,
        studentName,
        studentId,
        notes: document.getElementById('sfNotes').value.trim()
      };

      if (isEdit) {
        const idx = state.schedule.findIndex((s) => s.id === existingSlot.id);
        if (idx >= 0) state.schedule[idx] = updated;
      } else {
        state.schedule.push(updated);
      }

      ui.scheduleDay = updated.day;
      persist();
      closeDialog();
      render();
      showToast(isEdit ? 'Horario actualizado' : 'Clase agregada al horario');
    });
  }

  function openWaitlistModal() {
    const wl = state.waitlist || [];
    openDialog(
      'Posibles por caballo',
      'Edita los nombres separados por coma (importado del cuadro de texto del Excel)',
      `
        <form id="waitlistForm">
          ${wl.map((w, idx) => `
            <div class="form-field" style="margin-bottom:14px;">
              <label for="wl_${idx}">${esc(w.horse)}</label>
              <input id="wl_${idx}" value="${esc(w.names.join(', '))}">
            </div>
          `).join('')}
          <div class="form-actions">
            <span></span>
            <div class="form-actions-right">
              <button type="button" class="btn btn-secondary" id="wlCancel">Cancelar</button>
              <button type="submit" class="btn btn-primary">Guardar lista</button>
            </div>
          </div>
        </form>
      `
    );
    document.getElementById('wlCancel').addEventListener('click', closeDialog);
    document.getElementById('waitlistForm').addEventListener('submit', (e) => {
      e.preventDefault();
      state.waitlist = wl.map((w, idx) => ({
        horse: w.horse,
        names: document.getElementById(`wl_${idx}`).value.split(',').map((x) => x.trim()).filter(Boolean)
      }));
      persist();
      closeDialog();
      renderHorario();
      showToast('Lista de posibles actualizada');
    });
  }

  // =========================================================================
  // 3. CONTROL DE ASISTENCIA
  // =========================================================================
  function renderAsistencia() {
    // Render principal
    const demoBannerHtml = state.meta && state.meta.isDemo
      ? `<div class="card" style="margin-bottom:16px;padding:12px 16px;background:var(--warn-bg);border-color:#e6cfa5;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div style="font-size:13px;color:var(--ink-strong);">
            <strong>Modo demostración (datos ficticios):</strong> los datos reales no se publican en internet. Puedes cargar tu archivo <strong>REAL CENTER 2026.xlsx</strong> localmente en tu navegador.
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="demoImportNowBtn">Importar Excel (.xlsx)</button>
        </div>`
      : '';

    mainEl.innerHTML = `
      ${demoBannerHtml}
      <div class="section-head">
        <div>
          <h1>Control de asistencia</h1>
          <p>Registra quién asistió cada día y revisa el acumulado mensual por alumno</p>
        </div>
        <div class="segmented" role="group">
          <button type="button" class="${ui.attendanceTab === 'diario' ? 'is-active' : ''}" data-att-tab="diario">Pase de lista diario</button>
          <button type="button" class="${ui.attendanceTab === 'mensual' ? 'is-active' : ''}" data-att-tab="mensual">Resumen mensual</button>
        </div>
      </div>

      <div id="attendanceBody"></div>
    `;

    mainEl.querySelectorAll('[data-att-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.attendanceTab = btn.dataset.attTab;
        renderAsistencia();
      });
    });

    if (ui.attendanceTab === 'diario') renderAttendanceDaily();
    else renderAttendanceMonthly();
  }

  function renderAttendanceDaily() {
    const container = document.getElementById('attendanceBody');
    const sessions = getSessionsForDate(ui.attendanceDate, ui.attendanceShowNonClass);

    let cPresent = 0, cAbsent = 0, cExcused = 0, cPending = 0;
    sessions.forEach((s) => {
      const st = getAttendanceRecord(ui.attendanceDate, s.id).status;
      if (st === 'asistio') cPresent++;
      else if (st === 'falta') cAbsent++;
      else if (st === 'reposicion') cExcused++;
      else cPending++;
    });

    container.innerHTML = `
      <div class="toolbar">
        <div class="date-bar">
          <button type="button" class="btn btn-secondary btn-sm" id="attPrevDay" aria-label="Día anterior">←</button>
          <input type="date" id="attDateInput" value="${esc(ui.attendanceDate)}">
          <button type="button" class="btn btn-secondary btn-sm" id="attNextDay" aria-label="Día siguiente">→</button>
          <button type="button" class="btn btn-ghost btn-sm" id="attTodayBtn">Hoy</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--muted);cursor:pointer;">
            <input type="checkbox" id="attShowNonClass" ${ui.attendanceShowNonClass ? 'checked' : ''} style="width:16px;height:16px;">
            Mostrar "soltar" y notas
          </label>
          ${sessions.length ? `<button type="button" class="btn btn-secondary btn-sm" id="attMarkAllPresent">Marcar todos asistieron</button>` : ''}
        </div>
      </div>

      <div class="card card-pad" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
        <div>
          <strong style="font-size:16px;color:var(--ink-strong);">${esc(formatLongDate(ui.attendanceDate))}</strong>
          <div style="font-size:12.5px;color:var(--muted);margin-top:2px;">${sessions.length} clases en la lista</div>
        </div>
        <div class="pill-row">
          <span class="badge badge-ok">Asistió: ${cPresent}</span>
          <span class="badge badge-danger">Falta: ${cAbsent}</span>
          <span class="badge badge-warn">Justificada/Rep.: ${cExcused}</span>
          <span class="badge badge-neutral">Sin marcar: ${cPending}</span>
        </div>
      </div>

      ${sessions.length === 0 ? `
        <div class="card empty-state">
          <p>No hay clases programadas en el horario para este día.</p>
          <div style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" id="attAddExtraInline">+ Agregar clase extra / reposición</button>
          </div>
        </div>
      ` : `
        <div class="attendance-list">
          ${sessions.map((s) => {
            const rec = getAttendanceRecord(ui.attendanceDate, s.id);
            const tInfo = SLOT_TYPES[s.type] || SLOT_TYPES.clase;
            return `
              <div class="attendance-row">
                <div class="attendance-info">
                  <span class="time-pill">${esc(s.time)}</span>
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <strong style="font-size:15px;color:var(--ink-strong);">${esc(s.studentName)}</strong>
                      <span class="badge ${tInfo.badge}">${esc(tInfo.label)}</span>
                      ${s.isExtra ? `<span class="badge badge-info">Extra</span>` : ''}
                    </div>
                    <div style="font-size:12.5px;color:var(--muted);margin-top:2px;">
                      Caballo: <strong>${esc(s.horse)}</strong>
                      ${rec.note ? ` · <em>${esc(rec.note)}</em>` : ''}
                    </div>
                  </div>
                </div>

                <div class="attendance-controls">
                  <button type="button" class="att-btn ${rec.status === 'asistio' ? 'is-present' : ''}" data-set-att="${esc(s.id)}" data-st="asistio">Asistió</button>
                  <button type="button" class="att-btn ${rec.status === 'falta' ? 'is-absent' : ''}" data-set-att="${esc(s.id)}" data-st="falta">Falta</button>
                  <button type="button" class="att-btn ${rec.status === 'reposicion' ? 'is-excused' : ''}" data-set-att="${esc(s.id)}" data-st="reposicion">Just. / Rep.</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-att-note="${esc(s.id)}" title="Agregar nota">Nota</button>
                  ${s.isExtra ? `<button type="button" class="btn btn-ghost btn-sm" data-del-extra="${esc(s.id)}" title="Quitar clase extra" style="color:var(--danger);">✕</button>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;

    document.getElementById('attPrevDay').addEventListener('click', () => {
      ui.attendanceDate = shiftDate(ui.attendanceDate, -1);
      renderAttendanceDaily();
    });
    document.getElementById('attNextDay').addEventListener('click', () => {
      ui.attendanceDate = shiftDate(ui.attendanceDate, 1);
      renderAttendanceDaily();
    });
    document.getElementById('attTodayBtn').addEventListener('click', () => {
      ui.attendanceDate = todayIso();
      renderAttendanceDaily();
    });
    document.getElementById('attDateInput').addEventListener('change', (e) => {
      if (e.target.value) {
        ui.attendanceDate = e.target.value;
        renderAttendanceDaily();
      }
    });
    document.getElementById('attShowNonClass').addEventListener('change', (e) => {
      ui.attendanceShowNonClass = e.target.checked;
      renderAttendanceDaily();
    });

    const markAll = document.getElementById('attMarkAllPresent');
    if (markAll) {
      markAll.addEventListener('click', () => {
        sessions.forEach((s) => {
          const cur = getAttendanceRecord(ui.attendanceDate, s.id).status;
          if (cur === 'pendiente') setAttendanceRecord(ui.attendanceDate, s, 'asistio');
        });
        renderAttendanceDaily();
        showToast('Clases pendientes marcadas como asistidas');
      });
    }

    const addExtraInline = document.getElementById('attAddExtraInline');
    if (addExtraInline) addExtraInline.addEventListener('click', openExtraSessionModal);

    container.querySelectorAll('[data-set-att]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.setAtt;
        const st = btn.dataset.st;
        const session = sessions.find((x) => x.id === sid);
        if (!session) return;
        const cur = getAttendanceRecord(ui.attendanceDate, sid).status;
        setAttendanceRecord(ui.attendanceDate, session, cur === st ? 'pendiente' : st);
        renderAttendanceDaily();
      });
    });

    container.querySelectorAll('[data-att-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.attNote;
        const session = sessions.find((x) => x.id === sid);
        if (!session) return;
        const rec = getAttendanceRecord(ui.attendanceDate, sid);
        openDialog(
          `Nota de asistencia · ${session.studentName}`,
          `${formatLongDate(ui.attendanceDate)} · ${session.time} · ${session.horse}`,
          `
            <form id="attNoteForm">
              <div class="form-field">
                <label for="anText">Observación de la clase</label>
                <textarea id="anText" placeholder="Ej. Cambio de caballo a Togo, avisó con tiempo para reposición...">${esc(rec.note || '')}</textarea>
              </div>
              <div class="form-actions">
                <span></span>
                <div class="form-actions-right">
                  <button type="button" class="btn btn-secondary" id="anCancel">Cancelar</button>
                  <button type="submit" class="btn btn-primary">Guardar nota</button>
                </div>
              </div>
            </form>
          `
        );
        document.getElementById('anCancel').addEventListener('click', closeDialog);
        document.getElementById('attNoteForm').addEventListener('submit', (e) => {
          e.preventDefault();
          setAttendanceRecord(ui.attendanceDate, session, rec.status, document.getElementById('anText').value.trim());
          closeDialog();
          renderAttendanceDaily();
          showToast('Nota guardada');
        });
      });
    });

    container.querySelectorAll('[data-del-extra]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.delExtra;
        state.extraSessions[ui.attendanceDate] = (state.extraSessions[ui.attendanceDate] || []).filter((x) => x.id !== sid);
        if (state.attendance[ui.attendanceDate]) delete state.attendance[ui.attendanceDate][sid];
        persist();
        renderAttendanceDaily();
        showToast('Clase extra eliminada');
      });
    });
  }

  function renderAttendanceMonthly() {
    const container = document.getElementById('attendanceBody');
    const ym = ui.attendanceMonth;

    // Aggregate monthly attendance by studentId (or name fallback)
    const statsByStudent = {};
    state.students.forEach((s) => {
      statsByStudent[s.id] = { asistio: 0, falta: 0, reposicion: 0 };
    });

    Object.entries(state.attendance || {}).forEach(([dateKey, entries]) => {
      if (!dateKey.startsWith(ym)) return;
      Object.values(entries || {}).forEach((rec) => {
        if (!rec || rec.status === 'pendiente') return;
        let sid = rec.studentId;
        if (!sid && rec.studentName) {
          const found = state.students.find((s) => normalize(s.name).includes(normalize(rec.studentName)));
          if (found) sid = found.id;
        }
        if (sid && statsByStudent[sid]) {
          if (rec.status === 'asistio') statsByStudent[sid].asistio++;
          else if (rec.status === 'falta') statsByStudent[sid].falta++;
          else if (rec.status === 'reposicion') statsByStudent[sid].reposicion++;
        }
      });
    });

    const rows = state.students
      .filter((s) => s.active !== false)
      .map((s) => {
        const st = statsByStudent[s.id] || { asistio: 0, falta: 0, reposicion: 0 };
        const expected = (Number(s.classesPerWeek) || 1) * 4;
        return { student: s, ...st, expected };
      });

    container.innerHTML = `
      <div class="toolbar">
        <div class="date-bar">
          <button type="button" class="btn btn-secondary btn-sm" id="amPrev">←</button>
          <strong style="min-width:150px;text-align:center;">${esc(formatMonthLabel(ym))}</strong>
          <button type="button" class="btn btn-secondary btn-sm" id="amNext">→</button>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="exportAttCsvBtn">Exportar CSV</button>
      </div>

      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Alumno</th>
              <th>Clases/sem</th>
              <th>Meta mes</th>
              <th>Asistió</th>
              <th>Faltas</th>
              <th>Just. / Rep.</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((r) => `
              <tr class="is-clickable" data-open-stu="${esc(r.student.id)}">
                <td><strong>${esc(r.student.name)}</strong></td>
                <td class="tabular">${r.student.classesPerWeek || 1}</td>
                <td class="tabular">${r.expected}</td>
                <td class="tabular"><span class="badge ${r.asistio > 0 ? 'badge-ok' : 'badge-neutral'}">${r.asistio}</span></td>
                <td class="tabular"><span class="badge ${r.falta > 0 ? 'badge-danger' : 'badge-neutral'}">${r.falta}</span></td>
                <td class="tabular"><span class="badge ${r.reposicion > 0 ? 'badge-warn' : 'badge-neutral'}">${r.reposicion}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    document.getElementById('amPrev').addEventListener('click', () => {
      ui.attendanceMonth = shiftMonth(ui.attendanceMonth, -1);
      renderAttendanceMonthly();
    });
    document.getElementById('amNext').addEventListener('click', () => {
      ui.attendanceMonth = shiftMonth(ui.attendanceMonth, 1);
      renderAttendanceMonthly();
    });
    document.getElementById('exportAttCsvBtn').addEventListener('click', () => {
      window.EcuestrianaStorage.downloadCsv(
        ['Alumno', 'Clases/Semana', 'Meta Mensual', 'Asistió', 'Faltas', 'Justificadas/Reposición'],
        rows.map((r) => [r.student.name, r.student.classesPerWeek, r.expected, r.asistio, r.falta, r.reposicion]),
        `asistencia-${ym}.csv`
      );
      showToast('CSV de asistencia descargado');
    });
    container.querySelectorAll('[data-open-stu]').forEach((tr) => {
      tr.addEventListener('click', () => openStudentModal(tr.dataset.openStu));
    });
  }

  function openExtraSessionModal() {
    const horseList = [...new Set([...getHorseNames(), 'Por asignar'])];
    openDialog(
      'Agregar clase extra o reposición',
      `Solo para el día ${formatLongDate(ui.attendanceDate)}`,
      `
        <form id="extraSessionForm">
          <div class="form-grid">
            <div class="form-field">
              <label for="esTime">Hora</label>
              <input id="esTime" list="esTimes" value="16:00" required>
              <datalist id="esTimes">${TIME_PRESETS.map((t) => `<option value="${t}"></option>`).join('')}</datalist>
            </div>
            <div class="form-field">
              <label for="esHorse">Caballo</label>
              <select id="esHorse">${horseList.map((h) => `<option value="${esc(h)}">${esc(h)}</option>`).join('')}</select>
            </div>
            <div class="form-field full">
              <label for="esStudent">Alumno</label>
              <select id="esStudent">
                <option value="">— Escribir nombre manual (clase muestra / visitante) —</option>
                ${state.students.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field full">
              <label for="esCustomName">Nombre (si no está en la lista)</label>
              <input id="esCustomName" placeholder="Ej. Clase muestra Ana">
            </div>
            <div class="form-field">
              <label for="esType">Tipo</label>
              <select id="esType">
                <option value="clase">Reposición / Clase extra</option>
                <option value="prueba">Clase prueba</option>
                <option value="doble">Clase doble</option>
              </select>
            </div>
            <div class="form-field">
              <label for="esStatus">Estado inicial</label>
              <select id="esStatus">
                <option value="asistio">Asistió</option>
                <option value="pendiente">Sin marcar</option>
              </select>
            </div>
          </div>
          <div class="form-actions">
            <span></span>
            <div class="form-actions-right">
              <button type="button" class="btn btn-secondary" id="esCancel">Cancelar</button>
              <button type="submit" class="btn btn-primary">Agregar al pase de lista</button>
            </div>
          </div>
        </form>
      `
    );

    document.getElementById('esCancel').addEventListener('click', closeDialog);
    document.getElementById('extraSessionForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const sid = document.getElementById('esStudent').value;
      const stu = sid ? getStudentById(sid) : null;
      const customName = document.getElementById('esCustomName').value.trim();
      const studentName = stu ? stu.name : customName;
      if (!studentName) {
        showToast('Selecciona un alumno o escribe un nombre');
        return;
      }
      const newExtra = {
        id: 'ext-' + Date.now(),
        time: document.getElementById('esTime').value.trim(),
        horse: document.getElementById('esHorse').value,
        studentId: sid,
        studentName,
        type: document.getElementById('esType').value,
        notes: 'Clase extra'
      };
      if (!state.extraSessions[ui.attendanceDate]) state.extraSessions[ui.attendanceDate] = [];
      state.extraSessions[ui.attendanceDate].push(newExtra);
      const initStatus = document.getElementById('esStatus').value;
      if (initStatus !== 'pendiente') {
        setAttendanceRecord(ui.attendanceDate, newExtra, initStatus);
      } else {
        persist();
      }
      closeDialog();
      render();
      showToast('Clase extra agregada');
    });
  }

  // =========================================================================
  // 4. ALUMNOS Y SU PROGRESO
  // =========================================================================
  function renderAlumnos() {
    const query = normalize(ui.studentSearch);
    const levels = Array.from(new Set(state.students.map((s) => s.level).filter(Boolean))).sort();
    const horseChoices = ['Jack', 'Champaña', 'Nick', 'Turco', 'Sansón', 'Togo', 'Spirit', 'Tony', 'Cardio'];

    let list = state.students.filter((s) => {
      if (ui.studentLevel !== 'todos' && (s.level || '') !== ui.studentLevel) return false;
      if (ui.studentHorse !== 'todos' && !normalize(s.horses).includes(normalize(ui.studentHorse))) return false;
      if (query) {
        const hay = normalize(`${s.name} ${s.horses} ${s.level} ${s.notes || ''}`);
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (ui.studentSort === 'nivel') return String(a.level || '').localeCompare(String(b.level || ''));
      if (ui.studentSort === 'dia') return (a.billingDay || 99) - (b.billingDay || 99);
      if (ui.studentSort === 'progreso') return calcStudentProgress(b) - calcStudentProgress(a);
      return a.name.localeCompare(b.name, 'es');
    });

    // Render principal
    const demoBannerHtml = state.meta && state.meta.isDemo
      ? `<div class="card" style="margin-bottom:16px;padding:12px 16px;background:var(--warn-bg);border-color:#e6cfa5;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div style="font-size:13px;color:var(--ink-strong);">
            <strong>Modo demostración (datos ficticios):</strong> los datos reales no se publican en internet. Puedes cargar tu archivo <strong>REAL CENTER 2026.xlsx</strong> localmente en tu navegador.
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="demoImportNowBtn">Importar Excel (.xlsx)</button>
        </div>`
      : '';

    mainEl.innerHTML = `
      ${demoBannerHtml}
      <div class="section-head">
        <div>
          <h1>Alumnos y progreso</h1>
          <p>${list.length} de ${state.students.length} alumnos · Toca cualquier alumno para registrar avances y editar su ficha</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="exportStudentsCsv">Exportar CSV</button>
      </div>

      <div class="toolbar">
        <div class="search-box">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input type="search" id="stuSearchInput" placeholder="Buscar por nombre o caballo..." value="${esc(ui.studentSearch)}">
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <select class="filter-select" id="stuLevelSelect" aria-label="Filtrar por nivel">
            <option value="todos" ${ui.studentLevel === 'todos' ? 'selected' : ''}>Todos los niveles</option>
            ${levels.map((l) => `<option value="${esc(l)}" ${ui.studentLevel === l ? 'selected' : ''}>Nivel ${esc(l)}</option>`).join('')}
          </select>
          <select class="filter-select" id="stuHorseSelect" aria-label="Filtrar por caballo">
            <option value="todos" ${ui.studentHorse === 'todos' ? 'selected' : ''}>Todos los caballos</option>
            ${horseChoices.map((h) => `<option value="${esc(h)}" ${ui.studentHorse === h ? 'selected' : ''}>${esc(h)}</option>`).join('')}
          </select>
          <select class="filter-select" id="stuSortSelect" aria-label="Ordenar alumnos">
            <option value="nombre" ${ui.studentSort === 'nombre' ? 'selected' : ''}>Orden: Nombre</option>
            <option value="nivel" ${ui.studentSort === 'nivel' ? 'selected' : ''}>Orden: Nivel</option>
            <option value="progreso" ${ui.studentSort === 'progreso' ? 'selected' : ''}>Orden: Progreso</option>
            <option value="dia" ${ui.studentSort === 'dia' ? 'selected' : ''}>Orden: Día de pago</option>
          </select>
        </div>
      </div>

      <!-- Tabla Escritorio -->
      <div class="data-table-wrap desktop-table">
        <table class="data-table">
          <thead>
            <tr>
              <th>Alumno</th>
              <th>Nivel</th>
              <th>Clases/sem</th>
              <th>Caballo(s)</th>
              <th>Día pago / Cuota</th>
              <th>Progreso</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${list.length === 0 ? `<tr><td colspan="7" class="empty-state">No se encontraron alumnos.</td></tr>` : list.map((s) => {
              const pct = calcStudentProgress(s);
              const age = calcAge(s.birthDate);
              const notesCount = (s.progressLog || []).length;
              return `
                <tr class="is-clickable" data-open-student="${esc(s.id)}">
                  <td>
                    <strong style="color:var(--ink-strong);">${esc(s.name)}</strong>
                    <div style="font-size:12px;color:var(--muted);">
                      ${age !== null ? `${age} años · Cumple ${esc(formatBirthdayShort(s.birthDate))}` : 'Sin fecha de nac.'}
                      ${notesCount ? ` · ${notesCount} nota${notesCount === 1 ? '' : 's'}` : ''}
                    </div>
                  </td>
                  <td><span class="badge badge-sage">Nivel ${esc(s.level || '—')}</span></td>
                  <td class="tabular">${s.classesPerWeek || 1}</td>
                  <td>${esc(s.horses || '—')}</td>
                  <td class="tabular">
                    <span>Día ${s.billingDay || '—'}</span>
                    <div style="font-size:12px;color:var(--muted);">${s.monthlyFee ? formatMoney(s.monthlyFee) : 'Sin cuota'}</div>
                  </td>
                  <td>
                    <div class="progress-inline">
                      <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
                      <span>${pct}%</span>
                    </div>
                  </td>
                  <td style="text-align:right;">
                    <span style="font-size:12.5px;color:var(--green);font-weight:600;">Ver ficha →</span>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>

      <!-- Tarjetas Móvil -->
      <div class="student-cards-mobile">
        ${list.length === 0 ? `<div class="card empty-state">No se encontraron alumnos.</div>` : list.map((s) => {
          const pct = calcStudentProgress(s);
          const age = calcAge(s.birthDate);
          return `
            <button type="button" class="student-card" style="text-align:left;width:100%;" data-open-student="${esc(s.id)}">
              <div class="student-card-top">
                <div>
                  <strong style="font-size:15.5px;color:var(--ink-strong);">${esc(s.name)}</strong>
                  <div style="font-size:12px;color:var(--muted);margin-top:2px;">
                    ${age !== null ? `${age} años` : 'Sin edad'} · ${s.classesPerWeek || 1} clase${(s.classesPerWeek || 1) === 1 ? '' : 's'}/sem
                  </div>
                </div>
                <span class="badge badge-sage">Nivel ${esc(s.level || '—')}</span>
              </div>
              <div class="student-card-meta">
                <span>Caballo: <strong>${esc(s.horses || '—')}</strong></span>
                <span class="tabular">Día ${s.billingDay || '—'} · ${s.monthlyFee ? formatMoney(s.monthlyFee) : 'Sin cuota'}</span>
              </div>
              <div class="progress-inline">
                <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
                <span>${pct}%</span>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;

    const sInput = document.getElementById('stuSearchInput');
    sInput.addEventListener('input', (e) => {
      ui.studentSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderAlumnos();
      const next = document.getElementById('stuSearchInput');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });

    document.getElementById('stuLevelSelect').addEventListener('change', (e) => {
      ui.studentLevel = e.target.value;
      renderAlumnos();
    });
    document.getElementById('stuHorseSelect').addEventListener('change', (e) => {
      ui.studentHorse = e.target.value;
      renderAlumnos();
    });
    document.getElementById('stuSortSelect').addEventListener('change', (e) => {
      ui.studentSort = e.target.value;
      renderAlumnos();
    });

    document.getElementById('exportStudentsCsv').addEventListener('click', () => {
      window.EcuestrianaStorage.downloadCsv(
        ['#', 'Alumno', 'Fecha Nacimiento', 'Clases/sem', 'Nivel', 'Caballo', 'Día pago', 'Cuota mensual', 'Progreso %', 'Teléfono', 'Notas'],
        state.students.map((s) => [
          s.excelNum || '', s.name, s.birthDate || '', s.classesPerWeek || '',
          s.level || '', s.horses || '', s.billingDay || '', s.monthlyFee || 0,
          calcStudentProgress(s), s.phone || '', s.notes || ''
        ]),
        'ecuestriana-alumnos.csv'
      );
      showToast('CSV de alumnos descargado');
    });

    mainEl.querySelectorAll('[data-open-student]').forEach((el) => {
      el.addEventListener('click', () => openStudentModal(el.dataset.openStudent, 'progreso'));
    });
  }

  function openStudentModal(studentId, activeTab = 'progreso') {
    const isNew = !studentId;
    const student = isNew
      ? {
          id: 'stu-' + Date.now(),
          excelNum: state.students.length + 1,
          name: '',
          birthDate: '',
          phone: '',
          classesPerWeek: 1,
          level: '1',
          horses: '',
          billingDay: 1,
          monthlyFee: 4200,
          active: true,
          notes: '',
          skills: {},
          progressLog: []
        }
      : getStudentById(studentId);

    if (!student) return;

    if (isNew) {
      activeTab = 'datos';
    }

    const pct = calcStudentProgress(student);
    const age = calcAge(student.birthDate);
    const subtitle = isNew
      ? 'Captura los datos del nuevo alumno'
      : `Nivel ${student.level || '—'} · ${student.horses || 'Sin caballo'}${age !== null ? ` · ${age} años` : ''}`;

    const studentSlots = state.schedule.filter(
      (sl) => sl.studentId === student.id || (student.name && normalize(sl.studentName) === normalize(student.name))
    );

    const groupedSkills = {};
    (state.skillCatalog || []).forEach((sk) => {
      if (!groupedSkills[sk.group]) groupedSkills[sk.group] = [];
      groupedSkills[sk.group].push(sk);
    });

    const billStatus = computeEffectiveBillingStatus(ui.billingMonth, student);
    const billRec = getPaymentRecord(ui.billingMonth, student);

    openDialog(
      isNew ? 'Nuevo alumno' : student.name,
      subtitle,
      `
        ${!isNew ? `
          <div class="modal-tabs" role="tablist">
            <button type="button" class="modal-tab ${activeTab === 'progreso' ? 'is-active' : ''}" data-sm-tab="progreso">Progreso (${pct}%)</button>
            <button type="button" class="modal-tab ${activeTab === 'datos' ? 'is-active' : ''}" data-sm-tab="datos">Ficha y datos</button>
            <button type="button" class="modal-tab ${activeTab === 'resumen' ? 'is-active' : ''}" data-sm-tab="resumen">Horario y pagos</button>
          </div>
        ` : ''}

        ${activeTab === 'progreso' && !isNew ? `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap;">
            <div style="flex:1;min-width:180px;">
              <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:5px;">
                <strong>Avance general</strong>
                <span class="tabular">${pct}% dominado</span>
              </div>
              <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <label for="quickLevelSel" style="font-size:12.5px;font-weight:600;">Nivel:</label>
              <select id="quickLevelSel" class="filter-select" style="min-height:36px;">
                ${Array.from(new Set([...LEVEL_OPTIONS, student.level].filter(Boolean))).map((l) => `
                  <option value="${esc(l)}" ${student.level === l ? 'selected' : ''}>${esc(l)}</option>
                `).join('')}
              </select>
            </div>
          </div>

          <p style="font-size:12px;color:var(--muted);margin-bottom:12px;">Toca cualquier habilidad para cambiar su estado: <strong>Por iniciar → En práctica → Dominado</strong>.</p>

          ${Object.entries(groupedSkills).map(([groupName, skills]) => `
            <div class="skill-group">
              <h4>${esc(groupName)}</h4>
              ${skills.map((sk) => {
                const cur = (student.skills && student.skills[sk.id]) || 'por_iniciar';
                const info = SKILL_STATES[cur] || SKILL_STATES.por_iniciar;
                return `
                  <div class="skill-item">
                    <span>${esc(sk.label)}</span>
                    <button type="button" class="skill-cycle-btn" data-skill-id="${esc(sk.id)}" data-state="${esc(cur)}">${esc(info.label)}</button>
                  </div>
                `;
              }).join('')}
            </div>
          `).join('')}

          <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--line);">
            <h4 style="font-size:14px;margin-bottom:10px;">Bitácora de progreso</h4>
            <form id="progressLogForm" style="display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <input type="date" id="plDate" value="${todayIso()}" class="filter-select" style="flex:0 0 150px;">
                <select id="plTag" class="filter-select" style="flex:1;min-width:130px;">
                  <option value="General">Observación general</option>
                  <option value="Postura">Postura y equilibrio</option>
                  <option value="Trote">Trote</option>
                  <option value="Galope">Galope</option>
                  <option value="Salto">Salto / Cavaletti</option>
                  <option value="Cambio de nivel">Cambio de nivel</option>
                </select>
              </div>
              <textarea id="plNote" rows="2" placeholder="Ej. Mejoró muchísimo el trote levantado con Jack, lista para intentar galope corto..." style="padding:9px 11px;border:1px solid var(--line-strong);border-radius:8px;" required></textarea>
              <div>
                <button type="submit" class="btn btn-primary btn-sm">+ Guardar observación</button>
              </div>
            </form>

            <div class="log-list">
              ${(student.progressLog || []).length === 0 ? `<p style="font-size:12.5px;color:var(--muted);">Aún no hay observaciones en la bitácora.</p>` : (student.progressLog || []).map((entry) => `
                <div class="log-entry">
                  <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
                    <small>${esc(entry.date)} · <strong>${esc(entry.tag || 'General')}</strong></small>
                    <button type="button" data-del-log="${esc(entry.id)}" style="font-size:12px;color:var(--muted);" title="Eliminar nota">✕</button>
                  </div>
                  <div>${esc(entry.text)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${activeTab === 'datos' ? `
          <form id="studentDataForm">
            <div class="form-grid">
              <div class="form-field full">
                <label for="stName">Nombre completo</label>
                <input id="stName" value="${esc(student.name)}" placeholder="Nombre y apellidos" required>
              </div>
              <div class="form-field">
                <label for="stBirth">Fecha de nacimiento</label>
                <input type="date" id="stBirth" value="${esc(student.birthDate || '')}">
              </div>
              <div class="form-field">
                <label for="stPhone">WhatsApp / Teléfono (alumno o tutor)</label>
                <input type="tel" id="stPhone" value="${esc(student.phone || '')}" placeholder="Ej. 33 1234 5678">
              </div>
              <div class="form-field">
                <label for="stLevel">Nivel</label>
                <input id="stLevel" list="levelDatalist" value="${esc(student.level || '1')}">
                <datalist id="levelDatalist">${LEVEL_OPTIONS.map((l) => `<option value="${l}"></option>`).join('')}</datalist>
              </div>
              <div class="form-field">
                <label for="stClasses">Clases por semana</label>
                <input type="number" id="stClasses" min="1" max="7" value="${esc(student.classesPerWeek || 1)}">
              </div>
              <div class="form-field full">
                <label for="stHorses">Caballo(s) asignados</label>
                <input id="stHorses" value="${esc(student.horses || '')}" placeholder="Ej. Jack / Champaña">
              </div>
              <div class="form-field">
                <label for="stBillingDay">Día de cobro (1–31)</label>
                <input type="number" id="stBillingDay" min="1" max="31" value="${esc(student.billingDay || 1)}">
              </div>
              <div class="form-field">
                <label for="stFee">Cuota mensual (MXN)</label>
                <input type="number" id="stFee" min="0" step="50" value="${esc(student.monthlyFee || 0)}">
              </div>
              <div class="form-field full">
                <label for="stNotes">Notas generales</label>
                <textarea id="stNotes" placeholder="Alergias, tutor, preferencias de horario...">${esc(student.notes || '')}</textarea>
              </div>
            </div>

            <div class="form-actions">
              ${!isNew ? `<button type="button" class="btn btn-danger" id="stDeleteBtn">Eliminar alumno</button>` : '<span></span>'}
              <div class="form-actions-right">
                <button type="button" class="btn btn-secondary" id="stCancelBtn">Cancelar</button>
                <button type="submit" class="btn btn-primary">${isNew ? 'Crear alumno' : 'Guardar ficha'}</button>
              </div>
            </div>
          </form>
        ` : ''}

        ${activeTab === 'resumen' && !isNew ? `
          <div class="data-box">
            <h4>Horario asignado en la semana</h4>
            ${studentSlots.length === 0 ? `<p style="margin-bottom:0;">No se encontraron clases vinculadas en el horario actual.</p>` : `
              <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;">
                ${studentSlots.map((sl) => {
                  const d = DAYS.find((x) => x.key === sl.day);
                  return `<div style="display:flex;justify-content:space-between;font-size:13.5px;">
                    <span><strong>${esc(d ? d.label : sl.day)}</strong> · ${esc(sl.time)} hrs</span>
                    <span class="badge badge-neutral">${esc(sl.horse)}</span>
                  </div>`;
                }).join('')}
              </div>
            `}
          </div>

          <div class="data-box">
            <h4>Cobranza · ${esc(formatMonthLabel(ui.billingMonth))}</h4>
            <p style="margin-bottom:10px;">
              Cuota mensual: <strong>${formatMoney(student.monthlyFee)}</strong> · Día de corte: <strong>${student.billingDay || 1}</strong><br>
              Estado actual: ${renderBillingBadge(billStatus)}
              ${billRec.amountPaid ? ` · Pagado: <strong>${formatMoney(billRec.amountPaid)}</strong> (${esc(billRec.method || '—')})` : ''}
            </p>
            <button type="button" class="btn btn-primary btn-sm" id="stuOpenPayBtn">Registrar / editar pago</button>
          </div>
        ` : ''}
      `
    );

    // Tab switcher
    dialogBody.querySelectorAll('[data-sm-tab]').forEach((btn) => {
      btn.addEventListener('click', () => openStudentModal(student.id, btn.dataset.smTab));
    });

    // Progress tab listeners
    const qLvl = document.getElementById('quickLevelSel');
    if (qLvl) {
      qLvl.addEventListener('change', (e) => {
        student.level = e.target.value;
        persist();
        render();
        openStudentModal(student.id, 'progreso');
        showToast(`Nivel actualizado a ${student.level}`);
      });
    }

    dialogBody.querySelectorAll('[data-skill-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const skId = btn.dataset.skillId;
        const cur = (student.skills && student.skills[skId]) || 'por_iniciar';
        const next = SKILL_STATES[cur].next;
        if (!student.skills) student.skills = {};
        student.skills[skId] = next;
        persist();
        render();
        openStudentModal(student.id, 'progreso');
      });
    });

    const plForm = document.getElementById('progressLogForm');
    if (plForm) {
      plForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = document.getElementById('plNote').value.trim();
        if (!text) return;
        if (!student.progressLog) student.progressLog = [];
        student.progressLog.unshift({
          id: 'log-' + Date.now(),
          date: document.getElementById('plDate').value || todayIso(),
          tag: document.getElementById('plTag').value,
          text
        });
        persist();
        render();
        openStudentModal(student.id, 'progreso');
        showToast('Observación agregada');
      });
    }

    dialogBody.querySelectorAll('[data-del-log]').forEach((btn) => {
      btn.addEventListener('click', () => {
        student.progressLog = (student.progressLog || []).filter((x) => x.id !== btn.dataset.delLog);
        persist();
        openStudentModal(student.id, 'progreso');
      });
    });

    // Data form listeners
    const stForm = document.getElementById('studentDataForm');
    if (stForm) {
      document.getElementById('stCancelBtn').addEventListener('click', closeDialog);
      if (!isNew) {
        document.getElementById('stDeleteBtn').addEventListener('click', () => {
          if (!confirm(`¿Eliminar a ${student.name} de la lista de alumnos?`)) return;
          state.students = state.students.filter((x) => x.id !== student.id);
          persist();
          closeDialog();
          render();
          showToast('Alumno eliminado');
        });
      }
      stForm.addEventListener('submit', (e) => {
        e.preventDefault();
        student.name = document.getElementById('stName').value.trim();
        student.birthDate = document.getElementById('stBirth').value;
        student.phone = document.getElementById('stPhone').value.trim();
        student.level = document.getElementById('stLevel').value.trim() || '1';
        student.classesPerWeek = Math.max(1, parseInt(document.getElementById('stClasses').value || '1', 10));
        student.horses = document.getElementById('stHorses').value.trim();
        student.billingDay = Math.min(31, Math.max(1, parseInt(document.getElementById('stBillingDay').value || '1', 10)));
        student.monthlyFee = Math.max(0, parseInt(document.getElementById('stFee').value || '0', 10));
        student.notes = document.getElementById('stNotes').value.trim();

        if (isNew) {
          state.students.push(student);
        }
        persist();
        closeDialog();
        render();
        showToast(isNew ? 'Alumno agregado' : 'Ficha guardada');
      });
    }

    const stuPayBtn = document.getElementById('stuOpenPayBtn');
    if (stuPayBtn) {
      stuPayBtn.addEventListener('click', () => openPaymentModal(student.id));
    }
  }

  // =========================================================================
  // 5. COBRANZA
  // =========================================================================
  function getBillingStats(month) {
    let expected = 0;
    let collected = 0;
    let pending = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let overdueCount = 0;

    state.students.filter((s) => s.active !== false).forEach((s) => {
      const fee = Number(s.monthlyFee) || 0;
      if (fee <= 0) return;
      expected += fee;
      const rec = getPaymentRecord(month, s);
      const paid = Math.min(fee, Number(rec.amountPaid) || 0);
      collected += paid;
      const bal = Math.max(0, fee - paid);
      pending += bal;
      const eff = computeEffectiveBillingStatus(month, s);
      if (eff === 'pagado') paidCount++;
      else {
        pendingCount++;
        if (eff === 'vencido') overdueCount++;
      }
    });

    return {
      expected,
      collected,
      pending,
      paidCount,
      pendingCount,
      overdueCount,
      percent: expected > 0 ? Math.round((collected / expected) * 100) : 0
    };
  }

  function renderBillingBadge(status) {
    switch (status) {
      case 'pagado': return `<span class="badge badge-ok">Pagado</span>`;
      case 'parcial': return `<span class="badge badge-info">Parcial</span>`;
      case 'vencido': return `<span class="badge badge-danger">Vencido</span>`;
      case 'pendiente': return `<span class="badge badge-warn">Pendiente</span>`;
      default: return `<span class="badge badge-neutral">Sin cuota</span>`;
    }
  }

  function renderCobranza() {
    const ym = ui.billingMonth;
    const stats = getBillingStats(ym);
    const query = normalize(ui.billingSearch);

    const rows = state.students
      .filter((s) => s.active !== false)
      .map((s) => {
        const rec = getPaymentRecord(ym, s);
        const eff = computeEffectiveBillingStatus(ym, s);
        const balance = Math.max(0, (s.monthlyFee || 0) - (rec.amountPaid || 0));
        return { student: s, rec, eff, balance };
      })
      .filter((item) => {
        if (ui.billingFilter === 'pendientes' && !['pendiente', 'vencido', 'parcial'].includes(item.eff)) return false;
        if (ui.billingFilter === 'vencidos' && item.eff !== 'vencido') return false;
        if (ui.billingFilter === 'pagados' && item.eff !== 'pagado') return false;
        if (ui.billingFilter === 'sin_cuota' && item.eff !== 'sin_cuota') return false;

        const bd = item.student.billingDay || 1;
        if (ui.billingDayFilter === '1' && bd !== 1) return false;
        if (ui.billingDayFilter === '15' && bd !== 15) return false;
        if (ui.billingDayFilter === 'otros' && (bd === 1 || bd === 15)) return false;

        if (query && !normalize(item.student.name).includes(query)) return false;
        return true;
      })
      .sort((a, b) => {
        const order = { vencido: 0, parcial: 1, pendiente: 2, pagado: 3, sin_cuota: 4 };
        if (order[a.eff] !== order[b.eff]) return order[a.eff] - order[b.eff];
        return (a.student.billingDay || 1) - (b.student.billingDay || 1);
      });

    // Render principal
    const demoBannerHtml = state.meta && state.meta.isDemo
      ? `<div class="card" style="margin-bottom:16px;padding:12px 16px;background:var(--warn-bg);border-color:#e6cfa5;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div style="font-size:13px;color:var(--ink-strong);">
            <strong>Modo demostración (datos ficticios):</strong> los datos reales no se publican en internet. Puedes cargar tu archivo <strong>REAL CENTER 2026.xlsx</strong> localmente en tu navegador.
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="demoImportNowBtn">Importar Excel (.xlsx)</button>
        </div>`
      : '';

    mainEl.innerHTML = `
      ${demoBannerHtml}
      <div class="section-head">
        <div>
          <h1>Cobranza · ${esc(formatMonthLabel(ym))}</h1>
          <p>Control de mensualidades por día de corte · Los importes provienen de la hoja ALUMNOS</p>
        </div>
        <div class="date-bar">
          <button type="button" class="btn btn-secondary btn-sm" id="billPrevMonth">←</button>
          <strong style="min-width:136px;text-align:center;">${esc(formatMonthLabel(ym))}</strong>
          <button type="button" class="btn btn-secondary btn-sm" id="billNextMonth">→</button>
          <button type="button" class="btn btn-secondary btn-sm" id="exportBillingCsv">Exportar CSV</button>
        </div>
      </div>

      <section class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-label">Total esperado</span>
          <span class="kpi-value">${formatMoney(stats.expected)}</span>
          <span class="kpi-meta">${stats.paidCount + stats.pendingCount} cuentas activas</span>
        </div>
        <div class="kpi-card kpi-accent-ok">
          <span class="kpi-label">Cobrado</span>
          <span class="kpi-value">${formatMoney(stats.collected)}</span>
          <span class="kpi-meta">${stats.paidCount} pagados (${stats.percent}%)</span>
        </div>
        <div class="kpi-card kpi-accent-warn">
          <span class="kpi-label">Por cobrar</span>
          <span class="kpi-value">${formatMoney(stats.pending)}</span>
          <span class="kpi-meta">${stats.pendingCount} pendientes</span>
        </div>
        <div class="kpi-card ${stats.overdueCount > 0 ? 'kpi-accent-danger' : ''}">
          <span class="kpi-label">Vencidos</span>
          <span class="kpi-value">${stats.overdueCount}</span>
          <span class="kpi-meta">Pasaron de su día de corte</span>
        </div>
      </section>

      <div class="card billing-bar-card">
        <div class="billing-bar-top">
          <strong style="font-size:13.5px;">Avance de cobranza del mes</strong>
          <span class="tabular" style="font-size:13px;color:var(--muted);">${formatMoney(stats.collected)} de ${formatMoney(stats.expected)} (${stats.percent}%)</span>
        </div>
        <div class="progress-bar" style="height:10px;"><div class="progress-fill" style="width:${stats.percent}%"></div></div>
      </div>

      <div class="toolbar">
        <div class="pill-row">
          ${[
            ['todos', 'Todos'],
            ['pendientes', `Pendientes (${stats.pendingCount})`],
            ['vencidos', `Vencidos (${stats.overdueCount})`],
            ['pagados', `Pagados (${stats.paidCount})`],
            ['sin_cuota', 'Sin cuota']
          ].map(([k, lbl]) => `
            <button type="button" class="pill ${ui.billingFilter === k ? 'is-active' : ''}" data-bill-filter="${k}">${esc(lbl)}</button>
          `).join('')}
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;flex:1;justify-content:flex-end;">
          <div class="search-box">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="search" id="billSearchInput" placeholder="Buscar alumno..." value="${esc(ui.billingSearch)}">
          </div>
          <select class="filter-select" id="billDaySelect" aria-label="Filtrar por día de corte">
            <option value="todos" ${ui.billingDayFilter === 'todos' ? 'selected' : ''}>Todos los días de corte</option>
            <option value="1" ${ui.billingDayFilter === '1' ? 'selected' : ''}>Día 1</option>
            <option value="15" ${ui.billingDayFilter === '15' ? 'selected' : ''}>Día 15</option>
            <option value="otros" ${ui.billingDayFilter === 'otros' ? 'selected' : ''}>Otros días</option>
          </select>
        </div>
      </div>

      <!-- Tabla Escritorio -->
      <div class="data-table-wrap desktop-table">
        <table class="data-table">
          <thead>
            <tr>
              <th>Alumno</th>
              <th>Día corte</th>
              <th>Cuota</th>
              <th>Pagado</th>
              <th>Estado</th>
              <th>Método / Fecha</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length === 0 ? `<tr><td colspan="7" class="empty-state">No hay registros en este filtro.</td></tr>` : rows.map(({ student: s, rec, eff, balance }) => `
              <tr>
                <td>
                  <strong style="color:var(--ink-strong);">${esc(s.name)}</strong>
                  <div style="font-size:12px;color:var(--muted);">${s.classesPerWeek || 1} clase${(s.classesPerWeek || 1) === 1 ? '' : 's'}/sem${s.excelBillingCol ? ` · Excel Col ${esc(s.excelBillingCol)}` : ''}</div>
                </td>
                <td class="tabular">Día ${s.billingDay || '—'}</td>
                <td class="tabular"><strong>${s.monthlyFee ? formatMoney(s.monthlyFee) : '—'}</strong></td>
                <td class="tabular">${rec.amountPaid ? formatMoney(rec.amountPaid) : '$0'}</td>
                <td>${renderBillingBadge(eff)}</td>
                <td style="font-size:12.5px;color:var(--muted);">
                  ${rec.method ? esc(rec.method) : '—'}
                  ${rec.paidDate ? `<div>${esc(rec.paidDate)}</div>` : ''}
                </td>
                <td>
                  <div class="billing-actions-cell">
                    <button type="button" class="btn ${eff === 'pagado' ? 'btn-secondary' : 'btn-primary'} btn-sm" data-pay-stu="${esc(s.id)}">
                      ${eff === 'pagado' ? 'Editar' : 'Cobrar'}
                    </button>
                    ${balance > 0 ? `<button type="button" class="btn btn-whatsapp btn-sm" data-wa-stu="${esc(s.id)}" title="Preparar recordatorio de WhatsApp">WhatsApp</button>` : ''}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <!-- Tarjetas Móvil -->
      <div class="student-cards-mobile">
        ${rows.length === 0 ? `<div class="card empty-state">No hay registros en este filtro.</div>` : rows.map(({ student: s, rec, eff, balance }) => `
          <div class="student-card">
            <div class="student-card-top">
              <div>
                <strong style="font-size:15.5px;color:var(--ink-strong);">${esc(s.name)}</strong>
                <div style="font-size:12px;color:var(--muted);margin-top:2px;">Día de corte: ${s.billingDay || '—'} · Cuota: ${s.monthlyFee ? formatMoney(s.monthlyFee) : 'Sin cuota'}</div>
              </div>
              ${renderBillingBadge(eff)}
            </div>
            ${rec.amountPaid || rec.method ? `
              <div style="font-size:12.5px;color:var(--muted);">
                Pagado: <strong class="tabular">${formatMoney(rec.amountPaid)}</strong>${rec.method ? ` · ${esc(rec.method)}` : ''}${rec.paidDate ? ` · ${esc(rec.paidDate)}` : ''}
              </div>
            ` : ''}
            <div style="display:flex;gap:8px;margin-top:2px;">
              <button type="button" class="btn ${eff === 'pagado' ? 'btn-secondary' : 'btn-primary'} btn-sm" style="flex:1;" data-pay-stu="${esc(s.id)}">
                ${eff === 'pagado' ? 'Editar pago' : `Registrar pago (${formatMoney(balance)})`}
              </button>
              ${balance > 0 ? `<button type="button" class="btn btn-whatsapp btn-sm" data-wa-stu="${esc(s.id)}">WhatsApp</button>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `;

    document.getElementById('billPrevMonth').addEventListener('click', () => {
      ui.billingMonth = shiftMonth(ui.billingMonth, -1);
      renderCobranza();
    });
    document.getElementById('billNextMonth').addEventListener('click', () => {
      ui.billingMonth = shiftMonth(ui.billingMonth, 1);
      renderCobranza();
    });

    mainEl.querySelectorAll('[data-bill-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.billingFilter = btn.dataset.billFilter;
        renderCobranza();
      });
    });

    const bSearch = document.getElementById('billSearchInput');
    bSearch.addEventListener('input', (e) => {
      ui.billingSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderCobranza();
      const next = document.getElementById('billSearchInput');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });

    document.getElementById('billDaySelect').addEventListener('change', (e) => {
      ui.billingDayFilter = e.target.value;
      renderCobranza();
    });

    document.getElementById('exportBillingCsv').addEventListener('click', () => {
      window.EcuestrianaStorage.downloadCsv(
        ['Alumno', 'Día corte', 'Cuota', 'Pagado', 'Saldo', 'Estado', 'Método', 'Fecha pago', 'Notas'],
        rows.map(({ student: s, rec, eff, balance }) => [
          s.name, s.billingDay || '', s.monthlyFee || 0, rec.amountPaid || 0,
          balance, eff, rec.method || '', rec.paidDate || '', rec.note || ''
        ]),
        `ecuestriana-cobranza-${ym}.csv`
      );
      showToast('CSV de cobranza descargado');
    });

    mainEl.querySelectorAll('[data-pay-stu]').forEach((btn) => {
      btn.addEventListener('click', () => openPaymentModal(btn.dataset.payStu));
    });

    mainEl.querySelectorAll('[data-wa-stu]').forEach((btn) => {
      btn.addEventListener('click', () => triggerWhatsAppReminder(btn.dataset.waStu));
    });
  }

  function triggerWhatsAppReminder(studentId) {
    const stu = getStudentById(studentId);
    if (!stu) return;
    const rec = getPaymentRecord(ui.billingMonth, stu);
    const balance = Math.max(0, (stu.monthlyFee || 0) - (rec.amountPaid || 0));
    const msg = `Hola ${stu.name.split(' ')[0]}, te saludamos de Ecuestriana. Te recordamos amablemente la mensualidad de ${formatMonthLabel(ui.billingMonth)} por ${formatMoney(balance)} (día de corte: ${stu.billingDay || 1}). ¡Muchas gracias!`;
    const digits = (stu.phone || '').replace(/\D/g, '');

    if (digits.length >= 10) {
      const fullNum = digits.length === 10 ? '52' + digits : digits;
      window.open(`https://wa.me/${fullNum}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    } else {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg).then(() => {
          showToast('Mensaje copiado (agrega teléfono en la ficha del alumno para abrir WhatsApp directo)');
        }).catch(() => {
          window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
        });
      } else {
        window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
      }
    }
  }

  function openQuickPaymentPickerModal() {
    openDialog(
      'Registrar pago',
      `Mes: ${formatMonthLabel(ui.billingMonth)}`,
      `
        <div class="form-field" style="margin-bottom:16px;">
          <label for="qpSelect">Selecciona un alumno</label>
          <select id="qpSelect">
            ${state.students.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${formatMoney(s.monthlyFee)})</option>`).join('')}
          </select>
        </div>
        <div class="form-actions">
          <span></span>
          <div class="form-actions-right">
            <button type="button" class="btn btn-secondary" id="qpCancel">Cancelar</button>
            <button type="button" class="btn btn-primary" id="qpNext">Continuar</button>
          </div>
        </div>
      `
    );
    document.getElementById('qpCancel').addEventListener('click', closeDialog);
    document.getElementById('qpNext').addEventListener('click', () => {
      openPaymentModal(document.getElementById('qpSelect').value);
    });
  }

  function openPaymentModal(studentId) {
    const stu = getStudentById(studentId);
    if (!stu) return;
    const ym = ui.billingMonth;
    const rec = getPaymentRecord(ym, stu);
    const defaultAmount = rec.amountPaid > 0 ? rec.amountPaid : (stu.monthlyFee || 0);

    openDialog(
      `Cobranza · ${stu.name}`,
      `${formatMonthLabel(ym)} · Cuota mensual: ${formatMoney(stu.monthlyFee)} · Día de corte: ${stu.billingDay || 1}`,
      `
        <form id="paymentForm">
          <div class="form-grid">
            <div class="form-field">
              <label for="pfStatus">Estado del pago</label>
              <select id="pfStatus">
                <option value="pagado" ${rec.status === 'pagado' || rec.status === 'pendiente' ? 'selected' : ''}>Pagado completo</option>
                <option value="parcial" ${rec.status === 'parcial' ? 'selected' : ''}>Pago parcial</option>
                <option value="pendiente">Pendiente (sin pago)</option>
              </select>
            </div>
            <div class="form-field">
              <label for="pfAmount">Monto recibido (MXN)</label>
              <input type="number" id="pfAmount" min="0" step="50" value="${defaultAmount}" required>
            </div>
            <div class="form-field">
              <label for="pfMethod">Método de pago</label>
              <select id="pfMethod">
                <option value="Transferencia" ${(rec.method || 'Transferencia') === 'Transferencia' ? 'selected' : ''}>Transferencia</option>
                <option value="Efectivo" ${rec.method === 'Efectivo' ? 'selected' : ''}>Efectivo</option>
                <option value="Tarjeta" ${rec.method === 'Tarjeta' ? 'selected' : ''}>Tarjeta</option>
                <option value="Otro" ${rec.method === 'Otro' ? 'selected' : ''}>Otro</option>
              </select>
            </div>
            <div class="form-field">
              <label for="pfDate">Fecha de pago</label>
              <input type="date" id="pfDate" value="${esc(rec.paidDate || todayIso())}">
            </div>
            <div class="form-field full">
              <label for="pfNote">Referencia / nota</label>
              <input id="pfNote" value="${esc(rec.note || '')}" placeholder="Ej. Comprobante enviado por WhatsApp">
            </div>
          </div>

          <div class="form-actions">
            <span></span>
            <div class="form-actions-right">
              <button type="button" class="btn btn-secondary" id="pfCancel">Cancelar</button>
              <button type="submit" class="btn btn-primary">Guardar pago</button>
            </div>
          </div>
        </form>
      `
    );

    const stSel = document.getElementById('pfStatus');
    const amtInp = document.getElementById('pfAmount');
    stSel.addEventListener('change', () => {
      if (stSel.value === 'pendiente') amtInp.value = 0;
      else if (stSel.value === 'pagado') amtInp.value = stu.monthlyFee || 0;
    });

    document.getElementById('pfCancel').addEventListener('click', closeDialog);
    document.getElementById('paymentForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const status = stSel.value;
      const amountPaid = status === 'pendiente' ? 0 : Math.max(0, parseInt(amtInp.value || '0', 10));
      if (!state.payments[ym]) state.payments[ym] = {};
      state.payments[ym][stu.id] = {
        status: amountPaid === 0 ? 'pendiente' : (stu.monthlyFee > 0 && amountPaid < stu.monthlyFee ? 'parcial' : 'pagado'),
        amountPaid,
        method: amountPaid === 0 ? '' : document.getElementById('pfMethod').value,
        paidDate: amountPaid === 0 ? '' : document.getElementById('pfDate').value,
        note: document.getElementById('pfNote').value.trim()
      };
      persist();
      closeDialog();
      render();
      showToast('Pago actualizado');
    });
  }

  // =========================================================================
  // 6. EXCEL, RESPALDOS Y CONFIGURACIÓN DE DATOS
  // =========================================================================
  function openDataModal() {
    openDialog(
      'Excel y respaldos locales',
      'Los datos se guardan en este navegador. Aquí puedes importar un .xlsx o mover un respaldo entre computadora y teléfono.',
      `
        <div class="data-box">
          <h4>1. Importar archivo Excel (.xlsx)</h4>
          <p>Carga un archivo con el formato de <strong>REAL CENTER 2026.xlsx</strong> (hojas ALUMNOS y HORARIO). Se lee directamente en tu dispositivo sin subirlo a internet.</p>
          <div class="file-drop">
            <input type="file" id="xlsxFileInput" accept=".xlsx" style="font-size:13px;max-width:100%;">
          </div>
          <div id="xlsxPreview" style="margin-top:10px;font-size:13px;"></div>
        </div>

        <div class="data-box">
          <h4>2. Respaldo completo (JSON)</h4>
          <p>Exporta toda la información (incluyendo asistencias, progreso y notas) para guardarla o abrirla en otro dispositivo.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn btn-primary btn-sm" id="exportJsonBtn">Descargar respaldo (.json)</button>
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
              Cargar respaldo (.json)
              <input type="file" id="importJsonInput" accept=".json" hidden>
            </label>
          </div>
        </div>

        <div class="data-box" style="margin-bottom:0;">
          <h4>3. Restaurar datos iniciales del Excel</h4>
          <p>Vuelve a cargar los 40 alumnos y el horario original de <strong>REAL CENTER 2026.xlsx</strong>.</p>
          <button type="button" class="btn btn-danger btn-sm" id="resetSeedBtn">Restaurar datos originales</button>
        </div>
      `
    );

    // XLSX import handler
    document.getElementById('xlsxFileInput').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const preview = document.getElementById('xlsxPreview');
      preview.innerHTML = `<span style="color:var(--muted);">Leyendo archivo ${esc(file.name)}...</span>`;
      try {
        const parsed = await window.EcuestrianaXlsx.parseExcelFile(file);
        preview.innerHTML = `
          <div style="padding:10px 12px;background:var(--ok-bg);color:var(--ok);border-radius:8px;margin-bottom:8px;">
            <strong>Detectado:</strong> ${parsed.students.length} alumnos y ${parsed.schedule.length} bloques de horario en <em>${esc(parsed.fileName)}</em>.
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="confirmXlsxLoad">Reemplazar datos con este Excel</button>
        `;
        document.getElementById('confirmXlsxLoad').addEventListener('click', () => {
          if (parsed.students.length) {
            // Preserve existing skills/progressLog/phones for matching student names
            const prevByName = new Map(state.students.map((s) => [normalize(s.name), s]));
            state.students = parsed.students.map((ns) => {
              const prev = prevByName.get(normalize(ns.name));
              return prev
                ? { ...ns, phone: prev.phone, skills: prev.skills, progressLog: prev.progressLog }
                : ns;
            });
          }
          if (parsed.schedule.length) state.schedule = parsed.schedule;
          if (Object.keys(parsed.payments).length) {
            state.payments[ui.billingMonth] = parsed.payments;
          }
          state.meta.sourceFile = parsed.fileName;
          state.meta.importedAt = todayIso();
          state.meta.isDemo = false;
          persist();
          closeDialog();
          render();
          showToast(`Excel "${parsed.fileName}" importado`);
        });
      } catch (err) {
        preview.innerHTML = `<div style="color:var(--danger);">Error al leer el Excel: ${esc(err.message)}</div>`;
      }
    });

    // Export JSON
    document.getElementById('exportJsonBtn').addEventListener('click', () => {
      const blob = window.EcuestrianaStorage.exportJsonBlob(state);
      window.EcuestrianaStorage.downloadFile(blob, `ecuestriana-respaldo-${todayIso()}.json`);
      showToast('Respaldo JSON descargado');
    });

    // Import JSON
    document.getElementById('importJsonInput').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const validated = window.EcuestrianaStorage.validateImportedJson(JSON.parse(text));
        state = validated;
        if (state.meta) state.meta.isDemo = false;
        persist();
        closeDialog();
        render();
        showToast('Respaldo restaurado correctamente');
      } catch (err) {
        showToast('Error al cargar JSON: ' + err.message);
      }
    });

    // Reset seed
    document.getElementById('resetSeedBtn').addEventListener('click', () => {
      if (!confirm('¿Restaurar los datos originales de REAL CENTER 2026.xlsx? Se perderán los cambios no respaldados.')) return;
      state = window.EcuestrianaStorage.resetToExcelSeed();
      closeDialog();
      render();
      showToast('Datos restaurados desde REAL CENTER 2026.xlsx');
    });
  }

  // ===== Inicialización =====
  setView('inicio');
})();
