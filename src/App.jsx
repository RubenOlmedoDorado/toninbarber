import React, { useState, useEffect } from 'react';
import Servicios from './components/Servicios';
import Resenas from './components/Resenas';
import Galeria from './components/Galeria';
import Informacion from './components/Informacion';
import FormularioReserva from './components/FormularioReserva';
import MisCitas, { isBookingExpiredOrConcluded, clearActiveBookingLocal } from './components/MisCitas';
import AdminPanel from './components/AdminPanel';
import InstallAppPrompt from './components/InstallAppPrompt';
import Snowfall from './components/Snowfall';
import {
  GoldSparkle,
  HeaderGarland,
  SantaHatMini,
  SnowflakeSvg,
} from './components/ChristmasDecor';

function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [activeTab, setActiveTab] = useState('servicios');
  const [isReservaOpen, setIsReservaOpen] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [isMisCitasOpen, setIsMisCitasOpen] = useState(false);
  const [hasSavedBooking, setHasSavedBooking] = useState(false);
  const [snowEnabled, setSnowEnabled] = useState(true);

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  useEffect(() => {
    try {
      const isActiva = localStorage.getItem('tonin_cita_activa') === 'true';
      const saved = JSON.parse(localStorage.getItem('tonin_bookings') || '[]');
      const single = JSON.parse(localStorage.getItem('tonin_cita') || 'null');
      const target = single || (Array.isArray(saved) && saved[0]) || null;

      if (target && isBookingExpiredOrConcluded(target)) {
        clearActiveBookingLocal();
        setHasSavedBooking(false);
      } else {
        setHasSavedBooking(isActiva || (Array.isArray(saved) && saved.length > 0) || !!single);
      }
    } catch (e) {
      setHasSavedBooking(false);
    }
  }, [isReservaOpen, isMisCitasOpen]);

  const handleSelectService = (service) => {
    setSelectedService(service);
    setIsReservaOpen(true);
  };

  const tabs = [
    { id: 'servicios', label: 'Servicios', icon: 'content_cut' },
    { id: 'resenas', label: 'Reseñas', icon: 'star' },
    { id: 'imagenes', label: 'Imágenes', icon: 'photo_camera' },
    { id: 'informacion', label: 'Información', icon: 'info' },
  ];

  const activeTabIndex = Math.max(
    0,
    tabs.findIndex((t) => t.id === activeTab)
  );

  const isAdminRoute =
    currentPath === '/panel-tonin' ||
    (typeof window !== 'undefined' &&
      (window.location.hash === '#/panel-tonin' || window.location.hash === '#panel-tonin'));

  if (isAdminRoute) {
    return (
      <AdminPanel
        onNavigateHome={() => {
          window.history.pushState({}, '', '/');
          setCurrentPath('/');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface font-body-md antialiased selection:bg-primary selection:text-on-primary-fixed flex flex-col relative overflow-x-hidden">
      {/* Nieve ambiental sutil y polvo dorado */}
      <Snowfall enabled={snowEnabled} />

      {/* Guirnalda luminosa sutil en el borde superior */}
      <HeaderGarland />

      {/* Luz Ambiental de fondo de la marca Toñín Barber */}
      <div className="absolute top-0 left-1/2 w-[350px] sm:w-[650px] lg:w-[850px] h-[350px] sm:h-[500px] bg-primary-container/10 rounded-full blur-3xl pointer-events-none -z-10 animate-glow-pulse"></div>
      <div className="absolute top-12 right-0 w-[200px] sm:w-[320px] h-[200px] sm:h-[320px] bg-secondary-container/10 rounded-full blur-3xl pointer-events-none -z-10"></div>

      {/* Contenedor Principal Responsive: Móvil (<640px) tipo App, Tablet/Escritorio elegante y amplio */}
      <div className="w-full max-w-5xl mx-auto flex flex-col px-4 sm:px-6 lg:px-8 pt-6 pb-20 relative z-10">
        {/* Barra superior de utilidad: Toggle Nieve + Botón Mis Citas */}
        <div className="w-full flex justify-end items-center gap-2.5 mb-4 sm:mb-6">
          <button
            type="button"
            onClick={() => setSnowEnabled((prev) => !prev)}
            title={snowEnabled ? 'Desactivar nieve' : 'Activar nieve'}
            aria-label={snowEnabled ? 'Desactivar nieve' : 'Activar nieve'}
            className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-all duration-300 active:scale-90 cursor-pointer ${
              snowEnabled
                ? 'bg-surface-container-high border-primary/40 text-primary shadow-[0_0_14px_rgba(255,193,116,0.2)]'
                : 'bg-surface-container border-outline-variant/40 text-on-surface-variant hover:text-primary'
            }`}
          >
            <SnowflakeSvg
              className={`w-4 h-4 ${snowEnabled ? 'animate-spin-slow' : 'opacity-60'}`}
            />
          </button>

          <button
            type="button"
            onClick={() => setIsMisCitasOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 hover:border-primary/50 text-on-surface text-xs font-bold uppercase tracking-wider shadow-sm hover:-translate-y-0.5 transition-all duration-200 active:scale-95 cursor-pointer font-label-tag"
          >
            <span className="material-symbols-outlined text-[17px] text-primary">
              calendar_month
            </span>
            <span>Mis Citas</span>
            {hasSavedBooking && (
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
            )}
          </button>
        </div>

        {/* Cabecera de Marca (Header de Toñín Barber) */}
        <header className="flex flex-col items-center text-center mb-8 animate-fade-slide-in">
          {/* Logo real de Toñín Barber con gorro navideño sutil */}
          <div className="relative mb-3.5 group animate-float-slow">
            <SantaHatMini className="w-9 h-9 sm:w-10 sm:h-10 absolute -top-3.5 -left-2.5 -rotate-12 z-20 pointer-events-none drop-shadow-[0_3px_6px_rgba(0,0,0,0.75)] transition-transform duration-300 group-hover:-rotate-6" />
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-surface-container-high p-1 border-2 border-primary/50 shadow-[0_0_30px_rgba(245,158,11,0.24)] overflow-hidden flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
              <img
                src="/logo.png"
                alt="Logo Toñín Barber"
                className="w-full h-full object-contain rounded-full"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'block';
                }}
              />
              <span className="material-symbols-outlined text-primary text-4xl hidden">
                content_cut
              </span>
            </div>
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-primary text-on-primary-fixed flex items-center justify-center shadow-md">
              <span className="material-symbols-outlined text-[13px] font-bold">verified</span>
            </span>
          </div>

          {/* Nombre con tipografía original Anton de la marca */}
          <div className="relative inline-flex items-center">
            <h1 className="font-headline-xl text-3xl sm:text-5xl lg:text-6xl tracking-wider text-primary uppercase drop-shadow-sm leading-tight">
              TOÑÍN BARBER
            </h1>
            <GoldSparkle className="w-4 h-4 sm:w-5 sm:h-5 text-primary/75 absolute -top-1 -right-5 sm:-right-7 animate-twinkle pointer-events-none" />
          </div>

          {/* Subtítulo oficial con detalle invernal minimalista */}
          <p className="text-xs sm:text-sm text-on-surface-variant font-label-tag uppercase tracking-widest mt-1.5 flex items-center gap-2">
            <SnowflakeSvg className="w-3 h-3 text-primary/75" />
            <span>Servicio exclusivo con cita previa</span>
            <SnowflakeSvg className="w-3 h-3 text-primary/75" />
          </p>
        </header>

        {/* Barra de Navegación por Pestañas con indicador deslizante fluido */}
        <nav className="relative w-full max-w-xl mx-auto bg-surface-container-low border border-outline-variant/30 p-1 sm:p-1.5 rounded-full grid grid-cols-4 mb-8 shadow-inner items-center">
          {/* Píldora dorada deslizante */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-1 sm:inset-y-1.5 left-1 sm:left-1.5 right-1 sm:right-1.5"
          >
            <div
              className="h-full w-1/4 rounded-full bg-primary-container shadow-[0_2px_14px_rgba(245,158,11,0.4)] transition-transform duration-300 ease-out"
              style={{ transform: `translateX(${activeTabIndex * 100}%)` }}
            />
          </div>

          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative z-10 w-full py-2 sm:py-2.5 px-1 sm:px-2 rounded-full text-[11px] sm:text-xs md:text-sm font-label-tag font-bold uppercase tracking-tight sm:tracking-wider transition-colors duration-200 flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer text-center ${
                  isActive
                    ? 'text-on-primary-fixed'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                <span className="hidden md:inline material-symbols-outlined text-[15px]">
                  {tab.icon}
                </span>
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Contenido Dinámico según la Pestaña Activa con transición fluida */}
        <main key={activeTab} className="flex-1 w-full animate-tab-switch">
          {activeTab === 'servicios' && (
            <Servicios onSelectService={handleSelectService} />
          )}

          {activeTab === 'resenas' && <Resenas />}

          {activeTab === 'imagenes' && <Galeria />}

          {activeTab === 'informacion' && <Informacion />}
        </main>
      </div>

      {/* Modales */}
      {isReservaOpen && (
        <FormularioReserva
          service={selectedService}
          onClose={() => {
            setIsReservaOpen(false);
            setSelectedService(null);
          }}
        />
      )}

      {isMisCitasOpen && (
        <MisCitas onClose={() => setIsMisCitasOpen(false)} />
      )}

      {/* Prompt inteligente de instalación de la PWA (iOS, Android, Desktop) */}
      <InstallAppPrompt variant="floating" />
    </div>
  );
}

export default App;
