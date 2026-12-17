/**
 * AGROMATCH — CREADOR AUTOMÁTICO DE GOOGLE FORM (Google Apps Script)
 *
 * CÓMO USARLO (toma menos de 1 minuto):
 * 1. Abre https://script.google.com con tu cuenta de Google.
 * 2. Haz clic en "Nuevo proyecto".
 * 3. Borra el código de ejemplo y pega TODO este archivo.
 * 4. Haz clic en el botón "Ejecutar" (arriba) y acepta los permisos de Google Forms.
 * 5. En el "Registro de ejecución" (abajo) aparecerán:
 *    - El enlace para EDITAR el formulario.
 *    - El enlace PÚBLICO para enviar por WhatsApp a productores y compradores.
 */
function crearFormularioAgroMatch() {
  var form = FormApp.create('Encuesta de Validación — AgroMatch (Región de Ñuble)');
  form.setDescription(
    'Proyecto de Título de Ingeniería en Informática — INACAP Sede Chillán.\n' +
    'Objetivo: Conocer cómo compran y venden productos agropecuarios y agroalimentarios (hortalizas, tubérculos, frutas, berries, frutos secos, semillas/cereales, harinas, huevos y lácteos) los productores y comercios de la Región de Ñuble, para validar AgroMatch.\n' +
    'Tiempo estimado: 2 a 3 minutos. Sus respuestas son confidenciales y se usarán únicamente con fines académicos.'
  );
  form.setCollectEmail(false);

  // --- SECCIÓN 1: PERFIL ---
  form.addMultipleChoiceItem()
    .setTitle('1. ¿Cuál es su rol principal en la cadena agrícola o comercial de Ñuble?')
    .setChoiceValues([
      'Productor agrícola / pecuario (hortalizas, frutas, berries, frutos secos, cereales, huevos o lácteos)',
      'Comprador comercial (Verdulería, Minimarket, Emporio, Panadería o Feria)',
      'Comprador HORECA (Restaurante, Hotel, Casino, Cafetería o Fuente de soda)',
      'Otro'
    ])
    .setRequired(true);

  form.addMultipleChoiceItem()
    .setTitle('2. ¿En qué comuna de la Región de Ñuble opera principalmente?')
    .setChoiceValues([
      'Chillán / Chillán Viejo',
      'San Carlos',
      'Coihueco',
      'Bulnes',
      'Quillón',
      'Coelemu / San Nicolás / Otra comuna de Ñuble'
    ])
    .setRequired(true);

  form.addCheckboxItem()
    .setTitle('3. ¿Qué categorías de productos agropecuarios produce o compra habitualmente? (Puede marcar más de una)')
    .setChoiceValues([
      'Hortalizas y tubérculos (papas, tomates, cebollas, zanahorias, etc.)',
      'Frutas frescas y berries (arándanos, frambuesas, frutillas, moras, etc.)',
      'Frutos secos (nueces, avellanos europeos, castañas, almendras, etc.)',
      'Cereales, semillas, legumbres y harinas (trigo, avena, harina, porotos, etc.)',
      'Huevos de campo, quesos artesanales y lácteos',
      'Otros productos del agro'
    ])
    .setRequired(true);

  // --- SECCIÓN 2: SITUACIÓN ACTUAL Y LÍNEA BASE ---
  form.addMultipleChoiceItem()
    .setTitle('4. ¿Cómo coordina principalmente sus ventas o compras de estos productos hoy?')
    .setChoiceValues([
      'Terminal Agro Chillán (presencial)',
      'Intermediarios / compradores que van al predio',
      'WhatsApp o llamadas telefónicas directas',
      'Feria libre / Mercado municipal',
      'Distribuidor mayorista / molino externo'
    ])
    .setRequired(true);

  form.addMultipleChoiceItem()
    .setTitle('5. ¿Con qué frecuencia compra o vende estos productos?')
    .setChoiceValues([
      '1 vez por semana',
      '2 a 3 veces por semana',
      '4 o más veces por semana',
      'Quincenal / mensual (ej. granos, harinas o frutos secos)',
      'Solo por temporada de cosecha'
    ])
    .setRequired(true);

  form.addMultipleChoiceItem()
    .setTitle('6. ¿Cuál es el monto aproximado de cada pedido o venta habitual (CLP)?')
    .setChoiceValues([
      'Menos de $50.000',
      'Entre $50.000 y $100.000',
      'Entre $100.000 y $200.000',
      'Entre $200.000 y $500.000',
      'Más de $500.000'
    ])
    .setRequired(true);

  form.addMultipleChoiceItem()
    .setTitle('7. ¿Cuántas horas a la semana dedica aproximadamente a cotizar precios, buscar clientes/proveedores y coordinar pedidos?')
    .setChoiceValues([
      'Menos de 1 hora por semana',
      'Entre 1 y 3 horas por semana',
      'Entre 3 y 6 horas por semana',
      'Más de 6 horas por semana'
    ])
    .setRequired(true);

  form.addCheckboxItem()
    .setTitle('8. ¿Cuáles son sus principales dificultades actuales? (Puede marcar más de una)')
    .setChoiceValues([
      'Falta de transparencia en los precios reales del mercado local',
      'Muchos intermediarios que reducen mi margen o encarecen el producto',
      'Pérdidas o mermas por no vender/abastecerse a tiempo',
      'Desconfianza al negociar con compradores o productores nuevos',
      'Dificultad para encontrar oferta local cercana en Ñuble',
      'Pérdida de tiempo coordinando por WhatsApp o yendo al terminal'
    ])
    .setRequired(true);

  // --- SECCIÓN 3: VALIDACIÓN DE PROPUESTA AGROMATCH ---
  form.addScaleItem()
    .setTitle('9. ¿Qué tan útil le resultaría una aplicación web con mapa de oferta agropecuaria de Ñuble, chat directo y una pizarra de precios reales locales (anonimizados)?')
    .setBounds(1, 5)
    .setLabels('1 = Nada útil', '5 = Muy útil')
    .setRequired(true);

  form.addMultipleChoiceItem()
    .setTitle('10. Si registrarse en la plataforma es 100 % GRATIS (sin mensualidades obligatorias) y solo se cobra una comisión del 1 % al cerrar una operación real, ¿estaría dispuesto/a a utilizarla?')
    .setChoiceValues([
      'Sí, definitivamente la probaría',
      'Probablemente sí, dependiendo de la calidad de los contactos',
      'Solo si no tiene ningún costo inicial ni trámites complejos',
      'No la usaría'
    ])
    .setRequired(true);

  form.addMultipleChoiceItem()
    .setTitle('11. Si realizara pagos electrónicos protegidos a través de la plataforma, ¿estaría dispuesto/a a asumir un pequeño costo transparente de transferencia/pasarela bancaria (~$1.500 a $2.000 por pedido) para asegurar el pago y la entrega?')
    .setChoiceValues([
      'Sí, si garantiza seguridad en el pago/entrega',
      'Solo para pedidos grandes (sobre $150.000)',
      'Prefiero pagar por transferencia directa o efectivo contra entrega',
      'No'
    ])
    .setRequired(true);

  form.addMultipleChoiceItem()
    .setTitle('12. ¿Qué medio utiliza con mayor comodidad para revisar ofertas o publicar cosechas/productos?')
    .setChoiceValues([
      'Teléfono celular (navegador web / WhatsApp)',
      'Computador o notebook',
      'Ambos por igual'
    ])
    .setRequired(true);

  form.addParagraphTextItem()
    .setTitle('13. Comentario libre: ¿Qué función adicional le gustaría que tuviera AgroMatch para facilitarle el trabajo diario? (Opcional)')
    .setRequired(false);

  Logger.log('====================================================');
  Logger.log('FORMULARIO CREADO CON ÉXITO:');
  Logger.log('Enlace para EDITAR: ' + form.getEditUrl());
  Logger.log('Enlace para ENVIAR (público): ' + form.getPublishedUrl());
  Logger.log('====================================================');
}
