import 'dotenv/config';
import { google } from 'googleapis';
import { 
  MADRID_TIMEZONE, 
  parseMadridDateTime, 
  formatMadridRfc3339, 
  formatMadridDate,
  getMadridDayOfWeek 
} from './_timezone.js';

export default async function handler(req, res) {
  console.log('--- NUEVA PETICION ---');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  console.log('Body recibido:', req.body);

  const { name, phone, date, time, serviceName, duracion, pin } = req.body;

  if (!name || !phone || !date || !time || !serviceName || !duracion || !pin) {
    return res.status(400).json({ error: 'Faltan datos obligatorios' });
  }

  const cleanPhone = phone.toString().replace(/\s+/g, '').trim();
  const cleanPin = pin.toString().trim();

  console.log('Existe Email:', !!process.env.GOOGLE_CLIENT_EMAIL);
  console.log('Existe Key:', !!process.env.GOOGLE_PRIVATE_KEY);

  try {
    const credentials = {
      client_email: process.env.GOOGLE_CLIENT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n')
    };

    let auth;
    try {
      auth = new google.auth.JWT({
        email: credentials.client_email,
        key: credentials.private_key,
        scopes: ['https://www.googleapis.com/auth/calendar.events']
      });
      console.log('Autenticacion JWT creada correctamente');
    } catch (authError) {
      console.error('Fallo en la creacion de google.auth.JWT:', authError);
      throw authError;
    }

    const calendar = google.calendar({ version: 'v3', auth });
    const calendarId = process.env.GOOGLE_CALENDAR_ID;

    // Calcular horas con zona horaria Europe/Madrid (Margen de limpieza de 10 min invisible para el cliente)
    const BUFFER_CLEANING_MINUTES = 10;
    const duracionConMargen = Number(duracion) + BUFFER_CLEANING_MINUTES;

    const { dateObj: startDate, rfc3339: startDateTimeIso } = parseMadridDateTime(date, time);
    const endDate = new Date(startDate.getTime() + duracionConMargen * 60000);
    const endDateTimeIso = formatMadridRfc3339(endDate);

    // Validar antelación mínima de 3 horas
    const MIN_ADVANCE_MS = 3 * 60 * 60 * 1000;
    if (startDate < new Date(Date.now() + MIN_ADVANCE_MS)) {
      return res.status(400).json({ error: 'Las reservas requieren al menos 3 horas de antelación.' });
    }

    // 1. Buscar colisiones (captura todo el día natural en Europe/Madrid)
    const dayStart = parseMadridDateTime(date, '00:00').dateObj.toISOString();
    const dayEnd = parseMadridDateTime(date, '23:59:59').dateObj.toISOString();

    let response;
    try {
      response = await calendar.events.list({
        calendarId,
        timeMin: dayStart,
        timeMax: dayEnd,
        singleEvents: true,
        orderBy: 'startTime'
      });
      console.log('Primera lectura (events.list) exitosa, items:', response.data.items?.length);
    } catch (listError) {
      console.error('Fallo en la primera lectura (events.list):', listError);
      throw listError;
    }

    const events = (response.data.items || []).filter(ev => ev.status !== 'cancelled');
    
    const dayOfWeek = getMadridDayOfWeek(date);
    if (dayOfWeek === 0) return res.status(400).json({ error: 'El peluquero no puede los domingos (cerrado por descanso)' });
    
    const [h, m] = time.split(':').map(Number);
    const totalMins = h * 60 + m;
    
    // Validar horario comercial (Lunes a Sábado: 16:00 - 21:00)
    let isBusinessHours = false;
    if (dayOfWeek >= 1 && dayOfWeek <= 6) {
      if (totalMins >= 16 * 60 && totalMins < 21 * 60) {
        isBusinessHours = true;
      }
    }
    
    if (!isBusinessHours) {
      return res.status(400).json({ error: 'El peluquero no puede a esa hora. Horario disponible de Lunes a Sábado de 16:00 a 21:00' });
    }

    let hasOverlap = false;
    for (let ev of events) {
      const evStart = new Date(ev.start.dateTime || ev.start.date);
      const evEnd = new Date(ev.end.dateTime || ev.end.date);
      const privateProps = ev.extendedProperties?.private || {};

      // Comprobar bloqueo por día completo o tramo horario
      if (ev.summary) {
        const summaryLower = ev.summary.toLowerCase();
        const isFullDayBlock = privateProps.isFullDay === 'true' || (!ev.start?.dateTime && ev.start?.date);

        if (
          summaryLower.includes('cerrado') ||
          summaryLower.includes('libre') ||
          (summaryLower.includes('bloqueado') && isFullDayBlock)
        ) {
          return res.status(400).json({ 
            error: 'El peluquero no puede ese día. Por favor, elige otra fecha.' 
          });
        }
      }

      const evStatus = privateProps.status;
      const isConcluded = evStatus === 'attended' || evStatus === 'no_show' || evEnd <= new Date();
      const evPhoneNormalized = (privateProps.phone || '').toString().replace(/\s+/g, '').trim();
      const evDescNormalized = (ev.description || '').replace(/\s+/g, '');
      
      if (
        !isConcluded &&
        (evPhoneNormalized === cleanPhone || evDescNormalized.includes(cleanPhone))
      ) {
        return res.status(400).json({ error: 'Ya tienes una cita activa reservada para este día' });
      }

      if (startDate < evEnd && endDate > evStart) {
        hasOverlap = true;
      }
    }

    if (hasOverlap) {
      return res.status(400).json({ error: 'El peluquero no puede a esa hora o ese día, por favor prueba a elegir otro horario.' });
    }

    
    // Anti-spam por telefono: citas distanciadas al menos 6 dias (solo aplica a citas futuras activas)
    const sixDaysMs = 7 * 24 * 60 * 60 * 1000;
    const checkMin = new Date(startDate.getTime() - sixDaysMs).toISOString();
    const checkMax = new Date(startDate.getTime() + sixDaysMs).toISOString();
    
    let spamCheck;
    try {
      spamCheck = await calendar.events.list({
        calendarId,
        timeMin: checkMin,
        timeMax: checkMax,
        privateExtendedProperty: "phone=" + cleanPhone,
        singleEvents: true
      });
      console.log('Lectura anti-spam 6 dias exitosa, items:', spamCheck.data.items?.length);
    } catch (spamError) {
      console.error('Fallo en lectura anti-spam 6 dias:', spamError);
      throw spamError;
    }
    
    // Fallback if privateExtendedProperty doesn't catch it (older events might not have it)
    let spamEvents = spamCheck.data.items || [];
    if (spamEvents.length === 0) {
      // Also check using query just in case
      let spamCheckQ = await calendar.events.list({
        calendarId,
        timeMin: checkMin,
        timeMax: checkMax,
        q: cleanPhone,
        singleEvents: true
      });
      spamEvents = spamCheckQ.data.items || [];
    }

    for (let ev of spamEvents) {
      if (ev.status === 'cancelled') continue;
      const evStatus = ev.extendedProperties?.private?.status;
      const evEnd = new Date(ev.end.dateTime || ev.end.date);
      // Si la cita ya concluyó (asistió, falló o ya pasó la hora), no bloquea para agendar una nueva cita
      if (evStatus === 'attended' || evStatus === 'no_show' || evEnd <= new Date()) {
        continue;
      }

      const evStart = new Date(ev.start.dateTime || ev.start.date);
      // Validar si realmente pertenece a este telefono (en q:phone podria ser coincidencia parcial)
      const evPhoneNormalized = (ev.extendedProperties?.private?.phone || '').toString().replace(/\s+/g, '').trim();
      const evDescNormalized = (ev.description || '').replace(/\s+/g, '');
      const isOwner = evPhoneNormalized === cleanPhone || evDescNormalized.includes(cleanPhone);
      if (isOwner) {
        // Ignorar la hora para que el cálculo sea por día natural en España
        const d1 = new Date(formatMadridDate(startDate));
        const d2 = new Date(formatMadridDate(evStart));
        const diffMs = Math.abs(d1.getTime() - d2.getTime());
        const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
        
        if (diffDays <= 6) {
          return res.status(400).json({ error: 'Debes dejar al menos 6 dias de diferencia entre tus citas. Tienes una cita demasiado cerca de esta fecha.' });
        }
      }
    }

    // 2. Crear evento en Google Calendar
    const event = {
      summary: `Cita: ${name} - ${serviceName}`,
      description: `Telefono: ${cleanPhone}`,
      start: {
        dateTime: startDateTimeIso,
        timeZone: MADRID_TIMEZONE,
      },
      end: {
        dateTime: endDateTimeIso,
        timeZone: MADRID_TIMEZONE,
      },
      extendedProperties: {
        private: {
          phone: cleanPhone,
          pin: cleanPin
        }
      }
    };
    
    try {
      const createdEvent = await calendar.events.insert({ calendarId, requestBody: event });
      res.status(200).json({ success: true, eventId: createdEvent.data.id });
      console.log('Evento insertado (events.insert) exitosamente con ID:', createdEvent.data.id);
    } catch (insertError) {
      console.error('Fallo en la insercion (events.insert):', insertError);
      throw insertError;
    }

    // 4. Devolver respuesta
    
  } catch (error) {
    console.error('Error atrapado en el catch principal:', error);
    res.status(500).json({ error: error.message, stack: error.stack });
  }
}