import 'dotenv/config';
import { google } from 'googleapis';
import { MADRID_TIMEZONE, formatMadridTime } from './_timezone.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const phone = req.body?.phone || req.query?.phone;
  const pin = req.body?.pin || req.query?.pin;
  const requestedEventId = (req.body?.eventId || req.query?.eventId || '').toString().trim();

  if (!phone || !pin) {
    return res.status(400).json({ error: 'El teléfono y el PIN son obligatorios' });
  }

  const cleanPhone = phone.toString().replace(/\s+/g, '').trim();
  const cleanPin = pin.toString().trim();

  try {
    const credentials = {
      client_email: process.env.GOOGLE_CLIENT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n')
    };

    const auth = new google.auth.JWT({
      email: credentials.client_email,
      key: credentials.private_key,
      scopes: ['https://www.googleapis.com/auth/calendar.events']
    });

    const calendar = google.calendar({ version: 'v3', auth });
    const calendarId = process.env.GOOGLE_CALENDAR_ID;

    // Buscar eventos en Google Calendar por teléfono en privateExtendedProperty
    let response;
    try {
      response = await calendar.events.list({
        calendarId,
        privateExtendedProperty: `phone=${cleanPhone}`,
        singleEvents: true,
        orderBy: 'startTime'
      });
    } catch (listError) {
      console.error('Error listando eventos con privateExtendedProperty:', listError);
      throw listError;
    }

    let events = response.data.items || [];

    // Fallback: si no devolvió eventos por extendedProperty, probar con búsqueda q:phone
    if (events.length === 0) {
      try {
        const fallback = await calendar.events.list({
          calendarId,
          q: cleanPhone,
          singleEvents: true,
          orderBy: 'startTime'
        });
        const rawItems = fallback.data.items || [];
        events = rawItems.filter(ev => {
          const evPhone = (ev.extendedProperties?.private?.phone || '').replace(/\s+/g, '');
          const evDesc = (ev.description || '').replace(/\s+/g, '');
          return evPhone.includes(cleanPhone) || evDesc.includes(cleanPhone);
        });
      } catch (fbErr) {
        console.warn('Fallback q:phone warning:', fbErr.message);
      }
    }

    // Filtrar citas que no estén canceladas
    const activeEvents = events.filter(ev => ev.status !== 'cancelled');

    // CASO 1: El teléfono no tiene ninguna cita registrada
    if (activeEvents.length === 0) {
      return res.status(404).json({ 
        error: 'No tienes ninguna cita activa registrada con este número de teléfono.' 
      });
    }

    // CASO 2: La cita existe para este teléfono, comprobar todas las que coinciden con el PIN/token
    const matchingEvents = activeEvents.filter(ev => {
      const evPin = ev.extendedProperties?.private?.pin?.toString().trim();
      const evToken = ev.extendedProperties?.private?.token?.toString().trim();
      if (evPin && evPin === cleanPin) return true;
      if (evToken && evToken.toUpperCase() === cleanPin.toUpperCase()) return true;
      return false;
    });

    if (matchingEvents.length === 0) {
      return res.status(401).json({ 
        error: 'El PIN introducido es incorrecto. Por favor, comprueba tu código de 4 dígitos.' 
      });
    }

    // Separar citas vigentes/futuras frente a citas pasadas o concluidas (attended / no_show)
    const now = new Date();
    const isEventVigente = (ev) => {
      const status = ev.extendedProperties?.private?.status || 'pending';
      if (status === 'attended' || status === 'no_show') return false;
      const evEndRaw = ev.end?.dateTime || ev.end?.date;
      if (!evEndRaw) return false;
      return new Date(evEndRaw) > now;
    };

    // Ordenar ascendentemente por fecha de inicio para garantizar prioridad cronológica
    const sortedMatches = [...matchingEvents].sort((a, b) => {
      const aStart = new Date(a.start?.dateTime || a.start?.date || 0).getTime();
      const bStart = new Date(b.start?.dateTime || b.start?.date || 0).getTime();
      return aStart - bStart;
    });

    const vigentes = sortedMatches.filter(isEventVigente);
    const pasadas = sortedMatches.filter(ev => !isEventVigente(ev));

    let matchingEvent = null;
    if (vigentes.length > 0) {
      // Si el cliente envió un eventId concreto y sigue vigente, priorizar ese exacto; si no, la cita vigente más próxima
      matchingEvent = (requestedEventId && vigentes.find(ev => ev.id === requestedEventId)) || vigentes[0];
    } else {
      // Si no hay ninguna cita vigente/futura, devolver el eventId solicitado (si está en pasadas) o la más reciente del historial
      matchingEvent = (requestedEventId && pasadas.find(ev => ev.id === requestedEventId)) || pasadas[pasadas.length - 1];
    }

    // Extraer datos formateados para el cliente con la zona horaria correcta de España (Europe/Madrid)
    const evStart = new Date(matchingEvent.start.dateTime || matchingEvent.start.date);
    const dateFormatted = evStart.toLocaleDateString('es-ES', { 
      year: 'numeric', 
      month: '2-digit', 
      day: '2-digit',
      timeZone: MADRID_TIMEZONE
    });
    const timeFormatted = matchingEvent.start.dateTime ? formatMadridTime(evStart) : 'Todo el día';

    const serviceName = matchingEvent.summary 
      ? matchingEvent.summary.replace(/^Cita:\s*[^–-]+[-–]\s*/i, '').replace(/^Cita:\s*/i, '').trim()
      : 'Servicio Barbería';

    const cita = {
      eventId: matchingEvent.id,
      summary: matchingEvent.summary,
      serviceName: serviceName,
      date: dateFormatted,
      time: timeFormatted,
      phone: cleanPhone,
      pin: cleanPin,
      status: matchingEvent.extendedProperties?.private?.status || 'pending'
    };

    return res.status(200).json({ 
      success: true, 
      cita,
      citas: [cita]
    });

  } catch (error) {
    console.error('Error al recuperar cita en api/mis-citas:', error);
    return res.status(500).json({ error: 'Error interno del servidor al consultar citas: ' + error.message });
  }
}
