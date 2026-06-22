function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(10000);

  // 1. SETUP - HOJA DE CÁLCULO
  var docId = "1sS944NBg5Xx4i02hHfi9niBAKyhPJANc2LFbRrCPWQs";
  var doc = SpreadsheetApp.openById(docId);
  var sheet = doc.getSheetByName("Consultas");
   
  if (!sheet) {
    sheet = doc.insertSheet("Consultas");
    sheet.appendRow([
      "Fecha Registro", "Nombre", "Email", "Teléfono",
      "Fecha Nacimiento", "Género", "Altura", "Peso Actual",
      "Objetivo", "Detalle Objetivo", "% Grasa Actual", "% Grasa Ideal", 
      "Salud/Alergias", "Actividad Física", "Comentarios"
    ]);
  }

  try {
    var fecha = new Date();
    var p = e.parameter;
    
    // --- EXCEL (PRIORIDAD 1) ---
    sheet.appendRow([
      fecha,
      p.nombre || "", p.email || "", p.telefono || "",
      p.fecha_nacimiento || "", p.genero || "", p.altura || "", p.peso || "",
      p.objetivo || "", p.objetivo_especifico || "", 
      p.bfp_actual || "", p.bfp_objetivo || "",
      p.salud || "", p.actividad || "", p.comentarios || ""
    ]);

    // --- DRIVE & DOC (PRIORIDAD 2: UNIFICADO) ---
    var nombrePac = p.nombre || "SinNombre";
    var emailPac = (p.email || "sin_email").trim().toLowerCase();
    
    // Carpeta
    var MASTER_FOLDER_ID = "16pUKGQZBa_WhFZOrJaD-f7j3Z7BSwjfu"; 
    var masterFolder = DriveApp.getFolderById(MASTER_FOLDER_ID);
    
    var carpetaPaciente;
    var search = masterFolder.searchFolders("title contains '" + emailPac + "'");
    if (search.hasNext()) carpetaPaciente = search.next();
    else carpetaPaciente = masterFolder.createFolder(nombrePac + " - " + emailPac);

    // --- LÓGICA ROBUSTA ANTITYPO ---
    // Buscamos CUALQUIER archivo que empiece por "Historial Evolutivo" dentro de SU carpeta.
    // Esto evita duplicados si el paciente escribe "Juan" vs "Juan Perez".
    var historialDoc;
    var files = carpetaPaciente.getFiles();
    while (files.hasNext()) {
      var f = files.next();
      if (f.getName().indexOf("Historial Evolutivo") === 0) { // Empieza con...
        historialDoc = DocumentApp.openById(f.getId());
        break; // Encontramos uno, lo usamos.
      }
    }
    
    if (!historialDoc) {
      // Si no existe ninguno, lo creamos con el nombre actual
      var docName = "Historial Evolutivo - " + nombrePac;
      historialDoc = DocumentApp.create(docName);
      DriveApp.getFileById(historialDoc.getId()).moveTo(carpetaPaciente);
      
      // Título del Libro
      historialDoc.getBody().appendParagraph("EXPEDIENTE DE EVOLUCIÓN: " + nombrePac);
      historialDoc.getBody().appendParagraph("================================================");
    }

    // --- ESCRITURA CAPÍTULO 1 (CONSULTA INICIAL) ---
    var body = historialDoc.getBody();
    
    body.appendParagraph("\n\n");
    body.appendParagraph("================================================");
    body.appendParagraph("CAPÍTULO 1: CONSULTA INICIAL (" + fecha.toLocaleString() + ")");
    body.appendParagraph("================================================");
    
    body.appendParagraph("[DATOS PERSONALES]");
    body.appendParagraph("Nombre: " + (p.nombre || ""));
    body.appendParagraph("Email: " + (p.email || ""));
    body.appendParagraph("Teléfono: " + (p.telefono || ""));
    body.appendParagraph("Fecha Nacimiento: " + (p.fecha_nacimiento || ""));
    body.appendParagraph("Género: " + (p.genero || ""));
    
    body.appendParagraph(""); 
    
    body.appendParagraph("[COMPOSICIÓN CORPORAL]");
    body.appendParagraph("Altura: " + (p.altura || "") + " cm");
    body.appendParagraph("Peso: " + (p.peso || "") + " kg");
    body.appendParagraph("% Grasa Actual: " + (p.bfp_actual || "") + " %");
    body.appendParagraph("% Grasa Ideal: " + (p.bfp_objetivo || "") + " %");
    
    body.appendParagraph(""); 
    
    body.appendParagraph("[OBJETIVOS]");
    body.appendParagraph("Principal: " + (p.objetivo || ""));
    body.appendParagraph("Detalle: " + (p.objetivo_especifico || ""));
    
    body.appendParagraph(""); 

    body.appendParagraph("[SALUD Y ESTILO]");
    body.appendParagraph("Salud/Alergias: " + (p.salud || ""));
    body.appendParagraph("Actividad: " + (p.actividad || ""));
    body.appendParagraph("Comentarios: " + (p.comentarios || ""));

    historialDoc.saveAndClose();

    // --- NOTIFICACIÓN EMAIL ---
    var emailOwner = Session.getEffectiveUser().getEmail();
    MailApp.sendEmail({
      to: emailOwner,
      subject: "🚀 Nueva Consulta Inicial: " + nombrePac,
      htmlBody: "<h2>Nueva Consulta Recibida</h2>" +
                "<p><strong>Interesado:</strong> " + nombrePac + "</p>" +
                "<p><strong>Objetivo:</strong> " + (p.objetivo || "-") + "</p>" +
                "<p><strong>Email:</strong> " + emailPac + "</p>" +
                "<p><a href='" + doc.getUrl() + "'>Ver Excel de Respuestas</a></p>"
    });

    // --- FIN ---
    return ContentService.createTextOutput(JSON.stringify({ 'result': 'success' })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    try { sheet.appendRow([new Date(), "ERROR GENÉRICO", error.toString()]); } catch(z) {}
    return ContentService.createTextOutput(JSON.stringify({ 'result': 'error', 'error': error.toString() })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
