// Datos de demostración (ficticios) para la versión pública en GitHub Pages.
// Los datos reales del archivo Excel no se publican en el repositorio y se cargan
// únicamente en el navegador del usuario desde "Excel y respaldos -> Importar .xlsx".
window.EcuestrianaSeed = {
  meta: {
    sourceFile: 'Datos de demostración',
    schoolName: 'Ecuestriana · Real Center',
    importedAt: '2026-12-04',
    isDemo: true
  },
  skillCatalog: [
    { id: 'postura', group: 'Base y Cuerda', label: 'Postura y equilibrio' },
    { id: 'paso', group: 'Base y Cuerda', label: 'Paso controlado y conducción' },
    { id: 'trote_lev', group: 'Base y Cuerda', label: 'Trote levantado (diagonal)' },
    { id: 'direccion', group: 'Base y Cuerda', label: 'Dirección, círculos y paradas' },
    { id: 'trote_sent', group: 'Intermedio', label: 'Trote sentado y asiento profundo' },
    { id: 'galope', group: 'Intermedio', label: 'Salidas a galope y ritmo' },
    { id: 'transiciones', group: 'Intermedio', label: 'Transiciones limpias' },
    { id: 'pista', group: 'Intermedio', label: 'Trabajo en pista en grupo' },
    { id: 'cavaletti', group: 'Avanzado y Salto', label: 'Cavaletti y barras en el piso' },
    { id: 'salto_basico', group: 'Avanzado y Salto', label: 'Salto básico / cruzadas' },
    { id: 'recorrido', group: 'Avanzado y Salto', label: 'Recorrido de obstáculos' },
    { id: 'independiente', group: 'Avanzado y Salto', label: 'Monta independiente y criterio' }
  ],
  horses: [
    { id: 'h-jack', name: 'Jack', status: 'activo', maxClassesPerDay: 4, notes: 'Escuela · Niveles 1-2' },
    { id: 'h-champana', name: 'Champaña', status: 'activo', maxClassesPerDay: 4, notes: 'Escuela · Niveles 1-3' },
    { id: 'h-nick', name: 'Nick', status: 'activo', maxClassesPerDay: 4, notes: 'Escuela · Niveles 1-3' },
    { id: 'h-turco', name: 'Turco', status: 'activo', maxClassesPerDay: 4, notes: 'Escuela · Intermedio/Avanzado' },
    { id: 'h-sanson', name: 'Sansón', status: 'activo', maxClassesPerDay: 4, notes: 'Escuela · Todos los niveles' },
    { id: 'h-togo', name: 'Togo', status: 'activo', maxClassesPerDay: 4, notes: 'Escuela · Base/Intermedio' },
    { id: 'h-tony', name: 'Tony', status: 'activo', maxClassesPerDay: 3, notes: 'Entrenamiento / Escuela' },
    { id: 'h-cardio', name: 'Cardio', status: 'activo', maxClassesPerDay: 3, notes: 'Escuela / Entrenamiento' }
  ],
  students: [
    {
      id: 'demo-1', excelNum: 1, name: 'Camila Mendoza López', birthDate: '2017-04-14', phone: '',
      classesPerWeek: 2, level: '2', horses: 'Jack / Champaña', billingDay: 1, monthlyFee: 5900,
      excelBillingCol: 'I', active: true, notes: 'Ejemplo de alumno intermedio',
      skills: { postura: 'dominado', paso: 'dominado', trote_lev: 'dominado', direccion: 'dominado', trote_sent: 'en_practica', galope: 'en_practica', transiciones: 'en_practica', pista: 'en_practica', cavaletti: 'por_iniciar', salto_basico: 'por_iniciar', recorrido: 'por_iniciar', independiente: 'por_iniciar' },
      progressLog: [
        { id: 'dlog-1', date: '2026-11-26', tag: 'Galope', text: 'Excelente salida a galope a mano derecha con Jack.' }
      ]
    },
    {
      id: 'demo-2', excelNum: 2, name: 'Mateo Aguilar Ríos', birthDate: '2015-12-11', phone: '',
      classesPerWeek: 1, level: '3', horses: 'Turco', billingDay: 15, monthlyFee: 4200,
      excelBillingCol: 'I', active: true, notes: '',
      skills: { postura: 'dominado', paso: 'dominado', trote_lev: 'dominado', direccion: 'dominado', trote_sent: 'dominado', galope: 'dominado', transiciones: 'dominado', pista: 'dominado', cavaletti: 'dominado', salto_basico: 'en_practica', recorrido: 'en_practica', independiente: 'en_practica' },
      progressLog: [
        { id: 'dlog-2', date: '2026-11-28', tag: 'Salto', text: 'Completó recorrido de cruzadas con buen ritmo.' }
      ]
    },
    {
      id: 'demo-3', excelNum: 3, name: 'Valentina Paredes Cruz', birthDate: '2019-09-03', phone: '',
      classesPerWeek: 1, level: '1', horses: 'Champaña / Jack', billingDay: 1, monthlyFee: 4100,
      excelBillingCol: 'I', active: true, notes: '',
      skills: { postura: 'en_practica', paso: 'dominado', trote_lev: 'en_practica', direccion: 'en_practica', trote_sent: 'por_iniciar', galope: 'por_iniciar', transiciones: 'por_iniciar', pista: 'por_iniciar', cavaletti: 'por_iniciar', salto_basico: 'por_iniciar', recorrido: 'por_iniciar', independiente: 'por_iniciar' },
      progressLog: []
    },
    {
      id: 'demo-4', excelNum: 4, name: 'Santiago Morales Vega', birthDate: '2020-02-22', phone: '',
      classesPerWeek: 1, level: '1-E', horses: 'Sansón', billingDay: 19, monthlyFee: 3950,
      excelBillingCol: 'H', active: true, notes: '',
      skills: { postura: 'en_practica', paso: 'dominado', trote_lev: 'en_practica', direccion: 'por_iniciar' },
      progressLog: []
    },
    {
      id: 'demo-5', excelNum: 5, name: 'Renata Castillo Duarte', birthDate: '2014-12-19', phone: '',
      classesPerWeek: 3, level: '3-T', horses: 'Turco / Nick', billingDay: 1, monthlyFee: 7200,
      excelBillingCol: 'I', active: true, notes: '',
      skills: { postura: 'dominado', paso: 'dominado', trote_lev: 'dominado', direccion: 'dominado', trote_sent: 'dominado', galope: 'dominado', transiciones: 'dominado', pista: 'dominado', cavaletti: 'dominado', salto_basico: 'dominado', recorrido: 'en_practica', independiente: 'en_practica' },
      progressLog: []
    },
    {
      id: 'demo-6', excelNum: 6, name: 'Diego Navarro Flores', birthDate: '2018-06-08', phone: '',
      classesPerWeek: 1, level: '2-T', horses: 'Togo', billingDay: 15, monthlyFee: 4200,
      excelBillingCol: 'H', active: true, notes: '',
      skills: { postura: 'dominado', paso: 'dominado', trote_lev: 'dominado', direccion: 'dominado', trote_sent: 'en_practica', galope: 'en_practica' },
      progressLog: []
    },
    {
      id: 'demo-7', excelNum: 7, name: 'Luciana Ortega Campos', birthDate: '2016-10-27', phone: '',
      classesPerWeek: 2, level: '2', horses: 'Jack / Sansón', billingDay: 7, monthlyFee: 5900,
      excelBillingCol: 'I', active: true, notes: '',
      skills: { postura: 'dominado', paso: 'dominado', trote_lev: 'dominado', direccion: 'dominado', trote_sent: 'en_practica', galope: 'en_practica' },
      progressLog: []
    },
    {
      id: 'demo-8', excelNum: 8, name: 'Andrés Salazar Medina', birthDate: '1994-05-12', phone: '',
      classesPerWeek: 1, level: '1-T', horses: 'Nick', billingDay: 1, monthlyFee: 4100,
      excelBillingCol: 'J', active: true, notes: '',
      skills: { postura: 'dominado', paso: 'dominado', trote_lev: 'en_practica', direccion: 'en_practica' },
      progressLog: []
    },
    {
      id: 'demo-9', excelNum: 9, name: 'Emilia Herrera Ponce', birthDate: '2021-08-15', phone: '',
      classesPerWeek: 1, level: 'C', horses: 'Togo', billingDay: 26, monthlyFee: 3200,
      excelBillingCol: 'H', active: true, notes: 'Iniciación en cuerda',
      skills: { postura: 'en_practica', paso: 'en_practica' },
      progressLog: []
    },
    {
      id: 'demo-10', excelNum: 10, name: 'Nicolás Delgado Ibáñez', birthDate: '2017-01-30', phone: '',
      classesPerWeek: 2, level: '2', horses: 'Champaña', billingDay: 18, monthlyFee: 5900,
      excelBillingCol: 'I', active: true, notes: '',
      skills: { postura: 'dominado', paso: 'dominado', trote_lev: 'dominado', direccion: 'dominado', trote_sent: 'en_practica', galope: 'en_practica' },
      progressLog: []
    },
    {
      id: 'demo-11', excelNum: 11, name: 'Sofía Domínguez Reyes', birthDate: '2013-07-04', phone: '',
      classesPerWeek: 3, level: '3', horses: 'Nick / Turco', billingDay: 1, monthlyFee: 7200,
      excelBillingCol: 'I', active: true, notes: '',
      skills: { postura: 'dominado', paso: 'dominado', trote_lev: 'dominado', direccion: 'dominado', trote_sent: 'dominado', galope: 'dominado', transiciones: 'dominado', pista: 'dominado', cavaletti: 'dominado', salto_basico: 'en_practica' },
      progressLog: []
    },
    {
      id: 'demo-12', excelNum: 12, name: 'Paula Cabrera Ortiz', birthDate: '1998-12-06', phone: '',
      classesPerWeek: 1, level: '1', horses: 'Cardio', billingDay: 15, monthlyFee: 4200,
      excelBillingCol: 'J', active: true, notes: '',
      skills: { postura: 'en_practica', paso: 'dominado', trote_lev: 'en_practica' },
      progressLog: []
    }
  ],
  schedule: [
    // Lunes
    { id: 'dsch-1', day: 'lunes', time: '09:00', horse: 'Jack', studentName: 'soltar', studentId: '', type: 'soltar', notes: '' },
    { id: 'dsch-2', day: 'lunes', time: '09:00', horse: 'Champaña', studentName: 'soltar', studentId: '', type: 'soltar', notes: '' },
    { id: 'dsch-3', day: 'lunes', time: '16:00', horse: 'Jack', studentName: 'Camila M.', studentId: 'demo-1', type: 'clase', notes: '' },
    { id: 'dsch-4', day: 'lunes', time: '16:00', horse: 'Champaña', studentName: 'Nicolás D.', studentId: 'demo-10', type: 'clase', notes: '' },
    { id: 'dsch-5', day: 'lunes', time: '16:00', horse: 'Turco', studentName: 'Renata C.', studentId: 'demo-5', type: 'clase', notes: '' },
    { id: 'dsch-6', day: 'lunes', time: '17:00', horse: 'Jack', studentName: 'Luciana O.', studentId: 'demo-7', type: 'clase', notes: '' },
    { id: 'dsch-7', day: 'lunes', time: '17:00', horse: 'Sansón', studentName: 'Santiago M.', studentId: 'demo-4', type: 'clase', notes: '' },
    // Martes
    { id: 'dsch-8', day: 'martes', time: '10:00', horse: 'Jack', studentName: 'Valentina P.', studentId: 'demo-3', type: 'clase', notes: '' },
    { id: 'dsch-9', day: 'martes', time: '10:00', horse: 'Nick', studentName: 'Andrés S.', studentId: 'demo-8', type: 'clase', notes: '' },
    { id: 'dsch-10', day: 'martes', time: '16:00', horse: 'Togo', studentName: 'Diego N.', studentId: 'demo-6', type: 'clase', notes: '' },
    { id: 'dsch-11', day: 'martes', time: '17:00', horse: 'Champaña', studentName: 'prueba', studentId: '', type: 'prueba', notes: 'Clase muestra' },
    { id: 'dsch-12', day: 'martes', time: '17:00', horse: 'Togo', studentName: 'Emilia H.', studentId: 'demo-9', type: 'clase', notes: '' },
    // Miércoles
    { id: 'dsch-13', day: 'miercoles', time: '09:00', horse: 'Tony', studentName: 'Entrenamiento', studentId: '', type: 'entrenamiento', notes: '' },
    { id: 'dsch-14', day: 'miercoles', time: '16:00', horse: 'Jack', studentName: 'Camila M.', studentId: 'demo-1', type: 'clase', notes: '' },
    { id: 'dsch-15', day: 'miercoles', time: '16:00', horse: 'Nick', studentName: 'Sofía D.', studentId: 'demo-11', type: 'clase', notes: '' },
    { id: 'dsch-16', day: 'miercoles', time: '17:00', horse: 'Turco', studentName: 'Mateo A.', studentId: 'demo-2', type: 'clase', notes: '' },
    { id: 'dsch-17', day: 'miercoles', time: '17:00', horse: 'Cardio', studentName: 'Paula C.', studentId: 'demo-12', type: 'clase', notes: '' },
    // Jueves
    { id: 'dsch-18', day: 'jueves', time: '10:00', horse: 'Jack', studentName: 'Valentina P.', studentId: 'demo-3', type: 'clase', notes: '' },
    { id: 'dsch-19', day: 'jueves', time: '16:00', horse: 'Champaña', studentName: 'Nicolás D.', studentId: 'demo-10', type: 'clase', notes: '' },
    { id: 'dsch-20', day: 'jueves', time: '16:00', horse: 'Togo', studentName: 'Emilia H.', studentId: 'demo-9', type: 'clase', notes: '' },
    { id: 'dsch-21', day: 'jueves', time: '17:00', horse: 'Turco', studentName: 'Renata C.', studentId: 'demo-5', type: 'clase', notes: '' },
    // Viernes
    { id: 'dsch-22', day: 'viernes', time: '16:00', horse: 'Champaña', studentName: 'Luciana O. doble', studentId: 'demo-7', type: 'doble', notes: '' },
    { id: 'dsch-23', day: 'viernes', time: '16:00', horse: 'Togo', studentName: 'Diego N.', studentId: 'demo-6', type: 'clase', notes: '' },
    { id: 'dsch-24', day: 'viernes', time: '16:30', horse: 'Nick', studentName: 'Sofía D.', studentId: 'demo-11', type: 'clase', notes: '' },
    { id: 'dsch-25', day: 'viernes', time: '16:30', horse: 'Turco', studentName: 'Renata C.', studentId: 'demo-5', type: 'clase', notes: '' },
    { id: 'dsch-26', day: 'viernes', time: '16:30', horse: 'Sansón', studentName: 'prueba', studentId: '', type: 'prueba', notes: '' },
    // Sábado
    { id: 'dsch-27', day: 'sabado', time: '10:00', horse: 'Jack', studentName: 'Camila M.', studentId: 'demo-1', type: 'clase', notes: '' },
    { id: 'dsch-28', day: 'sabado', time: '10:00', horse: 'Nick', studentName: 'Andrés S.', studentId: 'demo-8', type: 'clase', notes: '' },
    { id: 'dsch-29', day: 'sabado', time: '11:00', horse: 'Turco', studentName: 'Mateo A.', studentId: 'demo-2', type: 'clase', notes: '' },
    { id: 'dsch-30', day: 'sabado', time: '12:00', horse: 'Cardio', studentName: 'Paula C.', studentId: 'demo-12', type: 'clase', notes: '' }
  ],
  waitlist: [
    { horse: 'Togo', names: ['Diego N.', 'Emilia H.', 'Ejemplo espera'] },
    { horse: 'Sansón', names: ['Camila M.', 'Luciana O.', 'Santiago M.'] }
  ],
  payments: {
    '2026-11': {
      'demo-1': { status: 'pagado', amountPaid: 5900, method: 'Transferencia', paidDate: '2026-11-01', note: 'Demo' },
      'demo-2': { status: 'pagado', amountPaid: 4200, method: 'Transferencia', paidDate: '2026-11-15', note: 'Demo' },
      'demo-3': { status: 'pagado', amountPaid: 4100, method: 'Transferencia', paidDate: '2026-11-02', note: 'Demo' },
      'demo-4': { status: 'pendiente', amountPaid: 0, method: '', paidDate: '', note: '' },
      'demo-5': { status: 'pagado', amountPaid: 7200, method: 'Transferencia', paidDate: '2026-11-01', note: 'Demo' },
      'demo-6': { status: 'pendiente', amountPaid: 0, method: '', paidDate: '', note: '' },
      'demo-7': { status: 'pagado', amountPaid: 5900, method: 'Transferencia', paidDate: '2026-11-07', note: 'Demo' },
      'demo-8': { status: 'pagado', amountPaid: 4100, method: 'Efectivo', paidDate: '2026-11-01', note: 'Demo' },
      'demo-9': { status: 'pendiente', amountPaid: 0, method: '', paidDate: '', note: '' },
      'demo-10': { status: 'pagado', amountPaid: 5900, method: 'Transferencia', paidDate: '2026-11-18', note: 'Demo' },
      'demo-11': { status: 'pagado', amountPaid: 7200, method: 'Transferencia', paidDate: '2026-11-01', note: 'Demo' },
      'demo-12': { status: 'pagado', amountPaid: 4200, method: 'Efectivo', paidDate: '2026-11-15', note: 'Demo' }
    },
    '2026-12': {
      'demo-1': { status: 'pagado', amountPaid: 5900, method: 'Transferencia', paidDate: '2026-12-02', note: '' },
      'demo-5': { status: 'pagado', amountPaid: 7200, method: 'Transferencia', paidDate: '2026-12-01', note: '' }
    }
  },
  attendance: {}
};
