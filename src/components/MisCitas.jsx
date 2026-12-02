import React, { useState, useEffect } from 'react';

/**
 * Comprueba si una cita ya ha concluido:
 * - Si fue marcada como 'attended' o 'no_show'
 * - O si su fecha y hora ya pasaron respecto a la hora actual (más margen de 45 min de corte)
 */
export const isBookingExpiredOrConcluded = (booking) => {
  if (!booking) return false;
  if (booking.status === 'attended' || booking.status === 'no_show') {
    return true;
  }
  if (!booking.date) return false;

  try {
    let year, month, day;
    if (booking.date.includes('-')) {
      const parts = booking.date.split('-');
      year = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10) - 1;
      day = parseInt(parts[2], 10);
    } else if (booking.date.includes('/')) {
      const parts = booking.date.split('/');
      day = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10) - 1;
      year = parseInt(parts[2], 10);
    } else {
      return false;
    }

    let hours = 23, minutes = 59;
    if (booking.time && booking.time.includes(':')) {
      const [h, m] = booking.time.split(':');
      hours = parseInt(h, 10);
      minutes = parseInt(m, 10);
    }

    const bookingDate = new Date(year, month, day, hours, minutes);
    // Margen de 45 minutos: si la hora de finalización ya pasó, se considera concluida
    const bookingEnd = new Date(bookingDate.getTime() + 45 * 60 * 1000);
    return new Date() > bookingEnd;
  } catch (e) {
    return false;
  }
};

/**
 * Limpia la cita activa del almacenamiento local conservando nombre, teléfono y PIN
 * para autocompletar futuros formularios.
 */
export const clearActiveBookingLocal = () => {
  localStorage.removeItem('tonin_cita_activa');
  localStorage.removeItem('tonin_cita');
  localStorage.setItem('tonin_bookings', '[]');
};

const MisCitas = ({ onClose }) => {
  // Comprobar y normalizar si hay una cita activa guardada en localStorage
  const getStoredBooking = () => {
    try {
      const single = JSON.parse(localStorage.getItem('tonin_cita') || 'null');
      let b = null;
      if (single && single.date && single.time) {
        b = {
          ...single,
          eventId: single.eventId || single.token || single.id,
          token: single.token || single.eventId || single.id,
          phone: single.phone || localStorage.getItem('tonin_cliente_telefono') || '',
          pin: single.pin || localStorage.getItem('tonin_pin') || ''
        };
      } else {
        const list = JSON.parse(localStorage.getItem('tonin_bookings') || '[]');
        if (Array.isArray(list) && list.length > 0) {
          const item = list[0];
          b = {
            ...item,
            eventId: item.eventId || item.token || item.id,
            token: item.token || item.eventId || item.id,
            phone: item.phone || localStorage.getItem('tonin_cliente_telefono') || '',
            pin: item.pin || localStorage.getItem('tonin_pin') || ''
          };
        }
      }

      // Si la cita ya pasó o fue concluida por el admin, liberamos el dispositivo
      if (b && isBookingExpiredOrConcluded(b)) {
        clearActiveBookingLocal();
        return null;
      }

      return b;
    } catch (e) {
      console.warn('Error leyendo cita de localStorage:', e);
    }
    return null;
  };

  const [activeBooking, setActiveBooking] = useState(getStoredBooking);

  // Estados para cancelar cita activa (permitiendo ingresar el PIN si falta o se solicita)
  const [cancelPin, setCancelPin] = useState(() => {
    const b = getStoredBooking();
    return b?.pin || localStorage.getItem('tonin_pin') || '';
  });
  const [cancelPhone, setCancelPhone] = useState(() => {
    const b = getStoredBooking();
    return b?.phone || localStorage.getItem('tonin_cliente_telefono') || '';
  });

  // Estados para el formulario de recuperación (cuando no hay cita en el navegador)
  const [phone, setPhone] = useState(() => localStorage.getItem('tonin_cliente_telefono') || '');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Sincronizar estado si localStorage cambia y verificar con backend en background
  useEffect(() => {
    const stored = getStoredBooking();
    setActiveBooking(stored);
    if (stored) {
      if (stored.pin && !cancelPin) setCancelPin(stored.pin);
      if (stored.phone && !cancelPhone) setCancelPhone(stored.phone);

      // Verificación en segundo plano con el backend para sincronizar estado attended/no_show
      if (stored.phone && stored.pin) {
        const storedEventId = stored.eventId || stored.token || stored.id || '';
        const syncPayload = {
          phone: stored.phone,
          pin: stored.pin,
          ...(storedEventId ? { eventId: storedEventId } : {})
        };
        fetch('/api/mis-citas', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(syncPayload)
        })
          .then(res => res.json())
          .then(data => {
            if (data.cita) {
              if (isBookingExpiredOrConcluded(data.cita)) {
                clearActiveBookingLocal();
                setActiveBooking(null);
              } else {
                const updated = { ...stored, ...data.cita };
                localStorage.setItem('tonin_cita_activa', 'true');
                localStorage.setItem('tonin_cita', JSON.stringify(updated));
                localStorage.setItem('tonin_bookings', JSON.stringify([updated]));
                setActiveBooking(updated);
              }
            } else if (data.error && data.error.includes('No tienes ninguna cita')) {
              clearActiveBookingLocal();
              setActiveBooking(null);
            }
          })
          .catch(() => {});
      }
    }
  }, []);

  // Cancelar la cita activa enviando todos los identificadores disponibles
  const handleCancel = async () => {
    if (!activeBooking) return;

    const targetId = activeBooking.eventId || activeBooking.token || activeBooking.id;
    const finalPhone = cancelPhone || activeBooking.phone || phone || localStorage.getItem('tonin_cliente_telefono') || '';
    const finalPin = cancelPin || activeBooking.pin || pin || localStorage.getItem('tonin_pin') || '';

    // Si no tenemos ID y faltan teléfono o PIN, pedirlo
    if (!targetId && (!finalPhone || !finalPin)) {
      setError('Por favor, introduce tu PIN de 4 dígitos para poder cancelar la cita.');
      return;
    }

    const confirmed = window.confirm('¿Estás seguro de que quieres anular tu cita? Esta acción no se puede deshacer.');
    if (!confirmed) return;

    setCancelling(true);
    setError('');
    setSuccessMsg('');

    try {
      const response = await fetch('/api/cancelar-cita', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: targetId,
          token: targetId,
          phone: finalPhone,
          pin: finalPin
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Error al cancelar la cita');
      }

      // Limpiar localStorage (conservando nombre y teléfono del cliente para futuros autocompletados)
      clearActiveBookingLocal();
      setActiveBooking(null);
      setSuccessMsg('Tu cita ha sido cancelada correctamente.');
    } catch (err) {
      setError(err.message || 'No se pudo cancelar la cita. Inténtalo de nuevo.');
    } finally {
      setCancelling(false);
    }
  };

  // Opción para forzar limpieza local en caso de citas huérfanas o de prueba antiguas
  const handleForceClearLocal = () => {
    if (window.confirm('¿Deseas quitar esta cita de tu dispositivo?')) {
      clearActiveBookingLocal();
      setActiveBooking(null);
      setError('');
      setSuccessMsg('Cita quitada de este dispositivo.');
    }
  };

  // Buscar cita por teléfono y PIN (si entra desde otro móvil)
  const handleSearch = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const formattedPhone = phone.replace(/\s+/g, '').trim();

    if (!formattedPhone || formattedPhone.length < 9) {
      setError('Por favor, introduce un teléfono móvil válido de al menos 9 dígitos.');
      return;
    }

    if (!pin || pin.length !== 4) {
      setError('El PIN debe tener exactamente 4 dígitos numéricos.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/mis-citas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: formattedPhone, pin })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'No se pudo consultar el calendario.');
      }

      const foundCita = data.cita || (data.citas && data.citas[0]);
      if (!foundCita) {
        throw new Error('No se encontraron citas para los datos facilitados.');
      }

      // Si la cita ya concluyó (asistió, falló o pasó la hora), liberamos el estado y le avisamos
      if (isBookingExpiredOrConcluded(foundCita)) {
        clearActiveBookingLocal();
        setActiveBooking(null);
        setSuccessMsg(`Tu cita del ${foundCita.date} a las ${foundCita.time} ya ha concluido. Puedes reservar una nueva cita.`);
        return;
      }

      const newActive = {
        eventId: foundCita.eventId || foundCita.id,
        token: foundCita.eventId || foundCita.id,
        serviceName: foundCita.serviceName || (foundCita.summary ? foundCita.summary.replace(/^Cita:\s*[^–-]+[-–]\s*/i, '').replace(/^Cita:\s*/i, '').trim() : 'Servicio Barbería'),
        date: foundCita.date,
        time: foundCita.time,
        phone: formattedPhone,
        pin: pin,
        status: foundCita.status || 'pending'
      };

      // Guardar en localStorage para este navegador
      localStorage.setItem('tonin_cita_activa', 'true');
      localStorage.setItem('tonin_cita', JSON.stringify(newActive));
      localStorage.setItem('tonin_bookings', JSON.stringify([newActive]));
      localStorage.setItem('tonin_cliente_telefono', formattedPhone);
      localStorage.setItem('tonin_pin', pin);

      setCancelPin(pin);
      setCancelPhone(formattedPhone);
      setActiveBooking(newActive);
      setSuccessMsg('¡Cita encontrada y sincronizada en este dispositivo!');
    } catch (err) {
      setError(err.message || 'Error al buscar tu cita.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-surface rounded-2xl w-full max-w-md p-6 sm:p-7 shadow-2xl relative overflow-y-auto max-h-[90vh] border border-outline-variant/40">
        
        {/* Botón Cerrar */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-surface-container-high hover:bg-surface-container-highest text-on-surface-variant hover:text-primary flex items-center justify-center transition-colors border border-outline-variant/30 cursor-pointer"
          aria-label="Cerrar modal"
        >
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
        
        {/* Título de la sección */}
        <h2 className="text-xl sm:text-2xl font-headline-lg text-primary mb-1 uppercase tracking-wider">
          Mis Citas
        </h2>
        <p className="text-xs text-on-surface-variant mb-5">
          {activeBooking 
            ? 'Gestiona o cancela tu reserva activa.' 
            : 'Consulta tu cita con tu teléfono y PIN de 4 dígitos.'}
        </p>

        {/* Mensajes de Feedback de Éxito */}
        {successMsg && (
          <div className="mb-4 p-3 bg-green-500/15 border border-green-500/30 text-green-400 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-2 animate-in fade-in">
            <span className="material-symbols-outlined text-base">check_circle</span>
            <span>{successMsg}</span>
          </div>
        )}

        {/* Mensaje de Error con Distinción Visual Clara (PIN vs Sin Cita) */}
        {error && (
          <div className={`mb-4 p-3.5 rounded-xl text-xs sm:text-sm font-medium flex items-start gap-2.5 animate-in fade-in border ${
            error.toLowerCase().includes('pin') 
              ? 'bg-amber-500/15 border-amber-500/35 text-amber-300' 
              : 'bg-red-500/15 border-red-500/35 text-red-400'
          }`}>
            <span className="material-symbols-outlined text-lg flex-shrink-0 mt-0.5">
              {error.toLowerCase().includes('pin') ? 'lock_reset' : 'event_busy'}
            </span>
            <div className="leading-snug">
              <span className="block">{error}</span>
              {error.includes('No tienes ninguna cita') && (
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-2 text-xs font-bold text-primary underline hover:text-amber-300 transition-colors cursor-pointer inline-flex items-center gap-1"
                >
                  <span>¿Deseas reservar una nueva cita?</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* CASO 1: HAY UNA CITA GUARDADA EN EL NAVEGADOR -> MUESTRA DATOS Y OPCIÓN DE PIN/CANCELACIÓN */}
        {activeBooking ? (
          <div className="animate-in fade-in duration-200">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse"></span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-primary font-label-tag">
                  Tu Cita Activa
                </h3>
              </div>
              <span className="text-[10px] text-green-400 font-bold bg-green-500/15 border border-green-500/30 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                Confirmada
              </span>
            </div>

            <div className="bg-surface-container rounded-2xl p-5 border border-outline-variant/40 shadow-xl relative overflow-hidden">
              <h4 className="text-lg font-bold text-on-surface mb-3">
                {activeBooking.serviceName || 'Servicio Barbería'}
              </h4>

              <div className="grid grid-cols-2 gap-2 text-xs text-on-surface-variant mb-4 bg-surface-container-low p-3.5 rounded-xl border border-outline-variant/20">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-base">calendar_today</span>
                  <div>
                    <p className="text-[10px] text-on-surface-variant/70 uppercase font-semibold">Fecha</p>
                    <p className="font-bold text-on-surface text-xs sm:text-sm">{activeBooking.date}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-base">schedule</span>
                  <div>
                    <p className="text-[10px] text-on-surface-variant/70 uppercase font-semibold">Hora</p>
                    <p className="font-bold text-on-surface text-xs sm:text-sm">{activeBooking.time}</p>
                  </div>
                </div>
              </div>

              {/* Opción para introducir o verificar el PIN / Código de cancelación */}
              <div className="mb-4 bg-surface-container-low/80 p-3.5 rounded-xl border border-outline-variant/30 text-left">
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant font-label-tag flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-sm text-primary">pin</span>
                    <span>PIN de Cancelación</span>
                  </label>
                  {cancelPin ? (
                    <span className="text-[10px] font-bold text-green-400 bg-green-500/10 px-2 py-0.5 rounded">
                      PIN Guardado
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                      Introduce tu PIN
                    </span>
                  )}
                </div>
                
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Introduce tu PIN (ej: 1234)"
                  className="w-full bg-surface-container border border-outline-variant/40 rounded-xl px-3.5 py-2.5 text-on-surface focus:border-primary focus:bg-surface-container-high outline-none transition-all text-sm tracking-widest text-center font-mono font-bold"
                  value={cancelPin}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setCancelPin(val);
                  }}
                />
                <p className="text-[11px] text-on-surface-variant/70 mt-1.5 text-center">
                  Introduce el PIN de 4 dígitos creado al reservar para autorizar la cancelación.
                </p>
              </div>

              {/* Botón rojo Cancelar Cita */}
              <button
                type="button"
                onClick={handleCancel}
                disabled={cancelling}
                className="w-full py-3 px-4 rounded-xl bg-red-500/15 hover:bg-red-500/25 active:bg-red-500/35 text-red-400 hover:text-red-300 border border-red-500/40 hover:border-red-500 transition-all flex items-center justify-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-wider font-label-button shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <span className={`material-symbols-outlined text-base ${cancelling ? 'animate-spin' : ''}`}>
                  {cancelling ? 'progress_activity' : 'delete'}
                </span>
                <span>
                  {cancelling ? 'Cancelando...' : 'Cancelar Cita'}
                </span>
              </button>

              {/* Opción de auxilio para desvincular si fue una cita antigua o huérfana */}
              <div className="mt-3.5 text-center">
                <button
                  type="button"
                  onClick={handleForceClearLocal}
                  className="text-[11px] text-on-surface-variant/60 hover:text-red-400 transition-colors underline cursor-pointer"
                >
                  ¿Problemas al anular? Quitar cita de este dispositivo
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* CASO 2: NO HAY CITA EN EL NAVEGADOR -> PEQUEÑO FORMULARIO PIDIENDO TELÉFONO Y PIN */
          <div className="animate-in fade-in duration-200">
            <div className="text-center p-4 bg-surface-container/60 rounded-2xl border border-outline-variant/30 mb-5">
              <div className="w-11 h-11 rounded-full bg-surface-container-high text-primary flex items-center justify-center mx-auto mb-2">
                <span className="material-symbols-outlined text-2xl">smartphone</span>
              </div>
              <h3 className="text-sm font-bold text-on-surface mb-1">Buscar cita activa</h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Introduce el número de teléfono y el PIN de 4 dígitos que elegiste al reservar para recuperar tu cita.
              </p>
            </div>

            <form onSubmit={handleSearch} className="flex flex-col gap-3.5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 font-label-tag">
                  Teléfono Móvil
                </label>
                <input 
                  type="tel" 
                  required 
                  placeholder="Ej: 600 000 000"
                  className="w-full bg-surface-container border border-outline-variant/40 rounded-xl px-4 py-2.5 text-on-surface focus:border-primary focus:bg-surface-container-high outline-none transition-all text-sm" 
                  value={phone} 
                  onChange={(e) => setPhone(e.target.value)} 
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 font-label-tag">
                  PIN de 4 dígitos
                </label>
                <input 
                  type="password" 
                  inputMode="numeric"
                  required 
                  pattern="[0-9]{4}" 
                  placeholder="•••• (4 números)" 
                  maxLength={4} 
                  className="w-full bg-surface-container border border-outline-variant/40 rounded-xl px-4 py-2.5 text-on-surface focus:border-primary focus:bg-surface-container-high outline-none transition-all text-sm tracking-widest text-center font-bold" 
                  value={pin} 
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                    setPin(val);
                  }} 
                />
              </div>

              <button 
                type="submit" 
                disabled={loading} 
                className="mt-1 w-full py-3 rounded-xl bg-primary-container hover:bg-primary text-on-primary-fixed font-label-button text-xs sm:text-sm font-bold uppercase tracking-wider transition-all shadow-[0_4px_20px_rgba(245,158,11,0.25)] active:scale-95 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                <span className={`material-symbols-outlined text-base ${loading ? 'animate-spin' : ''}`}>
                  {loading ? 'progress_activity' : 'search'}
                </span>
                <span>{loading ? 'Buscando cita...' : 'Buscar mi cita'}</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default MisCitas;
